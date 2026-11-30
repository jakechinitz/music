import { useEffect, useState } from 'react'
import type { InputSetup } from '@/audio/liveEngine'
import { listInputDevices, type InputDevice } from '@/shared/audio/microphone'
import { navigate } from '@/shared/router'
import { Button, Field, Meter, Notice, Row, Select, Slider, Stack } from '@/shared/ui'
import type { LiveSession } from './session'
import { liveSettings } from './settings'
import { useLive } from './useLiveSession'

const MODES = [
  { value: 'single', label: 'One microphone for voice and instrument' },
  { value: 'split', label: 'Audio interface: input 1 voice, input 2 instrument' },
  { value: 'dual', label: 'Two devices: one for voice, one for instrument' },
] as const

/** Power, inputs, perform and record controls, plus level meters. */
export function StageBar(props: {
  session: LiveSession | null
  error: string | null
  onTurnOn: (setup: InputSetup) => void
  onTurnOff: () => void
  onPerform: () => void
  onStopPerforming: () => void
}) {
  const { session, error } = props
  const { setup, monitorVolume } = liveSettings.use()
  const performing = useLive(session, (live) => live.mode === 'performing')
  const recording = useLive(session, (live) => live.recording)
  const [savedTakeId, setSavedTakeId] = useState<string | null>(null)

  useEffect(() => {
    session?.setMonitorVolume(monitorVolume)
  }, [session, monitorVolume])

  const toggleRecording = async () => {
    if (!session) return
    if (recording) setSavedTakeId(await session.stopRecording())
    else {
      setSavedTakeId(null)
      session.startRecording()
    }
  }

  if (!session) {
    return (
      <Stack tight>
        <InputSetupForm setup={setup} onChange={(next) => liveSettings.update((state) => ({ ...state, setup: next }))} />
        <Row>
          <Button variant="primary" size="large" onClick={() => props.onTurnOn(setup)}>
            Turn on audio
          </Button>
          <span className="muted small">
            Wear headphones, or keep speakers away from the microphone — live effects through open speakers will feed back.
          </span>
        </Row>
        {error && <Notice tone="bad">{error}</Notice>}
      </Stack>
    )
  }

  return (
    <Stack tight>
      <Row>
        {performing ? (
          <Button variant="primary" size="large" onClick={props.onStopPerforming}>
            ■ Stop
          </Button>
        ) : (
          <Button variant="primary" size="large" onClick={props.onPerform}>
            ▶ Perform
          </Button>
        )}
        <Button variant={recording ? 'danger' : 'default'} onClick={toggleRecording}>
          {recording ? '■ Stop recording' : '● Record take'}
        </Button>
        <div className="live-meters">
          <LevelMeter session={session} label="In" select="inputLevel" />
          <LevelMeter session={session} label="Out" select="outputLevel" />
        </div>
        <div className="live-volume">
          <Slider
            label="Monitor"
            value={monitorVolume}
            min={0}
            max={1}
            step={0.01}
            format={(value) => `${Math.round(value * 100)}%`}
            onChange={(value) => liveSettings.update((state) => ({ ...state, monitorVolume: value }))}
          />
        </div>
        <Button variant="ghost" onClick={props.onTurnOff}>
          Turn off
        </Button>
      </Row>
      {savedTakeId && (
        <Notice>
          Take saved.{' '}
          <Button size="small" onClick={() => navigate(`studio/${savedTakeId}`)}>
            Open it in Studio
          </Button>
        </Notice>
      )}
    </Stack>
  )
}

function LevelMeter(props: { session: LiveSession; label: string; select: 'inputLevel' | 'outputLevel' }) {
  // Rounded so the meter re-renders about 50 distinct steps, not on every tiny change.
  const level = useLive(props.session, (live) => Math.round(live[props.select] * 50) / 50)
  return (
    <label className="live-meter">
      <span className="muted small">{props.label}</span>
      <Meter level={level} />
    </label>
  )
}

function InputSetupForm(props: { setup: InputSetup; onChange: (setup: InputSetup) => void }) {
  const { setup, onChange } = props
  const [devices, setDevices] = useState<InputDevice[]>([])

  useEffect(() => {
    const refresh = () => void listInputDevices().then(setDevices, () => setDevices([]))
    refresh()
    navigator.mediaDevices?.addEventListener('devicechange', refresh)
    return () => navigator.mediaDevices?.removeEventListener('devicechange', refresh)
  }, [])

  const deviceOptions = [{ value: '', label: 'System default' }, ...devices.map(({ id, label }) => ({ value: id, label }))]
  const picker = (label: string, value: string | undefined, change: (id: string | undefined) => void) => (
    <Field label={label}>
      <Select value={value ?? ''} options={deviceOptions} onChange={(id) => change(id || undefined)} />
    </Field>
  )

  return (
    <Row>
      <Field label="How are you plugged in?">
        <Select value={setup.mode} options={MODES} onChange={(mode) => onChange({ mode })} />
      </Field>
      {setup.mode === 'dual' ? (
        <>
          {picker('Voice input', setup.voiceDeviceId, (id) => onChange({ ...setup, voiceDeviceId: id }))}
          {picker('Instrument input', setup.instrumentDeviceId, (id) => onChange({ ...setup, instrumentDeviceId: id }))}
        </>
      ) : (
        picker('Input', setup.deviceId, (id) => onChange({ ...setup, deviceId: id }))
      )}
    </Row>
  )
}
