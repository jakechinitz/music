import { autopan } from './autopan'
import { chorus } from './chorus'
import { compressor } from './compressor'
import { delay } from './delay'
import { eq } from './eq'
import { filter } from './filter'
import { flanger } from './flanger'
import { fuzz } from './fuzz'
import { harmony } from './harmony'
import { level } from './level'
import { lofi } from './lofi'
import { octaver } from './octaver'
import { overdrive } from './overdrive'
import { phaser } from './phaser'
import { pingPong } from './pingPong'
import { pitchCorrection } from './pitchCorrection'
import { reverb } from './reverb'
import { shimmer } from './shimmer'
import { tremolo } from './tremolo'
import type { EffectDefinition, ParamValue, ParamValues, Target } from './types'
import { vibrato } from './vibrato'
import { warmth } from './warmth'
import { widener } from './widener'

export * from './types'

/**
 * Every available effect, in the order the signal flows through them:
 * fix the performance, shape the tone, add movement, then add space.
 * To add an effect, write its definition file and add it to this list.
 */
export const effects: readonly EffectDefinition[] = [
  compressor,
  pitchCorrection,
  overdrive,
  fuzz,
  octaver,
  filter,
  eq,
  harmony,
  phaser,
  flanger,
  chorus,
  vibrato,
  tremolo,
  lofi,
  warmth,
  widener,
  delay,
  pingPong,
  reverb,
  shimmer,
  autopan,
  level,
]

export function findEffect(id: string): EffectDefinition | undefined {
  return effects.find((effect) => effect.id === id)
}

export function effectsFor(target: Target): EffectDefinition[] {
  return effects.filter((effect) => effect.targets.includes(target))
}

export function defaultParams(effect: EffectDefinition): ParamValues {
  return Object.fromEntries(Object.entries(effect.params).map(([name, spec]) => [name, spec.default]))
}

/**
 * Makes arbitrary input safe to hand to an effect: unknown names are dropped,
 * numbers are clamped to their range, invalid choices fall back to the default.
 * Returns only the parameters that were given, not a full set.
 */
export function sanitizeParams(effect: EffectDefinition, input: Record<string, unknown>): ParamValues {
  const clean: ParamValues = {}
  for (const [name, raw] of Object.entries(input)) {
    const value = sanitizeValue(effect, name, raw)
    if (value !== undefined) clean[name] = value
  }
  return clean
}

function sanitizeValue(effect: EffectDefinition, name: string, raw: unknown): ParamValue | undefined {
  const spec = effect.params[name]
  if (!spec) return undefined
  if (spec.kind === 'choice') {
    return spec.options.some((option) => option.value === raw) ? (raw as string) : spec.default
  }
  const value = Number(raw)
  return Number.isFinite(value) ? Math.min(spec.max, Math.max(spec.min, value)) : spec.default
}
