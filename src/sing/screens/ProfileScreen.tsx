import { navigate } from '@/shared/router'
import { Button, Card, Notice, Progress, Row, Stack } from '@/shared/ui'
import { findExercise } from '../exercises'
import { buildProfile, nextFocus, type AspectStanding } from '../profile'
import { singStore } from '../store'

/** The measurable aspects of the singer's voice, how each is trending, and what to do next. */
export function ProfileScreen() {
  const { results } = singStore.use()
  const profile = buildProfile(results)
  const focus = nextFocus(profile)
  const focusExercise = findExercise(focus.exerciseId)

  return (
    <Stack>
      <Card title="Work on this next">
        <Row spread>
          <div className="grow">
            <h3>{focus.label}</h3>
            <p className="muted">
              {focus.score === null
                ? `Not measured yet. ${focus.measures}`
                : `Your lowest score right now (${focus.score}). ${focus.measures}`}
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate(`sing/exercise/${focus.exerciseId}`)}>
            {focusExercise?.title}
          </Button>
        </Row>
      </Card>

      <div className="card-grid">
        {profile.map((aspect) => (
          <AspectCard key={aspect.id} aspect={aspect} />
        ))}
      </div>

      <Notice>
        <strong>What these numbers are.</strong> A microphone can measure pitch, timing and loudness, so that is what
        the scores are built from: how close, how steady, how long, how wide, how even. It cannot hear tension, see how
        you breathe, or judge whether your tone is beautiful — "Sustain" stands in for breath support because that is
        its audible result. Treat the scores as a mirror for practice, not a verdict, and a teacher's ears as the real
        thing.
      </Notice>
    </Stack>
  )
}

function AspectCard({ aspect }: { aspect: AspectStanding }) {
  return (
    <Card title={aspect.label} actions={<TrendBadge trend={aspect.trend} />}>
      <Stack tight>
        <Row spread>
          <span className="sing-big">{aspect.score ?? '–'}</span>
          <Sparkline scores={aspect.history.map((point) => point.score)} />
        </Row>
        <Progress fraction={(aspect.score ?? 0) / 100} />
        <p className="muted small">{aspect.measures}</p>
        <div>
          <Button size="small" onClick={() => navigate(`sing/exercise/${aspect.exerciseId}`)}>
            Train with {findExercise(aspect.exerciseId)?.title.toLowerCase()}
          </Button>
        </div>
      </Stack>
    </Card>
  )
}

function TrendBadge({ trend }: { trend: number | null }) {
  if (trend === null) return null
  if (Math.abs(trend) < 3) return <span className="muted small">steady</span>
  return (
    <span className={trend > 0 ? 'sing-trend sing-trend--up' : 'sing-trend sing-trend--down'}>
      {trend > 0 ? '▲' : '▼'} {Math.abs(trend)}
    </span>
  )
}

/** Score per practice day as a small line, oldest on the left. */
function Sparkline({ scores }: { scores: number[] }) {
  if (scores.length < 2) return null
  const width = 120
  const height = 32
  const recent = scores.slice(-20)
  const points = recent
    .map((score, index) => `${(index / (recent.length - 1)) * width},${height - (score / 100) * height}`)
    .join(' ')
  return (
    <svg className="sing-sparkline" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
