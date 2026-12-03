import { formatClock } from '@/shared/format'
import { midiToName } from '@/shared/music/notes'
import type { RhythmMeasures } from '@/shared/analysis/rhythm'
import type { TuningMeasures } from '@/shared/analysis/tuning'
import type { VoiceMeasures } from '@/shared/analysis/voice'
import type { Finding, Focus, Instrument, Measures } from './types'

/**
 * Turns measurements into coaching. Each rule below is one thing a teacher
 * would point out: what was heard, why it happens, how to fix it, a picture to
 * hold in mind, and a few minutes of practice aimed at exactly that.
 *
 * To teach the coach something new, add a rule to `voiceRules` or
 * `playingRules`. A rule returns a Finding when it applies and null otherwise.
 */
export interface Diagnosis {
  /** Most important first. */
  findings: Finding[]
  /** What is already going well, in the player's favour. */
  strengths: string[]
}

export function diagnose(measures: Measures, focus: Focus, instrument: Instrument): Diagnosis {
  const findings: Finding[] = []
  const strengths: string[] = []

  if (measures.voice) {
    findings.push(...applyRules(voiceRules, measures.voice))
    strengths.push(...voiceStrengths(measures.voice))
  }
  if (measures.rhythm) {
    findings.push(...applyRules(playingRules, measures.rhythm, instrument))
    strengths.push(...rhythmStrengths(measures.rhythm, instrument))
  }
  if (measures.tuning) {
    const tuning = tuningFinding(measures.tuning, instrument)
    if (tuning) findings.push(tuning)
    else if (instrument === 'guitar') strengths.push('Your guitar is in tune.')
  }

  // A mixed recording makes the voice harder to isolate, so its findings are softened.
  const adjusted = focus === 'both' ? findings.map(softenVoiceFinding) : findings
  return { findings: adjusted.sort((a, b) => b.severity - a.severity), strengths }
}

type Rule<M, Extra extends unknown[] = []> = (measures: M, ...extra: Extra) => Finding | null

function applyRules<M, Extra extends unknown[]>(rules: Rule<M, Extra>[], measures: M, ...extra: Extra): Finding[] {
  return rules.flatMap((rule) => rule(measures, ...extra) ?? [])
}

const at = (moments: number[]) => moments.slice(0, 3).map(formatClock).join(', ')

// ── Singing ────────────────────────────────────────────────────────────────

const voiceRules: Rule<VoiceMeasures>[] = [
  (voice) => {
    const gap = voice.lowNotesBiasCents - voice.highNotesBiasCents
    if (voice.highNotesBiasCents > -18 || gap < 12) return null
    return {
      id: 'high-notes-flat',
      severity: 3,
      title: 'Your high notes land flat',
      evidence: `Your highest notes (around ${midiToName(voice.highestMidi)}) sat about ${-voice.highNotesBiasCents} cents under pitch, while your lower notes were within ${Math.abs(voice.lowNotesBiasCents)} cents.`,
      moments: voice.moments.flattestNotes,
      cause:
        'When a note feels high, the body reaches for it: the chin lifts, the throat tightens and the breath stays the same. A tight throat cannot stretch the vocal folds enough, so the note stops just short.',
      fixes: [
        'Keep your chin level — if anything, tuck it very slightly as you go up. Watch yourself in a mirror on the high phrase.',
        'Give the high note more breath energy from low in the body (belly and ribs), not more squeeze in the throat.',
        'Open the vowel a little on the top note: "ee" towards "ih", "oo" towards "uh". Narrow vowels pinch up high.',
        'Hear the note in your head, slightly higher than feels natural, before you sing it.',
      ],
      analogy:
        'Do not climb up to the note and grab for the ledge. Imagine you are already above it and set your voice down on top of it, like placing a glass on a shelf.',
      drill: {
        title: 'Slide over the top',
        minutes: 3,
        steps: [
          'On a lip trill (or "ng" as in "sing"), slide from a comfortable middle note up to one note above your high note and back down. 6 times, easy and quiet.',
          'Sing the high phrase on "nay" (bright and a bit bratty), chin level. 4 times.',
          'Sing it with the words, keeping the feeling of the "nay". 4 times.',
        ],
        goal: 'The top note sounds as easy as the note before it. Check it in Sing ▸ Free singing: the line should sit in the middle of the note, not under it.',
      },
    }
  },

  (voice) => {
    if (voice.biasCents > -15 || voice.lowNotesBiasCents - voice.highNotesBiasCents >= 12) return null
    return {
      id: 'flat-overall',
      severity: voice.biasCents <= -25 ? 3 : 2,
      title: 'You sing a little under the note throughout',
      evidence: `Across ${voice.noteCount} notes you sat about ${-voice.biasCents} cents below pitch. ${voice.inTunePercent}% of notes landed within 20 cents.`,
      moments: voice.moments.flattestNotes,
      cause:
        'A consistently flat voice usually means low energy rather than a bad ear: not quite enough breath behind the sound, a dull, dropped facial posture, or listening to yourself instead of the accompaniment.',
      fixes: [
        'Lift your cheeks as if about to smile, and keep the inside of your mouth tall. A brighter tone sits higher in pitch.',
        'Sing a notch louder and more energised than feels necessary — flatness often disappears with commitment.',
        'Turn the accompaniment up (or play the chord first) and tune to it, not to your memory of the song.',
      ],
      analogy: 'Aim for the top half of each note, the way you would aim a dart at the upper half of the bullseye.',
      drill: {
        title: 'Find the centre against a drone',
        minutes: 3,
        steps: [
          'Play and hold one comfortable note on your instrument (or use Sing ▸ Pitch matching).',
          'Hum it. Deliberately slide a little below, then a little above, then settle where your voice and the note stop "wobbling" against each other.',
          'Repeat on four different notes, then sing the first line of your song, landing each first note the same way.',
        ],
        goal: 'You can feel the difference between under, over and dead-centre, and land centre on the first try.',
      },
    }
  },

  (voice) => {
    if (voice.biasCents < 15) return null
    return {
      id: 'sharp-overall',
      severity: voice.biasCents >= 25 ? 3 : 2,
      title: 'You sing a little above the note',
      evidence: `Across ${voice.noteCount} notes you sat about ${voice.biasCents} cents above pitch.`,
      moments: [],
      cause:
        'Sharpness comes from pushing: too much air pressure, a tight jaw or tongue, or over-brightening the sound. It often shows up when singing loudly or nervously.',
      fixes: [
        'Sing the same phrase at half the volume. If the pitch settles, you were pushing.',
        'Let the jaw hang loose and keep the tongue tip resting behind the bottom teeth.',
        'Breathe out a little before starting the phrase so you are not launching it on a full, pressurised breath.',
      ],
      analogy: 'Sit down into the note, as if lowering yourself into a chair, instead of jumping at it.',
      drill: {
        title: 'Soft descending slides',
        minutes: 3,
        steps: [
          'On a quiet "oo", slide slowly from a middle note down five notes. 6 times, as relaxed as a sigh.',
          'Sing your phrase quietly on "oo", then quietly with words, then at normal volume keeping the same ease.',
        ],
        goal: 'The phrase stays on pitch at full volume, and feels no harder than the quiet version.',
      },
    }
  },

  (voice) => {
    if (voice.saggingEndsPercent < 30) return null
    return {
      id: 'sagging-ends',
      severity: 3,
      title: 'Long notes sink flat before they end',
      evidence: `${voice.saggingEndsPercent}% of your held notes dropped 25 cents or more in their last moments${voice.moments.saggingEnds.length ? ` (listen at ${at(voice.moments.saggingEnds)})` : ''}.`,
      moments: voice.moments.saggingEnds,
      cause:
        'This is breath support running out. As the air gets low, the ribs collapse and the pressure under the note falls, and the pitch falls with it. It also happens when you relax because the note is "nearly over".',
      fixes: [
        'Keep your ribs wide for the whole note. Put your hands on your lower ribs and do not let them fall until after the sound stops.',
        'Grow slightly louder through the last part of a held note instead of fading. It is impossible to sag while you crescendo.',
        'Plan your breaths: mark where you breathe so long notes start on a full tank, not the end of one.',
      ],
      analogy:
        'Carry the note like a full tray across a room: your arms stay engaged until the tray is on the table. Most spills happen in the last step.',
      drill: {
        title: 'Hiss, then hold',
        minutes: 4,
        steps: [
          'Breathe in low for 4 counts. Hiss out on "sss" for 16 counts, perfectly even, ribs wide. 3 times.',
          'Now hold a comfortable "ah" for 8 counts, growing slightly louder on counts 7 and 8, and stop cleanly. 5 times.',
          'Sing just the last note of each phrase in your song the same way.',
        ],
        goal: 'In Sing ▸ Long tones, "Drift start to end" stays within about 10 cents.',
      },
    }
  },

  (voice) => {
    if (voice.scoopPercent < 35) return null
    return {
      id: 'scooping',
      severity: 2,
      title: 'You slide up into most notes',
      evidence: `${voice.scoopPercent}% of your longer notes started 40 cents or more below pitch and slid up${voice.moments.scoops.length ? ` (for example at ${at(voice.moments.scoops)})` : ''}.`,
      moments: voice.moments.scoops,
      cause:
        'A scoop means the voice starts before the ear has chosen the note. A slide here and there is style; on most notes it makes the tuning sound vague and the rhythm late.',
      fixes: [
        'Hear the first note of each phrase in your head before you make a sound.',
        'Start notes with a clean, light onset — think of a silent "h" and the note arriving together.',
        'Keep scoops as a choice: pick the two or three notes where a slide adds feeling, and hit the rest dead on.',
      ],
      analogy:
        'Press the note like a piano key: it is fully there the instant you touch it. Right now you are playing it like a trombone slide.',
      drill: {
        title: 'Short, clean starts',
        minutes: 3,
        steps: [
          'Take the first note of a phrase. Sing it five times as a short "ha" — on the pitch immediately, no slide.',
          'Now sing it short, then immediately again held for 4 counts, starting exactly the same way.',
          'Sing the whole phrase with every note started that cleanly. Repeat for three phrases.',
        ],
        goal: 'In Sing ▸ Pitch matching, your notes start inside the target bar instead of rising into it.',
      },
    }
  },

  (voice) => {
    if (voice.waverCents < 22) return null
    return {
      id: 'wavering',
      severity: 2,
      title: 'Held notes wobble',
      evidence: `While you held notes, the pitch moved around by about ±${voice.waverCents} cents. A steady note stays within about ±12.`,
      moments: [],
      cause:
        'An unsteady note is an unsteady stream of air. The breath is coming out in small pushes instead of one even flow, often because the belly or throat is gripping.',
      fixes: [
        'Practise the airflow alone first: a long, even hiss with no surges.',
        'Sing through a narrow straw (or on a lip trill). The back-pressure evens out the air for you; then copy that feeling on a vowel.',
        'Sing at a medium volume. Very soft and very loud are both harder to keep steady.',
      ],
      analogy: 'Pour the sound like water from a jug in one thin, steady stream, not in gulps.',
      drill: {
        title: 'Straw, then vowel',
        minutes: 3,
        steps: [
          'Hold one comfortable note through a straw (or on a lip trill) for 8 counts. 4 times.',
          'Same note: 4 counts through the straw, then take it away and continue on "oo" for 4 counts without anything changing.',
          'Move up one note and repeat, for five notes.',
        ],
        goal: 'In Sing ▸ Long tones, "Pitch waver" reads ±12 cents or less.',
      },
    }
  },

  (voice) => {
    if (voice.spreadCents < 28 || voice.inTunePercent >= 60) return null
    return {
      id: 'inconsistent-pitch',
      severity: 2,
      title: 'Your tuning varies from note to note',
      evidence: `Only ${voice.inTunePercent}% of your notes landed within 20 cents, and they scattered by about ±${voice.spreadCents} cents — some high, some low, with no single direction.`,
      moments: voice.moments.flattestNotes,
      cause:
        'When errors go both ways, the link between hearing a note and producing it is still being built. That is normal, and it is the most trainable thing in singing.',
      fixes: [
        'Slow down. Sing the melody at half speed so each note has time to settle before you leave it.',
        'Play the melody on your instrument and sing along with it, then alternate: play a phrase, sing it back.',
        'Use a pitch display for a few minutes a day. Seeing the line makes the ear learn faster.',
      ],
      analogy:
        'It is like learning to throw at a target: you do not get accurate by throwing harder, but by throwing slowly, looking where each one landed, and adjusting.',
      drill: {
        title: 'Half-speed melody with a reference',
        minutes: 4,
        steps: [
          'Pick the four-bar phrase you find hardest.',
          'Play its notes one at a time on your instrument; sing each on "noo" and hold until it matches.',
          'Sing the phrase at half speed on "noo", then at half speed with words, then at full speed.',
        ],
        goal: 'Three clean run-throughs in a row at full speed. Sing ▸ Pitch matching will show the same improvement as a rising score.',
      },
    }
  },

  (voice) => {
    if (voice.clarity >= 0.82) return null
    return {
      id: 'breathy-tone',
      severity: 1,
      title: 'Your tone is airy',
      evidence: `Tone clarity measured ${voice.clarity.toFixed(2)}; a clean, ringing tone measures above 0.9. (A noisy room lowers this too — if the room was loud, ignore this one.)`,
      moments: [],
      cause:
        'A breathy sound means air is escaping between the vocal folds without being turned into sound. It can be a style, but as a default it costs volume, tuning and stamina.',
      fixes: [
        'Use less air, not more. Breathy singers usually push a lot of breath through a loose closure.',
        'Find a clean start: say "uh-oh" and notice the tiny, gentle click before each vowel. Start sung notes with a hint of that.',
        'Practise on a bright, slightly nasal "nay" or "nya" — it is hard to sing those breathily.',
      ],
      analogy: 'A breathy note is a tyre with a slow leak: most of the air escapes without doing any work.',
      drill: {
        title: 'Bright starts',
        minutes: 2,
        steps: [
          'Say "uh-oh" five times, feeling the clean start of each sound.',
          'On one comfortable note sing "nay-nay-nay-nay-nay", bright and a little bratty. Move up five notes.',
          'Sing one phrase of your song on "nay", then with words, keeping that focused sound.',
        ],
        goal: 'The phrase sounds clearer and carries further at the same effort.',
      },
    }
  },

  (voice) => {
    if (voice.dynamicRangeDb >= 5 || voice.noteCount < 12) return null
    return {
      id: 'flat-dynamics',
      severity: 1,
      title: 'Everything is at one volume',
      evidence: `Your loudest and quietest notes were only ${voice.dynamicRangeDb} dB apart. Expressive singing usually spans 10 dB or more.`,
      moments: [],
      cause:
        'When attention is on getting the notes right, volume gets left on one setting. The result is accurate but flat, like reading a story in a monotone.',
      fixes: [
        'Decide where the song is quietest and where it peaks, and mark both on your lyric sheet.',
        'Speak the lyric aloud as if telling it to one person. Notice which words you naturally lean on, and sing those the same way.',
        'Let verses sit lower so the chorus has somewhere to go.',
      ],
      analogy: 'Volume is the camera zoom of a song: stay at one distance and even a good scene looks dull.',
      drill: {
        title: 'Three ways through one verse',
        minutes: 3,
        steps: [
          'Sing the verse as quietly as you can while still singing.',
          'Sing it full and strong.',
          'Sing it shaped: start soft, lean on the important words, and grow into the last line.',
        ],
        goal: 'Record the shaped version: the loud and soft notes should now be clearly different to your own ear.',
      },
    }
  },
]

function voiceStrengths(voice: VoiceMeasures): string[] {
  const strengths: string[] = []
  if (voice.inTunePercent >= 75) strengths.push(`${voice.inTunePercent}% of your notes landed in tune.`)
  if (voice.scoopPercent <= 15) strengths.push('You start notes cleanly, right on the pitch.')
  if (voice.saggingEndsPercent <= 10 && voice.singingSeconds > 10) strengths.push('You hold pitch right to the end of long notes.')
  if (voice.waverCents > 0 && voice.waverCents <= 12) strengths.push('Your held notes are steady.')
  if (voice.dynamicRangeDb >= 10) strengths.push('You shape the song with real changes in volume.')
  return strengths
}

// ── Playing ────────────────────────────────────────────────────────────────

const playingRules: Rule<RhythmMeasures, [Instrument]>[] = [
  (rhythm, instrument) => {
    if (rhythm.hesitations.length < 3) return null
    const guitar = instrument === 'guitar'
    return {
      id: 'hesitations',
      severity: 3,
      title: guitar ? 'The beat stalls at chord changes' : 'The beat stalls when your hands move',
      evidence: `The pulse paused ${rhythm.hesitations.length} times — listen at ${at(rhythm.hesitations)}. Between those moments your timing was fine.`,
      moments: rhythm.hesitations,
      cause: guitar
        ? 'The fretting hand is arriving late, and the strumming hand is politely waiting for it. The song stops every time the chord does not land in time.'
        : 'Your eyes and hands are finishing the current bar before thinking about the next one, so each change of position costs a moment.',
      fixes: guitar
        ? [
            'Never stop the strumming hand. Let it keep swinging through the change, even over open or half-fretted strings.',
            'Start the change early: lift off during the last up-strum of the bar. Open strings on that last "and" sound fine.',
            'Land the finger that plays the lowest note first; the others can arrive a moment later.',
            'Look at where the fingers are going, not where they are.',
          ]
        : [
            'Read one beat ahead of what you are playing.',
            'Move the hand during the note before the change, not after it.',
            'Practise only the joins: the last beat of one bar into the first beat of the next.',
          ],
      analogy: guitar
        ? 'Your strumming hand is a windscreen wiper: it keeps the same sweep whatever else is going on.'
        : 'It is like reading aloud: your eyes are already on the next words while your mouth says these ones.',
      drill: guitar
        ? {
            title: 'One-minute changes',
            minutes: 4,
            steps: [
              'Find the two chords either side of a stall.',
              'Set a 60-second timer and switch between them, one strum each, counting changes. Write the number down.',
              'Do it twice more, trying to beat your count.',
              'Then play the change in time with the metronome (Learn ▸ Tools) at 60 bpm, strumming hand never stopping.',
            ],
            goal: '30 or more changes in a minute, and no gap at 60 bpm.',
          }
        : {
            title: 'Just the joins',
            minutes: 4,
            steps: [
              'Find a bar line where you stalled.',
              'Play only the last beat before it and the first beat after it, slowly, 10 times, moving the hand early.',
              'Add one beat on each side and repeat, then play the whole line with the metronome (Learn ▸ Tools) at a slow tempo.',
            ],
            goal: 'The line plays through at a slow, steady tempo with no pause at the bar line.',
          },
    }
  },

  (rhythm) => {
    if (rhythm.tempoChangePercent < 6) return null
    return {
      id: 'rushing',
      severity: 2,
      title: 'You speed up as you go',
      evidence: `You finished about ${Math.round(rhythm.tempoChangePercent)}% faster than you started.`,
      moments: [],
      cause:
        'Rushing is excitement and momentum: the easy parts run away, and louder sections pull the tempo up with them. Almost everyone does it until they practise against a steady click.',
      fixes: [
        'Play with a metronome at the tempo you started at, and notice where you pull ahead of it.',
        'Count the off-beats out loud ("one-and-two-and"). Rushing lives in the gaps between beats.',
        'Breathe out and drop your shoulders before the chorus — tension speeds people up.',
      ],
      analogy: 'It is like walking downhill: unless you deliberately take small, even steps, you break into a run.',
      drill: {
        title: 'Click on two and four',
        minutes: 3,
        steps: [
          'Set the metronome (Learn ▸ Tools) to half your song tempo and hear each click as beats 2 and 4.',
          'Play the song for a minute. You have to supply beats 1 and 3 yourself, which is what stops rushing.',
          'If you drift off the click, stop, listen for two bars, and come back in.',
        ],
        goal: 'A full minute where the clicks still land on 2 and 4 at the end.',
      },
    }
  },

  (rhythm) => {
    if (rhythm.tempoChangePercent > -6) return null
    return {
      id: 'dragging',
      severity: 2,
      title: 'You slow down as you go',
      evidence: `You finished about ${Math.round(-rhythm.tempoChangePercent)}% slower than you started.`,
      moments: [],
      cause:
        'Slowing down usually means a hard passage is setting the pace: you ease off to get through it and never come back up.',
      fixes: [
        'Find the hardest bar. That bar, not the easy intro, should decide how fast you start.',
        'Practise the hard bar on its own until it works at the tempo of the rest.',
        'Tap your foot. A body that keeps moving does not let the tempo sag.',
      ],
      analogy: 'A convoy travels at the speed of its slowest truck. Speed that truck up, or set off at its pace.',
      drill: {
        title: 'Raise the slowest bar',
        minutes: 4,
        steps: [
          'Loop the hardest bar with the metronome (Learn ▸ Tools) at a tempo where it is easy.',
          'Four clean repeats, then raise the tempo by 5 bpm. Repeat until you reach the song tempo.',
          'Play the bars either side of it at that tempo to join it back in.',
        ],
        goal: 'The hard bar plays cleanly four times in a row at the tempo of the rest of the song.',
      },
    }
  },

  (rhythm, instrument) => {
    if (rhythm.unevennessPercent < 9) return null
    const guitar = instrument === 'guitar'
    return {
      id: 'uneven-rhythm',
      severity: 2,
      title: guitar ? 'Your strumming is uneven' : 'Your notes are unevenly spaced',
      evidence: `Your attacks landed about ±${rhythm.unevennessPercent}% of a beat away from an even pulse. Steady players stay under about 4%.`,
      moments: [],
      cause: guitar
        ? 'An uneven strum comes from an arm that stops and starts. If the hand only moves when it means to hit the strings, every strum is a fresh guess at the timing.'
        : 'Uneven notes come from fingers of unequal strength and a wrist that tenses on the harder ones, so some notes arrive early and others late.',
      fixes: guitar
        ? [
            'Keep the hand swinging down-up like a pendulum the whole time. For a rest, miss the strings — do not stop the arm.',
            'Move from a loose wrist and forearm, not the whole arm from the shoulder.',
            'Hold the pick lightly; a clenched grip makes each stroke catch differently.',
          ]
        : [
            'Play the passage slowly with a metronome, one note per click, then two.',
            'Practise it in "long-short" and then "short-long" rhythms. Evenness comes back afterwards.',
            'Keep the wrist level and loose. Shake the hand out between attempts.',
          ],
      analogy: guitar
        ? 'Shake your hand as if flicking water off it. That loose, constant motion is the strum; the strings just happen to be in the way.'
        : 'Think of walking: you do not plan each step, you fall into an even stride and let it carry you.',
      drill: guitar
        ? {
            title: 'Muted pendulum',
            minutes: 3,
            steps: [
              'Rest your fretting hand lightly across all strings so they make a "chk" sound.',
              'With the metronome (Learn ▸ Tools) at 70 bpm, strum down on the click and up between clicks. One minute.',
              'Accent the down-strums on beats 2 and 4 without changing the swing.',
              'Now hold a chord and keep exactly the same motion.',
            ],
            goal: 'A minute of strumming where every "chk" lines up with the click and none surprises you.',
          }
        : {
            title: 'Rhythm variations',
            minutes: 3,
            steps: [
              'Take the passage slowly. Play it with a long-short (dotted) rhythm, twice.',
              'Play it short-long, twice.',
              'Play it evenly with the metronome (Learn ▸ Tools), one note per click.',
            ],
            goal: 'Every note lands on its click at a slow tempo, with a relaxed hand.',
          },
    }
  },

  (rhythm, instrument) => {
    if (rhythm.loudnessSpreadDb < 5) return null
    const guitar = instrument === 'guitar'
    return {
      id: 'uneven-volume',
      severity: 1,
      title: guitar ? 'Some strums are much louder than others' : 'Some notes jump out louder than others',
      evidence: `Attack loudness varied by about ±${rhythm.loudnessSpreadDb} dB. Deliberate accents are good; this much variation usually is not deliberate.`,
      moments: [],
      cause: guitar
        ? 'The pick is digging into the strings by a different amount on each stroke, or catching more strings on some strums than others.'
        : 'Stronger fingers and the thumb are landing with more weight than the weaker fourth and fifth fingers.',
      fixes: guitar
        ? [
            'Show only a small tip of the pick, and let it give a little as it crosses the strings.',
            'Strum across the same set of strings each time, with the same arc.',
            'Choose your accents (usually beats 2 and 4) and keep everything else deliberately lighter.',
          ]
        : [
            'Play a five-finger pattern listening only to volume, matching every note to the quietest one.',
            'Let the arm, not the finger, supply the weight; keep fingers close to the keys.',
          ],
      analogy: guitar
        ? 'Brush the strings the way you would dust a table: an even sweep across the surface, not a series of jabs.'
        : 'Imagine each finger pouring the same small cup of water onto its key.',
      drill: {
        title: 'Loud to soft on purpose',
        minutes: 2,
        steps: guitar
          ? [
              'On one chord, strum steady down-ups for eight bars: very soft for two, medium for two, loud for two, back to soft for two.',
              'Then eight bars at medium where every strum matches the last, except a clear accent on 2 and 4.',
            ]
          : [
              'Play a slow five-finger pattern up and down: very soft, medium, loud, then back to soft.',
              'Then at medium volume, make all five notes sound identical. Record ten seconds and listen.',
            ],
        goal: 'You can choose the volume of each stroke instead of discovering it.',
      },
    }
  },
]

function rhythmStrengths(rhythm: RhythmMeasures, instrument: Instrument): string[] {
  const strengths: string[] = []
  if (rhythm.unevennessPercent <= 4) strengths.push(`Your timing is even (within ±${rhythm.unevennessPercent}% of a beat).`)
  if (Math.abs(rhythm.tempoChangePercent) <= 3) strengths.push('You held the tempo from start to finish.')
  if (rhythm.hesitations.length === 0) {
    strengths.push(instrument === 'guitar' ? 'No stalls at chord changes.' : 'No stalls between hand positions.')
  }
  return strengths
}

function tuningFinding(tuning: TuningMeasures, instrument: Instrument): Finding | null {
  // Notes that disagree with each other give no single reliable offset.
  if (Math.abs(tuning.offsetCents) < 10 || tuning.agreement < 0.4) return null
  const direction = tuning.offsetCents < 0 ? 'flat' : 'sharp'
  const amount = Math.abs(tuning.offsetCents)

  if (instrument === 'piano') {
    return {
      id: 'instrument-tuning',
      severity: 1,
      title: `This piano sits ${amount} cents ${direction}`,
      evidence: `The whole instrument measured about ${amount} cents ${direction} of standard pitch (A = 440 Hz).`,
      moments: [],
      cause: 'Acoustic pianos drift with seasons and age. It only matters when you play with other instruments or recordings.',
      fixes: ['Nothing to change in your playing. If you sing or play along with recordings on this piano, expect to feel slightly "off" and know it is not you.'],
      analogy: 'A clock that runs two minutes slow still keeps perfect time with itself.',
      drill: { title: 'No drill needed', minutes: 1, steps: ['Carry on — this is information, not a fault in your playing.'], goal: 'You know why play-alongs may sound slightly out.' },
    }
  }

  return {
    id: 'instrument-tuning',
    severity: 3,
    title: `Your guitar is ${amount} cents ${direction}`,
    evidence: `The guitar as a whole measured about ${amount} cents ${direction} of standard pitch. Anything over 10 cents makes every chord, and your singing over it, sound slightly sour.`,
    moments: [],
    cause:
      'Strings stretch and slip, especially new ones, and temperature changes move them. An out-of-tune guitar also trains your ear and voice to the wrong pitch.',
    fixes: [
      'Tune before every session and again after ten minutes of playing.',
      'Always tune up to the note: if you go past it, drop below and come back up, so the string does not slip later.',
      'After tuning all six strings, check the first ones again; tightening one string loosens the others slightly.',
    ],
    analogy: 'Tuning is washing your hands before cooking: thirty seconds that everything afterwards depends on.',
    drill: {
      title: 'Tune up properly',
      minutes: 2,
      steps: [
        'Open Learn ▸ Tools ▸ Tuner.',
        'Tune each string from the lowest to the highest, approaching every note from below.',
        'Go round a second time, then strum a G and an E minor chord and listen.',
      ],
      goal: 'Every string reads within 5 cents, and the chords ring without a wobble.',
    },
  }
}

/** Findings about the voice rather than the instrument. */
export const VOICE_FINDINGS = new Set(['high-notes-flat', 'flat-overall', 'sharp-overall', 'sagging-ends', 'scooping', 'wavering', 'inconsistent-pitch', 'breathy-tone', 'flat-dynamics'])

/** With an instrument in the same recording, voice measurements are approximate: say so and rank them lower. */
function softenVoiceFinding(finding: Finding): Finding {
  if (!VOICE_FINDINGS.has(finding.id)) return finding
  return {
    ...finding,
    severity: Math.max(1, finding.severity - 1) as Finding['severity'],
    evidence: `${finding.evidence} (Measured with your instrument in the same recording, so treat the numbers as approximate — record yourself singing alone to confirm.)`,
  }
}
