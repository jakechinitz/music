/**
 * Looking songs up in a public music catalogue, so a song can be picked by
 * name and the exact recording (album, year, length) is known.
 *
 * This uses Apple's iTunes Search API because it needs no account or key and
 * can be called straight from the browser. Like every streaming service it
 * gives details and a 30-second preview, never the full audio — for measured
 * analysis of a record, upload a file you own on the song's "The record" tab.
 */
export interface CatalogSong {
  id: string
  title: string
  artist: string
  album: string
  year: number | null
  durationSeconds: number
  artworkUrl: string
  /** A 30-second sample, for checking it is the right recording. */
  previewUrl: string | null
}

const SEARCH_URL = 'https://itunes.apple.com/search'

export async function searchSongs(query: string, signal?: AbortSignal): Promise<CatalogSong[]> {
  const url = `${SEARCH_URL}?${new URLSearchParams({ term: query, entity: 'song', media: 'music', limit: '8' })}`
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`The song catalogue did not answer (${response.status}).`)
  return parseSearchResults(await response.json())
}

/** Picks the fields we use out of the catalogue's answer, skipping anything malformed. */
export function parseSearchResults(body: unknown): CatalogSong[] {
  const results = (body as { results?: unknown })?.results
  if (!Array.isArray(results)) return []
  return results.flatMap((raw: Record<string, unknown>) => {
    if (raw?.kind !== 'song' || typeof raw.trackName !== 'string' || typeof raw.artistName !== 'string') return []
    const year = typeof raw.releaseDate === 'string' ? new Date(raw.releaseDate).getUTCFullYear() : NaN
    return [
      {
        id: String(raw.trackId),
        title: raw.trackName,
        artist: raw.artistName,
        album: typeof raw.collectionName === 'string' ? raw.collectionName : '',
        year: Number.isFinite(year) ? year : null,
        durationSeconds: typeof raw.trackTimeMillis === 'number' ? raw.trackTimeMillis / 1000 : 0,
        artworkUrl: typeof raw.artworkUrl100 === 'string' ? raw.artworkUrl100 : '',
        previewUrl: typeof raw.previewUrl === 'string' ? raw.previewUrl : null,
      },
    ]
  })
}
