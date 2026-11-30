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
| `src/shared/` | Music theory, DSP, storage, audio helpers, UI kit | nothing |
| `src/audio/` | Effects and the rack that chains them | `shared` |
| `src/song/` | Song model, scenes, edits, chart text, shared song UI | `audio/effects`, `shared` |
| `src/follow/` | The score follower: where in the song is the player? | `shared` |
| `src/live/` | Follow a live performance and switch effects | `audio`, `song`, `follow`, `assistant`, `reference`, `catalog` |
| `src/reference/` | Analyse a studio recording of a song | `song`, `follow`, `shared` |
| `src/catalog/` | Look songs up by name in a public catalogue | `shared` |
| `src/assistant/` | Natural-language song drafting and editing (LLM) | `song` |
| `src/studio/` | Edit and export recorded takes | `audio`, `song`, `assistant` |
| `src/learn/` | Guitar and piano skill trees, practice, sessions | `shared` |
| `src/sing/` | Singing exercises with live pitch feedback | `shared` |
| `src/coach/` | Analyse a recording of the player and give technique feedback | `assistant`, `shared` |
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

## The Claude app skill

`skills/acoustic-guitar-coach/` is a standalone skill for the Claude app that coaches from an
uploaded video. Its Python scripts are a port of `src/coach/analysis/` and `src/coach/findings.ts`,
so the two must be changed together:

| In the app | In the skill |
| --- | --- |
| `src/coach/analysis/*.ts` | `scripts/measure.py` |
| thresholds in `src/coach/findings.ts` | `scripts/flags.py` |
| advice text in `src/coach/findings.ts` | `references/sound-findings.md` |
| `src/coach/exportPack.ts` (the pack format) | `read_pack` in `scripts/checkup.py` |
| `src/learn/curriculum/guitar.ts` | `references/learning-path.md` |

After changing the skill, rebuild `skills/acoustic-guitar-coach.skill` with the skill-creator's
`package_skill.py`. Its test cases are in `skills/acoustic-guitar-coach/evals/`.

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

**Add a guitar or piano skill** — add an entry to `src/learn/curriculum/<instrument>.ts`.

**Add a singing exercise** — add a file under `src/sing/exercises/` and list it in that
folder's `index.ts`.

**Teach the coach a new problem** — add a rule to `voiceRules` or `playingRules` in
`src/coach/findings.ts`. A rule looks at the measurements and returns a `Finding` (evidence, cause,
fixes, analogy, drill) or null. New measurements go in `src/coach/analysis/`.

**Use a different song catalogue** — `src/catalog/catalog.ts` is the only file that knows where
songs are looked up; keep `searchSongs` returning `CatalogSong[]`.

**Use a different LLM** — implement `LlmProvider` from `src/assistant/provider.ts` and
register it in `src/assistant/providers.ts`.
