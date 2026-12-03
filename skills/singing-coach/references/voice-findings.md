# What the voice measurements mean, and what to do about each

`checkup.py` flags problems with the voice by id. This file has, for each id: what it means, why it happens, what to look for in the frames, how to fix it, a picture that makes the fix click, and a short drill. Use the wording as raw material, not a script: adapt it to the singer's level, their song and what the frames actually show.

## Contents

Pitch: `high-notes-flat` · `flat-overall` · `sharp-overall` · `inconsistent-pitch`
How notes start and end: `scooping` · `sagging-ends`
Steadiness and tone: `wavering` · `uneven-vibrato` · `breathy-tone`
Breath and expression: `short-phrases` · `flat-dynamics`
Then: reading the raw numbers · what cannot be measured · when nothing is flagged

Severity: 3 = fix first, 2 = worth fixing, 1 = polish.

## Three things to know before reading any number

1. **There is no score to compare against.** Each sung note is judged against the nearest semitone and against the singer's own other notes. A note 60 cents flat reads as 40 cents sharp of the note below. So the numbers show *tendencies* (flat up high, sagging at the ends) reliably, and individual notes less so.
2. **An accompaniment in the same recording blurs everything.** With `--focus both` (a guitar or piano under the voice) the pitch tracker sometimes follows the instrument. Flags are ranked one step lower and marked approximate. Say so, and suggest an unaccompanied take, or one with the backing in headphones, to confirm.
3. **A flat instrument makes a flat singer.** If they accompany themselves on a guitar that is out of tune, a voice that matches it is doing the right thing. Check the instrument before blaming the ear.

---

## Pitch

### high-notes-flat — the top notes land flat

**Means:** the highest third of notes averaged 18 or more cents flat while the lower notes were close. The listed moments are the flattest notes. When the flatness has a clear starting point the script says so ("starts at G4: 13 of 28 notes") and prints where each pitch landed. That starting note is the most useful single fact in the check-up: it marks where the singer's easy range ends for now, and how far a lower key would need to go.

**Why:** when a note feels high the body reaches for it: the chin lifts, the throat tightens and the breath stays the same. A tight throat cannot stretch the vocal folds enough, so the note stops just short. It also happens when chest voice is being dragged up past where it wants to go instead of letting the voice thin out and mix.

**In the frames** (taken at the flattest notes): chin lifted or jutting forward · neck tendons standing out · shoulders up · eyebrows raised as if the pitch could be lifted with the face · mouth barely more open than on the low notes · or, singing with an instrument, head bowed over it.

**Fix:**
1. Keep the chin level; if anything, let it drop a centimetre as the pitch rises. Watch in a mirror on the high phrase.
2. Give the high note more breath *energy* from low in the body (lower ribs staying wide), not more squeeze in the throat and not more air blasted through.
3. Open the vowel a little on top: "ee" towards "ih", "oo" towards "uh", "ay" towards "eh". Narrow vowels pinch up high. Let the jaw drop.
4. Let the sound get lighter as it goes up rather than louder. Pushing chest voice higher is what makes it stick flat.
5. Hear the note slightly higher than feels natural before singing it.
6. If it is simply above the comfortable range for now, lower the key. Range grows slowly; a song in the wrong key teaches strain.

**Picture:** do not climb up to the note and grab for the ledge. Imagine you are already above it and set your voice down on top of it, like placing a glass on a shelf.


**Watch:**
- [Sing High Without Strain](https://www.youtube.com/watch?v=KRTNG2pwBtU) — Madeleine Harvey. Exercises for reaching high notes lightly, without squeezing, so they land in tune
- [Effortless HIGH Singing (3 essential TIPS)](https://www.youtube.com/watch?v=6tsRZ6yce5E) — Chris Liepe. Three cues for easier high singing: less push, lighter as you go up

**Drill — Slide over the top (3 min):**
1. On a lip trill (or "ng" as in "sing"), slide from a comfortable middle note to one note above the high note and back. 6 times, easy and quiet.
2. Sing the high phrase on "nay" (bright and a little bratty), chin level. 4 times.
3. Sing it with the words, keeping the feeling of the "nay". 4 times.

*Got it when:* the top note sounds as easy as the note before it, and a re-check shows the high notes within about 10 cents.

### flat-overall — a little under the note throughout

**Means:** the whole voice sat 15 or more cents below pitch, low and high alike.

**Why:** usually low energy rather than a bad ear — not quite enough breath behind the sound, a dull, dropped facial posture, or listening to yourself instead of the accompaniment. Tiredness and singing too quietly do it too.

**In the frames:** slack face, corners of the mouth down, cheeks dropped · mouth opening small · slumped posture · eyes down.

**Fix:** lift the cheeks as if about to smile and keep the inside of the mouth tall (a brighter tone sits higher) · sing a notch louder and more committed than feels necessary · turn the accompaniment up, or play the chord first, and tune to it rather than to memory · stand up.

**Picture:** aim for the top half of each note, like aiming a dart at the upper half of the bullseye.


**Watch:**
- [Fix FLAT Singing FAST | Exercises to improve Pitch  🎤](https://www.youtube.com/watch?v=faKl9IqRPOo) — Dr Dan's Voice Essentials. Pitch exercises aimed squarely at singing under the note
- ["How To Not Sing Flat" - Quick Singing Tips Ep. 9](https://www.youtube.com/watch?v=FeAw0sb3ZzE) — New York Vocal Coaching. Short lesson on the common causes of flat singing and how to lift the pitch

**Drill — Find the centre against a drone (3 min):**
1. Play and hold one comfortable note (an instrument, a drone app, or the Music app's Sing ▸ Pitch matching).
2. Hum it. Slide a little below, a little above, then settle where voice and note stop "wobbling" against each other.
3. Four different notes, then the first line of the song, landing each first note the same way.

*Got it when:* you can feel the difference between under, over and dead-centre, and land centre first try.

### sharp-overall — a little above the note

**Means:** 15 or more cents above pitch throughout.

**Why:** pushing — too much air pressure, a tight jaw or tongue, over-brightening the sound. It shows up when singing loudly, nervously, or over a loud accompaniment.

**In the frames:** jaw clamped or jutting · neck and shoulders braced · leaning into the microphone · a wide, spread "smile" mouth on every vowel.

**Fix:** sing the phrase at half the volume (if the pitch settles, it was pushing) · let the jaw hang loose and keep the tongue tip resting behind the bottom teeth · breathe out a little before starting the phrase so it does not launch on a full, pressurised breath · turn the backing down.

**Picture:** sit down into the note, as if lowering yourself into a chair, instead of jumping at it.


**Watch:**
- [Stop Singing Sharp! | Tutorials Ep.33 | Stay On Key](https://www.youtube.com/watch?v=ooHY9PniFkQ) — Tara Simon Studios. Explains why singers go sharp (over-pushing, tension) and how to settle onto the pitch
- [Ep. 82 "How To Not Strain Your Voice (Or Your Soul)"](https://www.youtube.com/watch?v=vFATG3E7yAo) — New York Vocal Coaching. How to stop pushing and straining, the usual cause of drifting sharp

**Drill — Soft descending slides (3 min):** on a quiet "oo", slide slowly from a middle note down five notes, 6 times, relaxed as a sigh. Then the phrase quietly on "oo", quietly with words, then at normal volume with the same ease.

*Got it when:* the phrase stays on pitch at full volume and feels no harder than the quiet version.

### inconsistent-pitch — tuning varies from note to note

**Means:** under 60% of notes landed within 20 cents, and they scattered by ±28 cents or more in both directions, with no single tendency.

**Why:** the link between hearing a note and producing it is still being built. That is normal, and it is the most trainable thing in singing. It is worse on unfamiliar melodies, on leaps, and when attention is split (new chords under the voice, reading lyrics).

**Fix:** slow down — sing the melody at half speed so each note settles before leaving it · play the melody on an instrument and sing along, then call and response: play a phrase, sing it back · use a pitch display a few minutes a day (seeing the line trains the ear faster) · learn the tune properly before performing it: hum along with the recording until the melody is automatic.

**Picture:** learning to throw at a target. You do not get accurate by throwing harder, but by throwing slowly, seeing where each one landed, and adjusting.


**Watch:**
- [Sing Every Note Perfectly | Pitch Accuracy Drill 🎤](https://www.youtube.com/watch?v=tBPPOCPByTE) — Dr Dan's Voice Essentials. Follow-along pitch accuracy drill for hitting every note in tune
- [How to Sing on Pitch - Ear Training for Singers](https://www.youtube.com/watch?v=Of_axvJQ22s) — Madeleine Harvey. Ear training for singers: hearing and matching pitches reliably

**Drill — Half-speed melody with a reference (4 min):**
1. Pick the four-bar phrase you find hardest.
2. Play its notes one at a time; sing each on "noo" and hold until it matches.
3. Sing the phrase at half speed on "noo", then half speed with words, then full speed.

*Got it when:* three clean run-throughs in a row at full speed.

---

## How notes start and end

### scooping — sliding up into notes

**Means:** 35% or more of the longer notes started 40 or more cents below pitch and slid up.

**Why:** the voice starts before the ear has chosen the note. A slide here and there is style, and some genres use it constantly on purpose; on most notes by default it makes the tuning sound vague and the rhythm late. It is also what a voice does when it starts without enough breath energy and then catches up.

**In the frames** (at scooped notes): chin starting low and rising with the pitch · eyebrows going up as the note arrives · the mouth still opening after the sound has started.

**Fix:**
1. Hear the first note of each phrase in your head before making a sound.
2. Shape the mouth for the vowel *before* the note starts.
3. Start notes with a clean, light onset — think of a silent "h" and the note arriving together.
4. Keep scoops as a choice: pick the two or three notes where a slide adds feeling, and hit the rest dead on.

**Picture:** press the note like a piano key — fully there the instant you touch it. Right now it is being played like a trombone slide.


**Watch:**
- [Singers, stop SCOOPING! 2 Exercises for precise onsets an first notes](https://www.youtube.com/watch?v=S0C5mmOU5Cw) — The Weekly Warmup - Vocal Exercises for Singers. Two exercises for clean onsets that start right on the note
- [Vocal Warmups & Exercises for Accurate Vocals | No Scooping | Accurate Vocals, Onsets & Transitions](https://www.youtube.com/watch?v=BQqdnz9J7so) — Vocal Warmups with Kathleen. Follow-along warm-up for accurate onsets and transitions with no scooping

**Drill — Short, clean starts (3 min):**
1. Take the first note of a phrase. Sing it five times as a short "ha", on the pitch immediately, no slide.
2. Sing it short, then immediately again held for 4 counts, starting exactly the same way.
3. Sing the whole phrase with every note started that cleanly. Three phrases.

*Got it when:* a re-check shows under about 15% of notes scooped, or the remaining ones are the ones you chose.

### sagging-ends — long notes sink flat before they end

**Means:** 30% or more of held notes dropped 25 or more cents in their last moments.

**Why:** breath support running out. As the air gets low the ribs collapse, the pressure under the note falls and the pitch falls with it. It also happens when the singer relaxes because the note is "nearly over", or takes the breath too late and too shallow to last the phrase.

**In the frames** (near the end of held notes, and compared with the breath frames): chest visibly dropping through the note · shoulders that rose on the breath and are now falling · slumped lower back · head nodding down as the note ends · sitting hunched over an instrument.

**Fix:**
1. Stand or sit tall, so there is room for the ribs to stay open.
2. Keep the ribs wide for the whole note. Put the hands on the lower ribs and do not let them fall until after the sound stops.
3. Grow slightly louder through the last part of a held note instead of fading. It is impossible to sag while you crescendo. Practise this on notes in the middle of the range. On top notes, where the advice is to stay light, think of keeping the energy level to the very end rather than of getting louder.
4. Plan the breaths: mark where to breathe so long notes start on a full tank, not the end of one.
5. End notes on purpose, with a small clean stop, rather than letting them trail off.

**Picture:** carry the note like a full tray across a room: your arms stay engaged until the tray is on the table. Most spills happen in the last step.


**Watch:**
- [🎤Breathing for Singing💨: How to Breathe and How to Sustain Long Notes](https://www.youtube.com/watch?v=kJUSz0U2MDU) — Kurt Wolf. Breathing and support so long notes stay up to the very end
- [Sustain Vocal Exercise](https://www.youtube.com/watch?v=339vTFR2lD0) — Jacobs Vocal Academy. Short follow-along sustain exercise for holding notes steady

**Drill — Hiss, then hold (4 min):**
1. Breathe in low for 4 counts. Hiss out on "sss" for 16 counts, perfectly even, ribs wide. 3 times.
2. Hold a comfortable "ah" for 8 counts, growing slightly louder on counts 7 and 8, and stop cleanly. 5 times.
3. Sing just the last note of each phrase in the song the same way.

*Got it when:* held notes end within about 10 cents of where they started.

---

## Steadiness and tone

### wavering — held notes wobble

**Means:** on held notes the pitch moved around by ±22 cents or more, without the regular pattern of a vibrato (a steady note is about ±12).

**Why:** an unsteady stream of air. The breath is coming out in small pushes instead of one even flow, often because the belly or throat is gripping, or from nerves.

**In the frames:** jaw or head trembling · shoulders or chest visibly pulsing · a rigid, braced stance.

**Fix:** practise the airflow alone first (a long, even hiss with no surges) · sing through a narrow straw or on a lip trill — the back-pressure evens out the air — then copy that feeling on a vowel · sing at a medium volume (very soft and very loud are both harder to keep steady).

**Picture:** pour the sound like water from a jug in one thin, steady stream, not in gulps.


**Watch:**
- [Stabilize Your Shaky Voice](https://www.youtube.com/watch?v=gA-RPXhP4GA) — EricArceneaux. Quick lesson on steadying a shaky held note with consistent airflow
- [Best Singing Warmup - No Talking, Just Exercises (with the Singing / Straw)](https://www.youtube.com/watch?v=1fzQb0Ccm-U) — Singing Straw with Whitney Nichole. No-talking straw warm-up to follow along with for a steady, even tone

**Drill — Straw, then vowel (3 min):**
1. Hold one comfortable note through a straw (or on a lip trill) for 8 counts. 4 times.
2. Same note: 4 counts through the straw, then take it away and continue on "oo" for 4 counts without anything changing.
3. Move up one note and repeat, for five notes.

*Got it when:* held notes stay within ±12 cents.

### uneven-vibrato — a vibrato that is too slow, too wide or too fast

**Means:** the longest held note had a regular oscillation, but slower than about 4.5 per second or wider than about ±90 cents (a wobble), or faster than about 7.5 per second (a flutter or bleat). A settled vibrato is 5 to 7 per second and ±20 to 60 cents.

**Why:** vibrato appears by itself when a note is well supported and the throat is free; it cannot be manufactured. A slow, wide wobble usually means too much weight and pressure — pushing a heavy sound — or a tired voice. A fast flutter usually means tension: a tight jaw, tongue or throat, or nerves. A vibrato made by pulsing the jaw or the belly is neither.

**In the frames:** jaw or tongue shaking in time with the note · head nodding · belly pumping.

**Fix:** do not shake the note on purpose and do not hold it rigid · for a wobble: sing lighter and quieter on the same note, more "heady", and it usually narrows · for a flutter: release the jaw (let it hang, wiggle it gently side to side while holding the note) and take a slower, lower breath · start a held note straight and let the vibrato bloom in the second half.

**Picture:** vibrato is a flag in a steady breeze. Nobody shakes the flag; the steady wind does it.


**Watch:**
- [HOW TO CONTROL YOUR VIBRATO (width and speed)](https://www.youtube.com/watch?v=U0N4PRUQ5x8) — Freya Casey - Master Your Voice. How to control vibrato width and speed, for wobbly or fluttery vibrato
- [Ep. 64 "Vibrato 2 - Faster Freer Vibrato" - Voice Lessons To The World](https://www.youtube.com/watch?v=IhQ7g8Tnlhs) — New York Vocal Coaching. Freeing a tight vibrato so it becomes even and natural

**Drill — Straight, then let go (3 min):** hold a comfortable middle note for 6 counts: the first 3 perfectly straight, then relax everything you can and let the note do what it wants for the last 3. Six times, at a medium-quiet volume. Then try it on the last note of a phrase.

*Got it when:* the vibrato arrives on its own in the second half of the note and sits around 5 to 6 per second.

**No vibrato at all is not a fault.** Many styles sing straight. Mention its absence only if the singer asks about it.

### breathy-tone — an airy sound

**Means:** tone clarity measured under 0.82 (a clean, ringing tone is above 0.9). Room noise, a distant phone microphone and an accompaniment all lower this, so hold it loosely and say so.

**Why:** air escaping between the vocal folds without being turned into sound. It can be a style; as a default it costs volume, tuning and stamina, and the singer runs out of breath quickly.

**Fix:** use less air, not more — breathy singers usually push a lot of breath through a loose closure · find a clean start: say "uh-oh" and notice the tiny, gentle click before each vowel, then start sung notes with a hint of that · practise on a bright, slightly nasal "nay" or "nya" — it is hard to sing those breathily.

**Picture:** a breathy note is a tyre with a slow leak. Most of the air escapes without doing any work.


**Watch:**
- [How to STOP singing BREATHY: close the phonatory gap  🎤](https://www.youtube.com/watch?v=FFkhKFCSvg8) — Dr Dan's Voice Essentials. Exercises to close the gap between the vocal folds for a clearer tone
- [Strengthen a Breathy Head Voice](https://www.youtube.com/watch?v=rcAqCyEQUXQ) — Madeleine Harvey. Strengthening an airy, breathy head voice into a clear one

**Drill — Bright starts (2 min):** say "uh-oh" five times. On one comfortable note sing "nay-nay-nay-nay-nay", bright and a little bratty; move up five notes. Sing one phrase on "nay", then with words, keeping that focused sound.

*Got it when:* the phrase carries further at the same effort, and you get further on one breath.

**Caution:** a voice that has *become* breathy or hoarse and stays that way is a health matter, not a technique one. See "what cannot be measured" below.

---

## Breath and expression

### short-phrases — a breath every few seconds

**Means:** across six or more phrases, none lasted longer than 3.5 seconds.

**Why:** it may simply be the song (short lines, or a deliberately clipped style). Otherwise the singer is breathing more often than the music asks: shallow, high breaths that do not last, breathy tone leaking the air away, or snatching a breath out of habit at every comma.

**In the frames** (the breath frames compared with mid-phrase frames): shoulders and upper chest rising on the breath (a high, shallow breath) · mouth gasping · a stiff, raised chest.

**Fix:** breathe low — the belly and lower ribs widen, the shoulders stay still · breathe in through a relaxed, open mouth, silently (a noisy gasp is a tense one) · mark the breaths in the lyric at the ends of musical lines and sing through the commas in between · if the tone is breathy, fix that first: it is where the air is going.

**Picture:** fill up at the petrol station, not with a teaspoon every hundred metres.


**Watch:**
- [Ep. 62 "Running Out Of Breath" - Voice Lessons To The World](https://www.youtube.com/watch?v=Wd8tHaAruiw) — New York Vocal Coaching. Why singers run out of breath and how to pace air across a phrase
- [Get Better Breath Control](https://www.youtube.com/watch?v=_3HTdW3GjMM) — Madeleine Harvey. Breath control exercises for singing longer phrases

**Drill — One line, one breath (3 min):** speak a line of the lyric on one breath, slowly. Then sing it on one breath, quietly. Then join it to the next line with a single quick, low breath between. If you run out, sing more quietly rather than breathing sooner.

*Got it when:* you can sing two lines of the song with one breath between them.

### flat-dynamics — everything at one volume

**Means:** the loudest and quietest notes were under 5 dB apart (expressive singing usually spans 10 dB or more). Phone microphones compress volume, which shrinks this number; trust it more when it is very low (under 3).

**Why:** when attention is on getting the notes right, volume gets left on one setting. The result is accurate but flat, like reading a story in a monotone.

**In the frames:** the same face, mouth opening and posture in every frame, quiet line or climax.

**Fix:** decide where the song is quietest and where it peaks, and mark both on the lyric sheet · speak the lyric aloud as if telling it to one person, notice which words you naturally lean on, and sing those the same way · let the verses sit lower so the chorus has somewhere to go.

**Picture:** volume is the camera zoom of a song. Stay at one distance and even a good scene looks dull.


**Watch:**
- [Messa Di Voce - Vocal Lesson + Vocal Exercise](https://www.youtube.com/watch?v=RVc4biG6-14) — Jacobs Vocal Academy. Messa di voce: swelling and fading a note, the classic dynamics exercise
- [Vocal Development - Crescendo & Decrescendo](https://www.youtube.com/watch?v=dftvtoyMQtA) — NewVoice Studio. A short follow-along drill for growing and shrinking the volume on one note.

**Drill — Three ways through one verse (3 min):** sing the verse as quietly as you can while still singing · full and strong · shaped: start soft, lean on the important words, and grow into the last line.

*Got it when:* on a recording of the shaped version, the loud and soft notes are clearly different to your own ear.

---

## Reading the raw numbers

- `biasCents` near zero with a large `spreadCents` means "sometimes high, sometimes low", not "in tune". Read them together with `inTunePercent`. A small bias and spread with a low `inTunePercent` usually means two groups: most notes fine and one part of the range off. The "where each pitch landed" line shows which.
- `phraseStartsScoopedPercent` is the share of phrases whose first note slid up from below. High with a low `scoopPercent` means the singer starts each phrase under the pitch but is clean after that — a breath-and-onset habit worth one line.
- "Held notes do not wobble" and `sagging-ends` can both be true: one is about shaking, the other about sinking.
- `inTunePercent` above about 75 is good for an untrained singer on a real song; trained singers on slow material reach 85 to 95. Fast, wordy songs score lower for everyone because notes are too short to settle.
- `highNotesBiasCents` / `lowNotesBiasCents` compare the top and bottom third of the notes sung. A low-notes bias well below zero (flat and unsupported at the bottom) usually means the song sits too low: raise the key.
- `lowestNote`, `highestNote`, `rangeSemitones` are the range *used in this take*, not the singer's range.
- `longestNoteSeconds` and `longestPhraseSeconds` depend on the song. They show breath capacity only when the singer was trying to sustain.
- `vibrato` is measured on the single longest held note. `null` means no note was long enough to tell.
- `clarity` and `dynamicRangeDb` are the two numbers most affected by the room, the microphone and any accompaniment.
- `noteCount` under about 20 or `singingSeconds` under about 15 means a short take: treat everything as rough and ask for 30 to 90 seconds.

## What cannot be measured — do not claim it

The script hears pitch, timing of notes and loudness. It does **not** hear, and you must not pretend to have heard:

- tone quality: nasal, thin, rich, strained, "nice"
- register: chest, head, mix, falsetto, or where the voice flips
- diction and vowel quality
- voice cracks (a crack may show as a stray note, but that is not reliable)
- whether the right melody was sung, or the right words
- how it would sound to an audience

If the singer asks about one of these, say plainly that it is outside what was measured, use what the frames show (mouth shape, jaw, tension) where relevant, and give the general teaching on it from `exercises.md` and `form-checklist.md`.

**Voice health is not a technique problem.** Hoarseness or a breathy, weak voice lasting more than two weeks, pain when singing or swallowing, losing the voice regularly after singing, or a sudden loss of range: tell them to stop singing practice, rest the voice and see a doctor (an ear, nose and throat specialist or a voice clinic). Do not diagnose, and offer no exercise as a treatment for it. Technique advice can still be given, marked as for when the voice has cleared.

## When nothing is flagged

Say so plainly and name what the numbers show is good. Then stretch them: the same song a tone higher or lower to find where it sits best, a song with longer phrases or bigger leaps, a take without the backing track, or work on what the numbers cannot see — the words, the story, dynamics by choice. The frames may still show habits (a lifting chin, rising shoulders) worth fixing before they limit the next step.
