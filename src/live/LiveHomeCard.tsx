import { formatDate } from '@/shared/format'
import { navigate } from '@/shared/router'
import { Button, Card, Stack } from '@/shared/ui'
import { openSong, songStore } from '@/song/store'

/** Your songs, most recently edited first, one click from the stage. */
export default function LiveHomeCard() {
  const { songs } = songStore.use()
  const recent = [...songs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)

  const open = (id: string) => {
    openSong(id)
    navigate('live')
  }

  return (
    <Card title="Live" actions={<Button onClick={() => navigate('live')}>{songs.length ? 'Open' : 'Add your first song'}</Button>}>
      {recent.length === 0 ? (
        <p className="muted">Play a song and have reverb, harmonies and pedals follow you through it.</p>
      ) : (
        <Stack tight>
          {recent.map((song) => (
            <button key={song.id} type="button" className="home-item" onClick={() => open(song.id)}>
              <span>
                <strong>{song.title}</strong> <span className="muted">{song.artist}</span>
              </span>
              <span className="muted small">{formatDate(song.updatedAt)}</span>
            </button>
          ))}
        </Stack>
      )}
    </Card>
  )
}
