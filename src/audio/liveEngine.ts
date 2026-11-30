import { getAudioContext } from '@/shared/audio/context'
import { closeStream, openMicrophone } from '@/shared/audio/microphone'
import { EffectRack, type RackLayout } from './rack'
import { concatSamples } from './wav'
import { loadWorklets } from './worklets'

/**
 * How the performer is plugged in.
 *   - single: one microphone hears voice and instrument together.
 *   - split:  one two-channel audio interface — input 1 is the vocal mic, input 2 the instrument.
 *   - dual:   two separate devices, one for the voice and one for the instrument.
 */
export type InputSetup =
  | { mode: 'single'; deviceId?: string }
  | { mode: 'split'; deviceId?: string }
  | { mode: 'dual'; voiceDeviceId?: string; instrumentDeviceId?: string }

export interface Recording {
  /** One channel for a single microphone; [voice, instrument] otherwise. */
  channels: Float32Array[]
  sampleRate: number
}

/** Frame length handed to listeners; long enough to tell chords apart. */
export const LISTEN_FRAME = 8192

/**
 * The live signal path: inputs → effect rack → speakers, plus taps for
 * listening to what is being played and for recording it dry.
 */
export class LiveEngine {
  readonly rack: EffectRack
  readonly layout: RackLayout
  private readonly listener: AnalyserNode
  private readonly outputMeter: AnalyserNode
  private readonly monitor: GainNode
  private readonly recorder: AudioWorkletNode
  private recordedChunks: Float32Array[][] | null = null

  private constructor(
    readonly context: AudioContext,
    private readonly streams: MediaStream[],
    sources: { voice: AudioNode; instrument: AudioNode | null },
  ) {
    this.layout = sources.instrument ? 'separate' : 'shared'
    this.rack = new EffectRack(context, this.layout)
    this.listener = new AnalyserNode(context, { fftSize: LISTEN_FRAME })
    this.outputMeter = new AnalyserNode(context, { fftSize: 1024 })
    this.monitor = new GainNode(context)

    const dryChannels = sources.instrument ? [sources.voice, sources.instrument] : [sources.voice]
    const dryMix = new ChannelMergerNode(context, { numberOfInputs: dryChannels.length })
    dryChannels.forEach((source, channel) => {
      source.connect(dryMix, 0, channel)
      source.connect(this.listener)
    })
    sources.voice.connect(this.rack.inputs.voice)
    sources.instrument?.connect(this.rack.inputs.instrument)

    this.recorder = new AudioWorkletNode(context, 'recorder', {
      numberOfOutputs: 0,
      channelCount: dryChannels.length,
      channelCountMode: 'explicit',
    })
    this.recorder.port.onmessage = (event: MessageEvent<Float32Array[]>) => this.recordedChunks?.push(event.data)
    dryMix.connect(this.recorder)

    this.rack.output.connect(this.monitor).connect(context.destination)
    this.rack.output.connect(this.outputMeter)
  }

  static async start(setup: InputSetup): Promise<LiveEngine> {
    const context = await getAudioContext()
    await loadWorklets(context)
    const mono = () => new GainNode(context, { channelCount: 1, channelCountMode: 'explicit' })

    if (setup.mode === 'dual') {
      const streams = await Promise.all([openMicrophone(setup.voiceDeviceId), openMicrophone(setup.instrumentDeviceId)])
      const [voice, instrument] = streams.map((stream) => context.createMediaStreamSource(stream).connect(mono()))
      return new LiveEngine(context, streams, { voice, instrument })
    }

    if (setup.mode === 'split') {
      const stream = await openMicrophone(setup.deviceId, 2)
      const splitter = new ChannelSplitterNode(context, { numberOfOutputs: 2 })
      context.createMediaStreamSource(stream).connect(splitter)
      const voice = mono()
      const instrument = mono()
      splitter.connect(voice, 0)
      splitter.connect(instrument, 1)
      return new LiveEngine(context, [stream], { voice, instrument })
    }

    const stream = await openMicrophone(setup.deviceId)
    const voice = context.createMediaStreamSource(stream).connect(mono())
    return new LiveEngine(context, [stream], { voice, instrument: null })
  }

  /** Copies the latest dry input into `frame` (length LISTEN_FRAME). */
  readInput(frame: Float32Array<ArrayBuffer>) {
    this.listener.getFloatTimeDomainData(frame)
  }

  readOutput(frame: Float32Array<ArrayBuffer>) {
    this.outputMeter.getFloatTimeDomainData(frame)
  }

  /** 0 mutes the speakers without affecting recording or following. */
  setMonitorVolume(volume: number) {
    this.monitor.gain.setTargetAtTime(volume, this.context.currentTime, 0.02)
  }

  get isRecording(): boolean {
    return this.recordedChunks !== null
  }

  startRecording() {
    this.recordedChunks = []
  }

  stopRecording(): Recording | null {
    const chunks = this.recordedChunks
    this.recordedChunks = null
    if (!chunks?.length) return null
    const channelCount = chunks[0].length
    const channels = Array.from({ length: channelCount }, (_, channel) =>
      concatSamples(chunks.map((chunk) => chunk[channel])),
    )
    return { channels, sampleRate: this.context.sampleRate }
  }

  stop() {
    this.monitor.disconnect()
    this.recorder.disconnect()
    this.recorder.port.onmessage = null
    this.streams.forEach(closeStream)
  }
}
