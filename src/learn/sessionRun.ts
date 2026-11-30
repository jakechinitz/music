import { createStore } from '@/shared/storage/documents'
import type { SessionPlan, SessionBlock } from './session'
import { isRunning, newTimer, startTimer, type Timer } from './timer'

/**
 * A session in progress. It is saved on every change, so closing the tab or
 * reloading mid-session loses nothing.
 */
export interface SessionRun {
  plan: SessionPlan
  /** Index of the current block; equal to the number of blocks once finished. */
  index: number
  timer: Timer
}

export const sessionRun = createStore<{ run: SessionRun | null }>('learn-session', { run: null })

export function beginRun(plan: SessionPlan): SessionRun {
  return { plan, index: 0, timer: newTimer(plan.blocks[0].minutes) }
}

export function currentBlock(run: SessionRun): SessionBlock | undefined {
  return run.plan.blocks[run.index]
}

export function isFinished(run: SessionRun): boolean {
  return run.index >= run.plan.blocks.length
}

/** Moves to another block. A running clock keeps running into the new block. */
export function goToBlock(run: SessionRun, index: number, now: number): SessionRun {
  const target = Math.max(0, Math.min(index, run.plan.blocks.length))
  const block = run.plan.blocks[target]
  const fresh = newTimer(block?.minutes ?? 0)
  return { ...run, index: target, timer: block && isRunning(run.timer) ? startTimer(fresh, now) : fresh }
}

/** Minutes of the plan that lie before the current block. */
export function minutesDone(run: SessionRun): number {
  return run.plan.blocks.slice(0, run.index).reduce((sum, block) => sum + block.minutes, 0)
}
