import { defaultParams, effectsFor, TARGETS, type EffectDefinition, type ParamSpec, type ParamValue, type Target } from '@/audio/effects'
import { Button, Select, Slider } from '@/shared/ui'
import type { SongEdit } from '../edits'
import { BASE, formatParam, layersFor, mergeScenes } from '../scenes'
import type { Song, Where } from '../types'
import './song.css'

const TARGET_LABELS: Record<Target, string> = { voice: 'Voice', instrument: 'Instrument', master: 'Everything' }

/**
 * Switches and sliders for every effect at one place in the song. The
 * controls are generated from the effect definitions, so a new effect shows
 * up here without any UI work. Every change is reported as a `SongEdit`.
 */
export function SceneEditor(props: { song: Song; where: Where; onEdit: (edits: SongEdit[]) => void }) {
  const { song, where, onEdit } = props
  const { own, beneath } = layersFor(song, where)
  const inherited = mergeScenes(...beneath)

  return (
    <div className="scene-editor">
      {TARGETS.map((target) => (
        <section key={target} className={`scene-strip scene-strip--${target}`}>
          <h3>{TARGET_LABELS[target]}</h3>
          {effectsFor(target).map((effect) => (
            <EffectRow
              key={effect.id}
              effect={effect}
              own={own[target]?.[effect.id]}
              inherited={inherited[target]?.[effect.id]}
              isBase={where.section === BASE}
              onEdit={(edit) => onEdit([{ ...edit, where, target, effect: effect.id } as SongEdit])}
            />
          ))}
        </section>
      ))}
    </div>
  )
}

type EffectChange = { op: 'set_effect'; params: Record<string, ParamValue> } | { op: 'remove_effect' } | { op: 'reset_effect' }

function EffectRow(props: {
  effect: EffectDefinition
  /** What this place says about the effect: settings, null for "off", undefined for nothing. */
  own: Record<string, ParamValue> | null | undefined
  inherited: Record<string, ParamValue> | null | undefined
  isBase: boolean
  onEdit: (change: EffectChange) => void
}) {
  const { effect, own, inherited, isBase, onEdit } = props
  const isOn = own === undefined ? Boolean(inherited) : own !== null
  const values = { ...defaultParams(effect), ...(inherited ?? {}), ...(own ?? {}) }
  const changedHere = !isBase && own !== undefined

  return (
    <div className={`effect-row ${isOn ? 'effect-row--on' : ''}`}>
      <div className="effect-row__header">
        <label className="effect-row__toggle" title={effect.description}>
          <input
            type="checkbox"
            checked={isOn}
            onChange={() => onEdit(isOn ? { op: 'remove_effect' } : { op: 'set_effect', params: {} })}
          />
          {effect.label}
        </label>
        {changedHere && (
          <Button size="small" variant="ghost" title="Follow the rest of the song again" onClick={() => onEdit({ op: 'reset_effect' })}>
            changed here · reset
          </Button>
        )}
        {!isBase && own === undefined && inherited && <span className="muted small">from the layer above</span>}
      </div>

      {isOn && (
        <div className="effect-row__params">
          {Object.entries(effect.params).map(([name, spec]) => (
            <ParamControl
              key={name}
              spec={spec}
              value={values[name]}
              onChange={(value) => onEdit({ op: 'set_effect', params: { [name]: value } })}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ParamControl(props: { spec: ParamSpec; value: ParamValue; onChange: (value: ParamValue) => void }) {
  const { spec, value, onChange } = props
  if (spec.kind === 'choice') {
    return (
      <label className="slider">
        <span>{spec.label}</span>
        <Select value={String(value)} options={spec.options} onChange={onChange} />
        <span />
      </label>
    )
  }
  return (
    <Slider
      label={spec.label}
      value={Number(value)}
      min={spec.min}
      max={spec.max}
      step={spec.step}
      format={(v) => formatParam(v, spec.unit)}
      onChange={onChange}
    />
  )
}
