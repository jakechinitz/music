import { useEffect, useRef, useState } from 'react'
import { formatClock } from '@/shared/format'
import { Button, Notice } from '@/shared/ui'
import { searchSongs, type CatalogSong } from './catalog'
import './catalog.css'

/** Type a song name, hear a preview to be sure, and pick the exact recording. */
export function SongSearch(props: { onPick: (song: CatalogSong) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CatalogSong[]>([])
  const [error, setError] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState<string | null>(null)
  const player = useRef<HTMLAudioElement>(null)

  // Search shortly after typing stops, dropping answers to outdated queries.
  useEffect(() => {
    if (query.trim().length < 3) return setResults([])
    const request = new AbortController()
    const timer = setTimeout(() => {
      searchSongs(query, request.signal).then(
        (found) => {
          setResults(found)
          setError(null)
        },
        (failure) => request.signal.aborted || setError(failure instanceof Error ? failure.message : String(failure)),
      )
    }, 350)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [query])

  const togglePreview = (song: CatalogSong) => {
    const audio = player.current
    if (!audio || !song.previewUrl) return
    if (previewing === song.id) {
      audio.pause()
      setPreviewing(null)
    } else {
      audio.src = song.previewUrl
      void audio.play()
      setPreviewing(song.id)
    }
  }

  return (
    <div className="catalog">
      <input
        type="text"
        value={query}
        placeholder="Search for a song — e.g. fast car tracy chapman"
        onChange={(event) => setQuery(event.target.value)}
      />
      <audio ref={player} onEnded={() => setPreviewing(null)} />
      {error && <Notice tone="bad">{error} You can still type the title and artist below.</Notice>}
      {results.length > 0 && (
        <ul className="catalog__results">
          {results.map((song) => (
            <li key={song.id} className="catalog__result">
              {song.artworkUrl && <img src={song.artworkUrl} alt="" width={44} height={44} />}
              <div className="grow">
                <strong>{song.title}</strong>
                <div className="muted small">
                  {song.artist} · {song.album}
                  {song.year && ` · ${song.year}`} · {formatClock(song.durationSeconds)}
                </div>
              </div>
              {song.previewUrl && (
                <Button size="small" onClick={() => togglePreview(song)}>
                  {previewing === song.id ? '■ Stop' : '▶ Preview'}
                </Button>
              )}
              <Button
                size="small"
                variant="primary"
                onClick={() => {
                  player.current?.pause()
                  setPreviewing(null)
                  setResults([])
                  setQuery('')
                  props.onPick(song)
                }}
              >
                Use this
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
