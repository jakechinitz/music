# Music

A music app that runs in the browser and installs like a normal app. It has five jobs:

| Section | What it does |
| --- | --- |
| **Live** | You play and sing a song; the app follows where you are and switches effects (22 of them, listed below), so a solo performance carries the production of the record. |
| **Studio** | Record a take (or import one), reshape its sound by hand or by describing what you want, and export a WAV. |
| **Coach** | Record or upload yourself for a minute, with or without video. Get the specific things to fix, why they happen, how to fix them, and a 2–4 minute drill for each. The first drill goes into your daily practice until a later check-up shows the problem is gone, and a problem that shows up in three check-ups is called out as a habit. Watch the video back, and let Claude look at your posture and hands. |
| **Learn** | Acoustic guitar and piano from zero: a skill tree (nothing is locked), every lesson on one searchable page with two or three YouTube lessons from widely recommended teachers, tests you play into the microphone to earn “mastered”, a placement check that finds your level in a few of those tests, reviews of old skills that come back at growing intervals so nothing fades, a five-minute daily practice, and auto-built 3-hour and 10-hour sessions. Tuner and metronome included. |
| **Sing** | Exercises with a live pitch display that measure accuracy, steadiness, range, sustain, agility and vibrato, and tell you what to work on next. |

Everything you make is saved on your device automatically and is on the Home screen when you open the app.
**Library** lists every saved file and backs the whole lot up to one zip.

## Run it

```bash
npm install
npm run dev      # then open http://localhost:5173
```

Use Chrome or Edge. Wear headphones for anything that plays sound while the microphone is on.

To install it as an app, open it in Chrome and use the install icon in the address bar. On a phone, use
"Add to Home Screen". The installed app works offline.

To put it online, push to `main`: the workflow in `.github/workflows/deploy.yml` builds and publishes it to
GitHub Pages (turn Pages on once under the repository's Settings → Pages → Source: GitHub Actions).

## The assistant (optional)

Add a Claude API key in **Settings** and the app can:

- set a song up from its name — structure, chords, key, tempo and a first pass of effects based on how the record is produced;
- change the sound from plain requests, typed or spoken: "more reverb in the last chorus", "harmonies on the bridge";
- give a personal read of a Coach check-up, looking at still frames of your video when there is one.

The key stays in your browser and is sent only to Anthropic. Without a key everything else still works: paste a
chord chart and you get a sensible first pass you can edit with sliders.

## Coaching in the Claude app, without an API key

Three skills for the Claude app are in `skills/`:

| File | What it coaches |
| --- | --- |
| `skills/acoustic-guitar-coach.skill` | Guitar playing: timing, stalls at chord changes (with a guess at which chords), tempo drift, tuning, and posture, fretting hand, strumming hand and pick grip from the video |
| `skills/song-designer.skill` | Setting up and editing songs for the live tool: say "set up Fast Car for my live tool" or upload a song file and ask for changes, and import the file it gives back |
| `skills/singing-coach.skill` | Singing: pitch tendencies, scooping, sagging phrase ends, wobble and vibrato, phrase length, range used, and posture, breathing, chin, jaw and tension from the video |

Install each one in the Claude app (Settings → Capabilities → Skills → upload, with code execution switched
on), then drop a video of yourself into any chat. The skill measures the same things as the Coach here, looks
at still frames, and gives the same style of feedback: what to fix, why, how, an analogy, and a short drill.
It ends with a one-line scorecard and a review file: paste the whole reply into the Coach page here (**Paste a review from the Claude
app**) and the check-up, its advice and its drill are saved in this app as if it had heard you itself.

It works the other way round too. Every check-up recorded here has a **Copy for Claude** button (or, with
video, **Download the pack for Claude**: a small zip of the measurements and frames). The message carries the
measurements and what the app already knows about you — your level, what changed since the last check-up,
problems that keep coming back, which drills you have actually practised — so a chat with no memory can still
coach you like a teacher who has seen you before. Paste Claude's reply back on the check-up and press **Apply**;
no skill needs to be installed for this route, and no API key.

The skills' sources are in `skills/<name>/`; `python skills/package.py` rebuilds the `.skill` files.

### Using a Claude chat instead of an API key

Anything the in-app assistant does can be done in a Claude chat at no extra cost. On the Live page (and in Studio
and the new-song form) press **Copy for Claude**, paste the message into any Claude chat, then paste Claude's whole
reply back into the app and press **Apply**. The message carries everything Claude needs: your song, the file
format and the list of effects. With the song-designer skill installed you can skip the copy step and just ask.

Songs travel as plain `.song.json` files, so you can also download a song, edit it anywhere, and import it again.

## How Live works

1. **The song.** Search for it by name (title, artist and the exact recording come from a public catalogue), or
   paste a chord chart. A song is its sections, bars and chords, plus the sound each part should have.
2. **The record.** Streaming services do not hand out audio, so to measure a recording you upload a file you
   own. The app lines it up with the chart and measures how loud, bright and wide each section is. The
   assistant combines those measurements with what it knows about how the record was made.
3. **Following.** While you play, the app compares the harmony it hears with the chords it expects and keeps a
   running estimate of your position and tempo. It follows you speeding up, slowing down and pausing; the arrow
   keys tell it where you are if it ever loses you.
4. **The sound.** Each section has a scene: which effects are on, and how they are set. Settings layer — whole
   song, then section, then a range of bars — so "a delay throw on the last bar of the chorus" is one small
   override. Scenes switch on the bar line as you reach it.

### The effects

| For | Effects |
| --- | --- |
| Voice | Pitch correction, backing vocals (harmonies and doubling) |
| Guitar or piano | Overdrive, fuzz, octaver, tremolo, flanger |
| Either | Compressor, EQ, filter (muffled / thin / telephone), phaser, chorus, vibrato, lo-fi, warmth, delay, ping-pong delay, reverb, shimmer, auto-pan |
| Everything together | Compressor, EQ, filter, lo-fi, warmth, stereo width, reverb, level |

Each one is a single file in `src/audio/effects/`; adding another takes a file and one line.

### Plugging in

- **One microphone** hears voice and instrument together, so every effect lands on both.
- **A two-input audio interface** (vocal mic in input 1, instrument in input 2) or **two devices** keeps them
  apart: harmonies only on the voice, drive only on the guitar. This is the setup to aim for.

## What it can and cannot hear

- The follower needs chords to hold on to. It is tested on synthesised performances from 20% slow to 25% fast,
  with pauses and with singing on top; a real room, a real guitar and a busy arrangement will be harder. Songs
  that sit on one chord for a long time give it less to go on.
- Backing vocals are pitch-shifted copies of your voice, kept in the song's key. They sound like a harmony
  effect, not like other singers.
- The Coach's built-in feedback judges sound: it can hear that high notes land flat or that the beat stalls at
  chord changes, and tell you which habit usually causes that. Seeing your hands and posture needs a video
  check-up read by Claude (through the pack in a Claude chat, or with an API key): six still frames, chosen at
  the moments something went wrong.
- The tests in Learn judge what a microphone can hear: tempo, evenness, stalls, which chords and notes were
  played and in what order, tuning. They cannot see fingering or posture, and each test says so where it
  matters. They are checked against synthesised playing; a real guitar in a real room may need the thresholds
  in `src/learn/checks/` nudged.
- The assistant never hears audio. It works from measurements, from frames of your video, and from what it
  knows about the song.

## For developers

See [CLAUDE.md](CLAUDE.md) for the layout, the conventions and recipes for adding effects, exercises, skills,
coaching rules and sections.

```bash
npm test           # unit tests
npm run typecheck
npm run build
```
