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
| `src/live/` | Follow a live performance and switch effects | `audio`, `song`, `assistant`, `reference` |
| `src/reference/` | Analyse a studio recording of a song | `song`, `shared` |
| `src/assistant/` | Natural-language song drafting and editing (LLM) | `song` |
| `src/studio/` | Edit and export recorded takes | `audio`, `song`, `assistant` |
| `src/learn/` | Guitar and piano skill trees, practice, sessions | `shared` |
| `src/sing/` | Singing exercises with live pitch feedback | `shared` |
| `src/library/` | Every saved file, backup and restore | `shared` |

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

## Recipes

**Add an effect** — create `src/audio/effects/<name>.ts` exporting an `EffectDefinition`
(copy `tremolo.ts`, the smallest one), then add it to the list in `src/audio/effects/index.ts`.
Its sliders, its place in the signal chain and the assistant's knowledge of it all come from
that definition.

**Add an app section** — create a folder with a default-exported page component and add an
entry to `src/app/sections.ts`.

**Add a guitar or piano skill** — add an entry to `src/learn/curriculum/<instrument>.ts`.

**Add a singing exercise** — add a file under `src/sing/exercises/` and list it in that
folder's `index.ts`.

**Use a different LLM** — implement `LlmProvider` from `src/assistant/provider.ts` and
register it in `src/assistant/providers.ts`.
