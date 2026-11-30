import { formatClock, formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Stack } from '@/shared/ui'
import { takeStore } from '@/song/takes'

/** Recent takes, ready to open and mix. */
export default function StudioHomeCard() {
  const { takes } = takeStore.use()

  return (
    <Card title="Studio" actions={<Button onClick={() => navigate('studio')}>Open</Button>}>
      {takes.length === 0 ? (
        <p className="muted">Recorded takes appear here. Mix them by describing what you want, then export.</p>
      ) : (
        <Stack tight>
          {takes.slice(0, 5).map((take) => (
            <button key={take.id} type="button" className="home-item" onClick={() => navigate(`studio/${take.id}`)}>
              <strong>{take.name}</strong>
              <span className="muted small">
                {formatClock(take.durationSeconds)} · {formatDate(take.createdAt)}
              </span>
            </button>
          ))}
        </Stack>
      )}
    </Card>
  )
}
