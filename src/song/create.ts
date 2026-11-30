import { applyChart, parseChart } from './chart'
import type { Song } from './types'

export function emptySong(): Song {
  return {
    id: crypto.randomUUID(),
    title: 'Untitled song',
    artist: '',
    key: 'C',
    bpm: 100,
    beatsPerBar: 4,
    productionNotes: '',
    baseScene: {},
    sections: [],
    updatedAt: new Date().toISOString(),
  }
}

export function songFromChart(chartText: string): Song {
  return applyChart(emptySong(), parseChart(chartText))
}

/** A public-domain song to try things out with before adding your own. */
export const DEMO_CHART = `title: Amazing Grace
artist: Traditional
key: G    bpm: 84    time: 3/4

[Intro]
G | % | D | G |

[Verse 1]
G | % | C | G |
G | % | D | % |
G | % | C | G |
Em | D | G | % |

[Verse 2]
G | % | C | G |
G | % | D | % |
G | % | C | G |
Em | D | G | % |

[Last verse]
G | % | C | G |
G | % | D | % |
G | % | C | G |
Em | D | G | % |

[Outro]
C | G | D | G |
`
