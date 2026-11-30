import { describe, expect, it } from 'vitest'
import { parseSearchResults } from './catalog'

describe('parseSearchResults', () => {
  it('reads songs and ignores everything else', () => {
    const songs = parseSearchResults({
      resultCount: 3,
      results: [
        {
          kind: 'song',
          trackId: 79565507,
          trackName: 'Fast Car',
          artistName: 'Tracy Chapman',
          collectionName: 'Tracy Chapman',
          releaseDate: '1988-04-05T07:00:00Z',
          trackTimeMillis: 296800,
          artworkUrl100: 'https://example.com/art.jpg',
          previewUrl: 'https://example.com/preview.m4a',
        },
        { kind: 'music-video', trackName: 'Fast Car', artistName: 'Tracy Chapman' },
        { kind: 'song', trackId: 1 },
      ],
    })
    expect(songs).toEqual([
      {
        id: '79565507',
        title: 'Fast Car',
        artist: 'Tracy Chapman',
        album: 'Tracy Chapman',
        year: 1988,
        durationSeconds: 296.8,
        artworkUrl: 'https://example.com/art.jpg',
        previewUrl: 'https://example.com/preview.m4a',
      },
    ])
  })

  it('copes with an unexpected answer', () => {
    expect(parseSearchResults(null)).toEqual([])
    expect(parseSearchResults({ results: 'nope' })).toEqual([])
  })
})
