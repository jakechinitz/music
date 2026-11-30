import type { Key } from '@/shared/music/keys'

/**
 * An effect is described once, here, and everything else is derived from that
 * description: the sliders in the scene editor, the place in the signal chain,
 * and what the assistant knows it can ask for.
 */

/** The three signal paths effects can sit on. */
export type Target = 'voice' | 'instrument' | 'master'
export const TARGETS: readonly Target[] = ['voice', 'instrument', 'master']

export interface NumberParam {
  kind: 'number'
  label: string
  min: number
  max: number
  step: number
  default: number
  unit?: string
  description?: string
}

export interface ChoiceParam {
  kind: 'choice'
  label: string
  options: readonly { value: string; label: string }[]
  default: string
  description?: string
}

export type ParamSpec = NumberParam | ChoiceParam
export type ParamValue = number | string
export type ParamValues = Record<string, ParamValue>

/** What the song is doing right now, for effects that follow tempo or key. */
export interface MusicContext {
  bpm: number
  key: Key
}

/** When a change should land and how long it should take to get there. */
export interface Timing {
  /** Audio-clock time in seconds. */
  time: number
  /** Seconds to glide from the old setting to the new one. */
  ramp: number
}

/** A running instance of an effect inside an audio graph. */
export interface EffectNode {
  input: AudioNode
  output: AudioNode
  /** `params` always contains a valid value for every parameter of the effect. */
  update(params: ParamValues, music: MusicContext, timing: Timing): void
  /**
   * Optional. Called when the effect is switched on or off, so an effect that
   * does heavy work (such as listening for pitch) can rest while it is off.
   */
  setActive?(active: boolean, time: number): void
}

export interface EffectDefinition {
  id: string
  label: string
  /** One sentence on what it sounds like and when to use it. The assistant reads this. */
  description: string
  /** Which signal paths the effect is offered on. */
  targets: readonly Target[]
  params: Record<string, ParamSpec>
  create(context: BaseAudioContext): EffectNode
}

/** Shorthand used by effect definitions. */
export const number = (
  label: string,
  min: number,
  max: number,
  defaultValue: number,
  options: { step?: number; unit?: string; description?: string } = {},
): NumberParam => ({ kind: 'number', label, min, max, default: defaultValue, step: options.step ?? 0.01, ...options })

export const choice = <T extends string>(
  label: string,
  options: readonly { value: T; label: string }[],
  defaultValue: T,
  description?: string,
): ChoiceParam => ({ kind: 'choice', label, options, default: defaultValue, description })
