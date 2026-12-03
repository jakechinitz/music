# Working in this codebase

A browser app (Vite + React + TypeScript) for playing, learning and recording music.
Read `README.md` for what it does; this file is how to change it safely.

## Commands

```bash
npm run dev        # start the app at http://localhost:5173
npm test           # unit tests (vitest)
npm run typecheck  # TypeScript only
npm run build      # typecheck + production build into dist/
```

## Layout

Code is grouped by feature. A feature folder owns its screens, its data and its logic,
and only reaches outside itself into `shared/` (and the folders listed as its dependencies).

| Folder | What it is | Depends on |
| --- | --- | --- |
| `src/app/` | Shell: navigation, section registry, settings, theme | every section (lazily) |
| `src/home/` | Start screen made of each section's `HomeCard` | `app/sections` |
| `src/shared/` | Music theory, DSP, storage, audio helpers, recording analysis, assigned drills, UI kit | nothing |
| `src/audio/` | Effects and the rack that chains them | `shared` |
| `src/song/` | Song model, scenes, edits, chart text, shared song UI | `audio/effects`, `shared` |
| `src/follow/` | The score follower: where in the song is the player? | `shared` |
| `src/live/` | Follow a live performance and switch effects | `audio`, `song`, `follow`, `assistant`, `reference`, `catalog` |
| `src/reference/` | Analyse a studio recording of a song | `song`, `follow`, `shared` |
| `src/catalog/` | Look songs up by name in a public catalogue | `shared` |
| `src/assistant/` | Natural-language song drafting and editing (LLM) | `song` |
| `src/studio/` | Edit and export recorded takes | `audio`, `song`, `assistant` |
| `src/learn/` | Guitar and piano skill trees, measured tests, spaced review, practice, sessions | `shared` |
| `src/sing/` | Singing exercises with live pitch feedback | `shared` |
| `src/coach/` | Analyse a recording of the player, give technique feedback, set drills for practice | `learn`, `assistant`, `shared` |
| `src/library/` | Every saved file, backup and restore | `song`, `shared` |
| `src/testing/` | Synthesised performances used by tests | `shared` |

## Conventions

- **Logic is separate from screens.** Anything that can be a pure function or a plain class
  lives in a `.ts` file with a `.test.ts` beside it. Components (`.tsx`) stay thin.
- **One registry per extensible thing.** Sections, effects, exercises and skills are each a
  list in one file. Adding one means adding a file and one line to the list.
- **Persisted state goes through `shared/storage`.** `createStore(name, initial)` for JSON,
  `saveFile` for audio. Never call `localStorage` or IndexedDB directly — backups rely on this.
- **Comments explain why, not what.** A short doc comment on each exported thing; inline
  comments only where the reason is not obvious from the code.
- **Styles** use the tokens in `app/theme.css`. Shared pieces are in `shared/ui`; a feature's
  own styles sit in a `.css` file next to its components, with class names prefixed by the
  feature (`live-…`, `learn-…`).
- **Imports** use `@/` for anything outside the current folder.
- No semicolons, single quotes, 2-space indent, lines up to ~120 characters.
- **Effects never return a value from `useEffect` unless it is a cleanup function.** Write the
  body in braces; several browser methods (`scrollTo`, `play`) return promises.

## The Claude app skills

`skills/acoustic-guitar-coach/` and `skills/singing-coach/` are standalone skills for the Claude
app that coach from an uploaded video. `skills/song-designer/` sets up and edits songs for the live
tool; its `references/song-file.md` is generated from `src/assistant/handoffMessage.ts` (run
`UPDATE_SKILLS=1 npx vitest run src/assistant` after changing effects or the song file format).
The coaching skills share scripts and one reference file:

```
skills/
  shared/scripts/        measure.py, flags.py, media.py, checkup.py, frames.py   ← edit these
  shared/scripts/        review_file.py builds the review file the app imports      ← and this
  shared/references/     voice-findings.md                                         ← and this
  shared/references/     review-file.md   generated from src/coach/reviewFile.ts — do not edit
  <skill>/SKILL.md, references/, scripts/skill_profile.py, evals/
  <skill>/scripts/*.py and references/voice-findings.md   copies made by package.py — do not edit
  package.py             copies shared files into each skill and builds <skill>.skill
```

Run `python skills/package.py` after any change under `skills/`, and commit the result.

The scripts are a port of the app's Coach, so the two must be changed together:

| In the app | In the skills |
| --- | --- |
| `src/shared/analysis/*.ts` | `shared/scripts/measure.py` (which also measures stall length, chords around stalls, phrases and vibrato) |
| thresholds in `src/coach/findings.ts` | `shared/scripts/flags.py` |
| advice text in `src/coach/findings.ts` | `acoustic-guitar-coach/references/sound-findings.md`, `shared/references/voice-findings.md` |
| `src/coach/exportPack.ts` (the pack format, with what the app knows about the player) | `read_pack` in `shared/scripts/checkup.py` |
| `src/coach/reviewFile.ts` (the review file Claude's coaching comes back in) | `shared/references/review-file.md` (run `UPDATE_SKILLS=1 npx vitest run src/coach`), `shared/scripts/review_file.py` |
| `src/learn/curriculum/guitar.ts` | `acoustic-guitar-coach/references/learning-path.md` |
| `src/sing/exercises/`, `src/sing/resources.ts` | `singing-coach/references/exercises.md` |

Each skill's test cases are in its `evals/` folder (not included in the `.skill` file).

## Checking audio features for real

Chromium can play a WAV file as the microphone, which is how the live follower, the singing
exercises and the coach were checked end to end:

```js
chromium.launch({ args: [
  '--use-fake-ui-for-media-stream',
  '--use-fake-device-for-media-stream',
  '--use-file-for-fake-audio-capture=/abs/path/performance.wav%noloop',
] })
```

`src/testing/synth.ts` synthesises strummed performances for unit tests; the same idea, written
to a WAV, drives the browser.

## Recipes

**Add an effect** — create `src/audio/effects/<name>.ts` exporting an `EffectDefinition`
(copy `tremolo.ts`, the smallest one), then add it to the list in `src/audio/effects/index.ts`.
Its sliders, its place in the signal chain and the assistant's knowledge of it all come from
that definition. An effect that needs sample-by-sample code gets a plain DSP class plus a thin
`*.worklet.ts` wrapper in `src/audio/worklets/` (see `pitchCorrector.ts` and
`correction.worklet.ts`), listed in that folder's `index.ts`.

**Add an app section** — create a folder with a default-exported page component and add an
entry to `src/app/sections.ts`.

**Add a guitar or piano skill** — add an entry to `src/learn/curriculum/<instrument>.ts`, its videos
to `videos.ts` and reading links to `resources.ts` in the same folder. For guitar, then run
`UPDATE_SKILLS=1 npx vitest run src/learn` and `python skills/package.py` to update the Claude app skill.

**Give a skill a test** — add `checks: [...]` to the skill in its curriculum file, using one of the kinds in
`src/learn/checks/` (`tuning`, `steady`, `changes`, `progression`, `notes`). Passing every test marks the skill
mastered and starts its spaced reviews (`src/learn/review.ts`); the last test of a skill is the one the placement
check uses. Add `honesty` when the microphone cannot tell the whole story (which fingers, which hand).

**Add a kind of test** — create `src/learn/checks/<kind>.ts` exporting a `CheckKind` (copy `steady.ts`), add its
shape to the `SkillCheck` union in `types.ts` and list it in `index.ts`. A test is a pure function from a
recording to a `CheckOutcome`, so it gets a unit test with a synthesised performance.

**Add a lesson video** — videos live in `src/learn/curriculum/videos.ts` (lessons), `src/coach/videos.ts`
(Coach advice, keyed `guitar:`, `piano:` or `voice:` plus the finding id) and `src/sing/videos.ts`
(singing topics). Only add a video you have confirmed exists: YouTube's oEmbed endpoint
(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json`) returns its real
title and channel. The skills' references carry the same videos in their **Watch** lists.

**Add a singing exercise** — add a file under `src/sing/exercises/` and list it in that
folder's `index.ts`.

**Teach the coach a new problem** — add a rule to `voiceRules` or `playingRules` in
`src/coach/findings.ts`. A rule looks at the measurements and returns a `Finding` (evidence, cause,
fixes, analogy, drill) or null. New measurements go in `src/shared/analysis/`. The drill of whatever the
latest check-up flags goes into daily practice by itself (`src/coach/focus.ts` writes the assigned drills in
`src/shared/practice/assignments.ts`; Learn and Sing only read them).

**Use a different song catalogue** — `src/catalog/catalog.ts` is the only file that knows where
songs are looked up; keep `searchSongs` returning `CatalogSong[]`.

**Use a different LLM** — implement `LlmProvider` from `src/assistant/provider.ts` and
register it in `src/assistant/providers.ts`.
