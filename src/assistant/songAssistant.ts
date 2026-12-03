import type { RackLayout } from '@/audio/rack'
import { emptySong } from '@/song/create'
import { applyEdits, type SongEdit } from '@/song/edits'
import type { Song } from '@/song/types'
import { describeSong, systemPrompt } from './prompts'
import type { ChatMessage } from './provider'
import { generate } from './providers'
import { draftSchema, draftToEdits, revisionSchema, revisionToEdits } from './schema'

/** What the assistant proposes: something to say, and edits to apply. */
export interface Proposal {
  reply: string
  edits: SongEdit[]
}

export interface DraftRequest {
  title: string
  artist: string
  instrument: 'guitar' | 'piano'
  /** The exact recording, when it was picked from the catalogue. */
  recording?: { album: string; year: number | null; durationSeconds: number }
  /** A chord chart the musician already has, if any. */
  chartText?: string
  /** Anything else: "the acoustic version", "capo 2", "I skip the second bridge". */
  notes?: string
}

/** Builds a whole song — structure, chords and a first pass of effects — from its name. */
export async function draftSong(request: DraftRequest, layout: RackLayout): Promise<{ song: Song; reply: string; problems: string[] }> {
  const draft = await generate({
    system: systemPrompt(layout),
    schema: draftSchema,
    effort: 'high',
    messages: [{ role: 'user', text: draftInstruction(request) }],
  })
  const { song, problems } = applyEdits(emptySong(), draftToEdits(draft))
  return { song, reply: draft.reply, problems }
}

/** Turns a request in plain language into edits to an existing song. */
export async function reviseSong(song: Song, instruction: string, layout: RackLayout, history: ChatMessage[] = []): Promise<Proposal> {
  const revision = await generate({
    system: systemPrompt(layout),
    schema: revisionSchema,
    effort: 'medium',
    messages: [
      ...history,
      { role: 'user', text: `The song as it stands now:\n${describeSong(song)}\n\nThe musician says: ${instruction}` },
    ],
  })
  return { reply: revision.reply, edits: revisionToEdits(revision) }
}

/** Asks for a fresh first pass of effects on a song whose structure already exists. */
export function redesignSong(song: Song, layout: RackLayout): Promise<Proposal> {
  return reviseSong(
    song,
    'Design the effects for this whole song from scratch so my solo performance feels like the studio recording. ' +
      'Recall how the record is produced in each section, use the "onTheRecord" measurements where present, ' +
      'and replace whatever effect settings are there now. Also update productionNotes with what the record sounds like.',
    layout,
  )
}

/** The request to set up a new song, in the musician's words. Also used for the "Copy for Claude" message. */
export function draftInstruction(request: DraftRequest): string {
  const lines = [
    `Set up "${request.title}"${request.artist ? ` by ${request.artist}` : ''} for me to perform solo, singing and playing ${request.instrument}.`,
    'Recall the studio recording as precisely as you can: its key, tempo, the order and length of its sections, the chords, and how each section is produced. Then design the effects so my solo performance carries that production.',
    'If you do not know this recording well, say so plainly in the reply and keep the structure simple rather than inventing detail.',
  ]
  if (request.recording) {
    const { album, year, durationSeconds } = request.recording
    const length = `${Math.floor(durationSeconds / 60)}:${String(Math.round(durationSeconds % 60)).padStart(2, '0')}`
    lines.push(
      `The recording I mean is the one on "${album}"${year ? ` (${year})` : ''}, which runs ${length}. ` +
        'Your sections at your tempo should add up to about that length.',
    )
  }
  if (request.chartText?.trim()) {
    lines.push(`Use this chord chart as the structure and chords (it is what I actually play):\n${request.chartText.trim()}`)
  }
  if (request.notes?.trim()) lines.push(`Notes from me: ${request.notes.trim()}`)
  return lines.join('\n\n')
}
