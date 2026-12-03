import { useEffect, useRef, useState } from 'react'
import { describeMicrophoneError } from '@/shared/audio/microphone'
import { formatClock } from '@/shared/format'
import { Button, Notice, Row, Stack } from '@/shared/ui'
import { briefFor } from './index'
import { takeCheck, type CheckPhase, type CheckTake } from './takeCheck'
import type { CheckOutcome, SkillCheck } from './types'

/** The headline of an outcome, short enough to keep as the record of a try. */
export function headline(outcome: CheckOutcome): string {
  const [first] = outcome.results
  return first ? `${first.label}: ${first.value}` : 'Not enough was heard'
}

/**
 * One measured test, from "ready" to the verdict: says what to play, counts
 * in, listens, and shows what was measured against what was asked.
 */
export function CheckRunner(props: { check: SkillCheck; onOutcome: (outcome: CheckOutcome) => void }) {
  const { check } = props
  const brief = briefFor(check)
  const [phase, setPhase] = useState<CheckPhase | null>(null)
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null)
  const [error, setError] = useState<string | null>(null)
  const take = useRef<CheckTake | null>(null)
  const secondsLeft = useSecondsUntil(phase?.kind === 'listening' ? phase.until : null)

  // Leaving mid-test must release the microphone.
  useEffect(() => () => take.current?.cancel(), [])

  const start = async () => {
    setError(null)
    setOutcome(null)
    try {
      take.current = await takeCheck(check, setPhase)
    } catch (failure) {
      return setError(describeMicrophoneError(failure))
    }
    try {
      const result = await take.current.outcome
      if (result) {
        setOutcome(result)
        props.onOutcome(result)
      }
    } catch {
      setError('That recording could not be read back. Try again.')
    } finally {
      take.current = null
      setPhase(null)
    }
  }

  return (
    <Stack tight className="learn-check-run">
      <Row spread>
        <strong>{brief.title}</strong>
        <span className="muted small">Pass: {brief.target}</span>
      </Row>
      <p>{brief.how}</p>
      {check.honesty && <p className="muted small">{check.honesty}</p>}

      {phase?.kind === 'count-in' && <Notice>Four clicks… start on the fifth beat.</Notice>}
      {phase?.kind === 'listening' && (
        <Row>
          <span className="learn-clock">{formatClock(secondsLeft)}</span>
          <span className="muted">Listening — play now.</span>
          {!brief.countInBpm && <Button onClick={() => take.current?.finish()}>I'm done</Button>}
          <Button variant="ghost" onClick={() => take.current?.cancel()}>
            Cancel
          </Button>
        </Row>
      )}
      {phase?.kind === 'judging' && <span className="muted">Listening back…</span>}

      {outcome && <Verdict outcome={outcome} />}
      {error && <Notice tone="bad">{error}</Notice>}

      {!phase && (
        <div>
          <Button variant={outcome ? 'default' : 'primary'} onClick={start}>
            {outcome ? 'Try again' : `● Take the test · ${formatLength(brief.seconds)}`}
          </Button>
        </div>
      )}
    </Stack>
  )
}

function Verdict({ outcome }: { outcome: CheckOutcome }) {
  return (
    <Notice tone={outcome.passed ? 'info' : 'warn'}>
      <Stack tight>
        <strong>{outcome.passed ? '✓ Passed' : 'Not yet'}</strong>
        {outcome.results.length > 0 && (
          <ul className="learn-check-results">
            {outcome.results.map((result) => (
              <li key={result.label} className={result.ok ? 'learn-check-result--ok' : 'learn-check-result--miss'}>
                <span>
                  {result.ok ? '✓' : '✗'} {result.label}
                </span>
                <span className="mono">{result.value}</span>
                <span className="muted small">needs {result.target}</span>
              </li>
            ))}
          </ul>
        )}
        <span>{outcome.advice}</span>
      </Stack>
    </Notice>
  )
}

function formatLength(seconds: number): string {
  return seconds >= 60 ? `${Math.round(seconds / 60)} min` : `${seconds} s`
}

/** Whole seconds left until a clock time, ticking; zero when there is none. */
function useSecondsUntil(until: number | null): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (until === null) return
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [until])
  return until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000))
}
