import { songFileText, SONG_FILE_FORMAT } from '@/song/file'
import type { Song } from '@/song/types'
import { DESIGN_JUDGEMENT, effectCatalogue } from './prompts'
import { draftInstruction, type DraftRequest } from './songAssistant'

/**
 * Doing the assistant's job in a Claude chat instead of through the API: the
 * app builds a message to paste into any chat, and reads the song file in the
 * reply. Costs nothing beyond the chat itself.
 */

/** How to write a song file, for whoever writes one: the chat message, and the song-designer skill. */
export function songFileGuide(): string {
  return `# Song files for the Music app's live tool

## What the live tool does
A solo musician plays a song live, singing while playing acoustic guitar or piano. The app listens, follows where they are in the song, and switches effects automatically so the solo performance carries the feel of the finished studio recording: the reverbs, delays, doubled and harmonised vocals, the lift in the chorus, the drive on a solo. A song file says which effects are on in which part of the song and how they are set.

## The file
One JSON object:

\`\`\`json
{
  "format": "${SONG_FILE_FORMAT}",
  "version": 1,
  "title": "Song title",
  "artist": "Artist",
  "key": "G",
  "bpm": 96,
  "beatsPerBar": 4,
  "productionNotes": "What the studio recording sounds like, section by section, in a short paragraph.",
  "sound": {
    "voice": { "compressor": { "amount": 0.45 }, "reverb": { "size": 1.8, "mix": 0.15 } },
    "instrument": { "reverb": { "mix": 0.12 } }
  },
  "sections": [
    { "name": "Verse 1", "chart": "G | D | Em | C |\\nG | D | C | % |" },
    {
      "name": "Chorus 1",
      "chart": "C | G | D | Em |\\nC | G | D | % |",
      "sound": { "voice": { "harmony": { "voice1": "third-above", "level": 0.45 }, "reverb": { "mix": 0.25 } } },
      "moments": [ { "fromBar": 8, "toBar": 8, "sound": { "voice": { "delay": { "time": "1/4", "mix": 0.3 } } } } ]
    }
  ]
}
\`\`\`

- **id**: if the file you were given has an "id", keep it exactly, so importing updates that song instead of making a copy.
- **sound** at the top is the whole song. A section's **sound** changes it while that section plays, and only then: the next section goes back to the top-level sound plus its own changes, so nothing carries over from one section to the next. **moments** change it for a range of bars inside a section (bars count from 1): a delay throw on the last line, a swell into the chorus.
- Inside a sound, each path — **voice** (the vocal mic), **instrument** (the guitar or piano), **master** (everything together) — maps effect ids to their settings. Settings you leave out keep their defaults.
- An effect set to **null** is switched off there: \`"reverb": null\` in a verse turns off a reverb the whole song has. An effect not mentioned carries on from the layer above. Put what is constant at the top and only differences in sections.
- **chart**: bars separated by "|", lines by "\\n". Several chords in one bar share it equally ("Em C" is two beats each in 4/4). "%" repeats the previous bar. No lyrics. Every section needs at least one bar.
- Section names should be unique ("Chorus 1", "Chorus 2"); sections play in the order listed.
- Numbers outside an effect's range are clamped and unknown effects are skipped, but write valid ones.

## Effects
${effectCatalogue()}

## Judgement
${DESIGN_JUDGEMENT}
- If the musician uses one microphone for voice and instrument together, every voice and instrument effect is heard on both: keep overdrive, fuzz and tremolo gentle or leave them out, and expect harmonies to follow whatever note is loudest.
- Recall the studio recording as precisely as you can: key, tempo, the order and length of sections, the chords, and how each section is produced. If you do not know it well, say so plainly and keep the structure simple rather than inventing detail.
- When asked to change a song, change exactly what was asked and leave everything else as it is. "A bit more" means a small step.
`
}

export type ChatTask = { kind: 'new'; request: DraftRequest } | { kind: 'edit'; song: Song; request: string }

/** The whole message to paste into a Claude chat. */
export function chatMessage(task: ChatTask): string {
  const ask =
    task.kind === 'new'
      ? draftInstruction(task.request)
      : `Here is my song file:\n\n\`\`\`json\n${songFileText(task.song)}\`\`\`\n\nWhat I want: ${task.request.trim() || '(write what you want changed here)'}`

  return `I'm using the live tool in my Music app. ${task.kind === 'new' ? 'Please set up a song for it.' : 'Please change this song.'}

${ask}

Reply with one or two sentences on what you did, then the complete song file as a single JSON code block. If you can create files, also save it as a downloadable .json file. Follow the guide below exactly (if you have the song-designer skill, it describes the same format).

---

${songFileGuide()}`
}
