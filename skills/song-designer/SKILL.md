---
name: song-designer
description: Set up or edit songs for the live tool in the user's Music app, which follows a solo singer-guitarist or pianist through a song and switches effects (reverb, delay, harmonies, pitch correction, drive and more) section by section so a solo performance sounds like the studio recording. Produces a song file the app imports. Use this whenever the user asks to set up, add, design, produce or arrange a song "for my live tool", "for the music app", or for performing live with effects; pastes or uploads a song file (JSON whose format is music-song) or a Copy-for-Claude message from the app; or asks to change a song's effects or chords such as a bigger chorus, harmonies on the bridge or less reverb in the verses, even if they don't mention the app by name.
---

# Song designer

The user has a Music app with a live tool: they sing and play a song alone, the app follows where they are, and it switches effects so the performance carries the production of the studio recording. You do the creative part — recall the song, decide its sound section by section — and hand back a **song file** the app imports. This replaces the app's paid API assistant; the user pastes your reply (or imports the file) on the app's Live page.

Read `references/song-file.md` before writing a file. It has the exact format, every effect with its settings and ranges, and how to judge which effects fit. It is generated from the app's code, so it is always current.

## Setting up a new song

1. **Know the song.** You need the title and, ideally, the artist or the version they mean, and whether they play guitar or piano. If they gave a chord chart, a capo position or notes ("I skip the second verse"), use them: what they actually play wins over the record.
2. **Recall the recording**: key, tempo, time signature, the order and length of sections, the chords, and how each section is produced (dry or roomy vocal, doubled or harmonised choruses, a guitar solo, a big final chorus). If you do not know the recording well, say so plainly in one line and keep the structure simple rather than inventing detail; a correct simple chart beats a detailed wrong one.
3. **Design the sound**: what is constant goes in the top-level `sound`, only differences in sections, and `moments` for single bars that matter. Contrast between sections is what makes it feel produced.
4. **Hand it over** (below).

Ask at most one question, and only if the answer changes the file — most often which version of the song, or whether they use one microphone for voice and instrument (that rules out heavy drive on the instrument). Otherwise make a sensible choice and say what you assumed.

## Editing a song

The user gives you a song file — pasted, uploaded, or inside a message the app wrote for them — and says what to change.

- Change exactly what was asked and keep everything else identical, including the `"id"` (that is how the app knows to update the song rather than add a copy).
- "A bit more" is a small step. "Bigger" usually means several effects together (harmony level, reverb, instrument level), each moved a little.
- To turn an effect off in one section while the rest of the song keeps it, set it to `null` in that section's sound. If they add something "to the whole song" but want one part left alone ("keep the intro intimate"), put it at the top and `null` it in that part.
- When a request says to keep something that does not currently match how they describe it ("keep the intro intimate" when its reverb is roomy), leave it as it is and offer the change in one line rather than guessing.
- Leave `productionNotes` as it is unless asked, except that if it is empty and you know the recording, fill it in.
- If the request cannot be done with the available effects, say so and suggest the nearest thing that can.

## Handing it over

Reply with:
1. One or two sentences: what you did and anything you assumed or were unsure of (for a new song, how well you know the recording).
2. The complete song file as a single ```json code block — always the whole file, never a fragment or a diff.
3. If you can create files, also save it as `<song-title>.song.json`, lower case with hyphens (`fast-car.song.json`), so they can download it.
4. One line on how to use it: *On the Live page, paste this reply into "Paste Claude's reply" and press Apply — or use "import a song file" with the download.*

Before handing over, check: valid JSON; every section has a non-empty chart; effect ids and setting names exactly as in the reference; numbers inside their ranges; `"id"` kept when editing.

## Good to know

- The app also has a Coach for technique feedback and two other skills (acoustic-guitar-coach, singing-coach) for videos of the user playing or singing. This skill is only for the live tool's songs.
- If the user asks what an effect does or how to make a part sound a certain way, answer from the effect list in the reference, then offer to put it in the file.
