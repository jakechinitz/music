import { defaultParams, effectsFor, TARGETS, type EffectNode, type MusicContext, type ParamValues, type Target, type Timing } from './effects'

/** Which effects are on for each signal path, with every parameter filled in. */
export type ActiveEffects = Record<string, ParamValues>
export type RackSettings = Record<Target, ActiveEffects>

export const EMPTY_RACK: RackSettings = { voice: {}, instrument: {}, master: {} }

/**
 * How voice and instrument reach the rack:
 *   - 'separate': each has its own signal, so each gets only its own effects.
 *   - 'shared':   one microphone hears both, so the single signal runs through
 *                 the instrument effects and then the voice effects.
 */
export type RackLayout = 'separate' | 'shared'

/**
 * The full signal chain: a strip of effects for the voice, one for the
 * instrument, both feeding a master strip.
 *
 *   inputs.voice ──────► [voice effects] ──────┐
 *                                              ├─► [master effects] ─► limiter ─► output
 *   inputs.instrument ─► [instrument effects] ─┘
 *
 * It only needs a BaseAudioContext, so the same rack runs live on the
 * microphone and offline when a take is exported. Load the worklets first.
 */
export class EffectRack {
  readonly inputs: Record<'voice' | 'instrument', AudioNode>
  readonly output: AudioNode
  private readonly strips: Record<Target, Strip>

  constructor(
    private readonly context: BaseAudioContext,
    layout: RackLayout = 'separate',
  ) {
    this.strips = {
      voice: new Strip(context, 'voice'),
      instrument: new Strip(context, 'instrument'),
      master: new Strip(context, 'master'),
    }
    // A safety net: no combination of settings can clip the output harshly.
    const limiter = new DynamicsCompressorNode(context, { threshold: -3, ratio: 20, attack: 0.002, release: 0.1, knee: 0 })

    const { voice, instrument, master } = this.strips
    voice.output.connect(master.input)
    instrument.output.connect(layout === 'shared' ? voice.input : master.input)
    master.output.connect(limiter)

    this.inputs = { voice: layout === 'shared' ? instrument.input : voice.input, instrument: instrument.input }
    this.output = limiter
  }

  /** Moves every effect to the given settings, gliding over `ramp` seconds. */
  apply(settings: RackSettings, music: MusicContext, ramp = 0.12, time = this.context.currentTime) {
    for (const target of TARGETS) this.strips[target].apply(settings[target], music, { time, ramp })
  }
}

/** One signal path: every effect offered for it, wired in series, each individually bypassable. */
class Strip {
  readonly input: AudioNode
  readonly output: AudioNode
  private readonly slots: Slot[]

  constructor(context: BaseAudioContext, target: Target) {
    this.input = new GainNode(context)
    this.slots = effectsFor(target).map((effect) => new Slot(context, effect.id, effect.create(context), defaultParams(effect)))
    this.output = this.slots.reduce<AudioNode>((previous, slot) => {
      previous.connect(slot.input)
      return slot.output
    }, this.input)
  }

  apply(active: ActiveEffects, music: MusicContext, timing: Timing) {
    for (const slot of this.slots) slot.apply(active[slot.effectId] ?? null, music, timing)
  }
}

/**
 * Holds one effect and cross-fades between it and a straight-through path, so
 * switching an effect on or off never clicks.
 */
class Slot {
  readonly input: GainNode
  readonly output: GainNode
  private readonly through: GainNode
  private readonly processed: GainNode
  private enabled = false

  constructor(
    context: BaseAudioContext,
    readonly effectId: string,
    private readonly effect: EffectNode,
    private readonly defaults: ParamValues,
  ) {
    this.input = new GainNode(context)
    this.output = new GainNode(context)
    this.through = new GainNode(context, { gain: 1 })
    this.processed = new GainNode(context, { gain: 0 })

    this.input.connect(this.through).connect(this.output)
    this.input.connect(effect.input)
    effect.output.connect(this.processed).connect(this.output)
  }

  apply(params: ParamValues | null, music: MusicContext, timing: Timing) {
    const enable = params !== null
    if (enable) {
      // An effect that is just being switched on should start at its settings, not glide to them.
      const effectTiming = this.enabled ? timing : { ...timing, ramp: 0 }
      this.effect.update({ ...this.defaults, ...params }, music, effectTiming)
    }
    if (enable !== this.enabled) {
      const fade = Math.max(timing.ramp, 0.02) / 3
      this.processed.gain.setTargetAtTime(enable ? 1 : 0, timing.time, fade)
      this.through.gain.setTargetAtTime(enable ? 0 : 1, timing.time, fade)
      // Wake at once; rest only after the fade-out has finished.
      this.effect.setActive?.(enable, enable ? timing.time : timing.time + fade * 5)
      this.enabled = enable
    }
  }
}
