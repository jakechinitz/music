import { Button, Row, Stack } from '@/shared/ui'
import type { Recall } from './review'

/** The three honest answers after revisiting a skill. The answer sets when it comes back. */
export function RecallButtons({ onRate }: { onRate: (recall: Recall) => void }) {
  return (
    <Stack tight>
      <strong>How did it go?</strong>
      <Row>
        <Button variant="primary" title="It comes back after a longer gap." onClick={() => onRate('solid')}>
          Still solid
        </Button>
        <Button title="It comes back sooner." onClick={() => onRate('shaky')}>
          Shaky
        </Button>
        <Button variant="ghost" title="It goes back to the skills you are learning." onClick={() => onRate('lost')}>
          Lost it
        </Button>
      </Row>
      <span className="muted small">Solid skills come back less often; shaky ones sooner; a lost one goes back to learning.</span>
    </Stack>
  )
}
