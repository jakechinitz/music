import { freeSing } from './freeSing'
import { intervals } from './intervals'
import { longTones } from './longTones'
import { pitchMatching } from './pitchMatching'
import { rangeFinder } from './rangeFinder'
import { scales } from './scales'
import { sirens } from './sirens'
import type { Exercise } from './types'
import { vibrato } from './vibrato'

/** Every exercise, in the order a session naturally runs: measure, warm up, train, explore. */
export const exercises: Exercise[] = [rangeFinder, sirens, pitchMatching, longTones, scales, intervals, vibrato, freeSing]

export function findExercise(id: string | undefined): Exercise | undefined {
  return exercises.find((exercise) => exercise.id === id)
}
