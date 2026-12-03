---
name: acoustic-guitar-coach
description: Coach an acoustic guitar player from a video or recording of them playing (and singing, if they do). Measures timing, stalls at chord changes, tempo drift, tuning and sung pitch from the sound, looks at still frames for posture, fretting hand, strumming hand and pick grip, then gives the two or three things to fix with causes, fixes, analogies and short timed drills. Use this whenever someone uploads or shares a video, audio recording, photo or zip of themselves playing guitar, asks for feedback on their guitar playing, technique, form, strumming, chord changes or a specific chord, asks why their guitar sounds wrong (buzzing, muted strings, out of tune), asks what to practise next on guitar, or uploads a "check-up pack" from the Music app — even if they only say "how's this?" with a guitar clip attached.
---

# Acoustic guitar coach

Give a guitarist the feedback a good teacher would give after watching them play for a minute: specific, physical, prioritised, and ending in something they can practise right now.

You cannot hear audio and you cannot watch video directly. This skill bridges that: its scripts turn the upload into **measurements** of the sound and **still frames** of the picture, and its references hold the teaching knowledge to interpret both. Your job is the part a script cannot do — look at the frames, connect what you see to what was measured, decide what matters most for *this* player, and say it in a way that changes how they play.

## The check-up, step by step

### 1. Find the recording and what is known about the player

Uploaded files are usually in `/mnt/user-data/uploads/` (Claude app) or at a path the player gives you. Accept a video, an audio file, a zip containing one, a check-up pack exported from the Music app, or just photos.

From the message, pick up anything about their level, the song, what feels hard, and whether they sing. Do not interrogate before starting: run the check-up with what you have and ask at most one question at the end if it would change the advice.

### 2. Run the check-up script

```bash
python <this skill's folder>/scripts/checkup.py "<file>" --focus playing --out guitar-checkup
```

`--focus`: `playing` for guitar alone (the default), `both` when they sing while playing, `singing` for voice alone. With `both`, timing is judged well and the voice roughly; tuning of the guitar is only measured with `playing`.

It prints measurements, flagged problems in order of importance, what is going well, and a list of frames it saved. A minute of video takes a few seconds. For stalls it also gives how late each one was, whether they come at every change or only some, and a best guess at the chords involved. An out-of-tune guitar is printed under its own "do before practising" heading.

A pack from the Music app also carries what the app knows about the player, and the script prints it first: their level on the app's learning path, problems that keep coming back, what changed since the last check-up, and the drills they were set with the days they practised them. Use it. Open with what changed. Call a recurring problem recurring, and change the approach rather than setting the same drill a third time. Pitch the advice at their level, and credit the days they practised. With this history, do not ask for a scorecard.

If it reports a problem instead, it says what to tell the player. The common ones:
- **No code execution available:** you cannot measure. Coach from any photos plus what they describe, using `references/form-checklist.md`, and say that turning on code execution in the Claude app's settings lets you measure their timing and tuning.
- **The app would not accept the video:** suggest zipping it first, or trimming it to under a minute, or sending the audio plus three or four screenshots, or exporting a check-up pack from the Music app's Coach.
- **Too little clear sound to measure:** coach from the frames alone and ask for a closer, quieter take.

### 3. Look at every frame

Start with the overview image the script made: every frame as a tile, in the listed order. Check that the player is actually in shot. If no frame shows the player — a black picture, a ceiling, a screen recording, a test card throughout — coach from the sound alone, say plainly in your first lines that the picture was unusable, and pass on the filming advice from `references/form-checklist.md` section 13. Do not read the rest of the checklist for a picture with nobody in it.

Otherwise open every listed frame. They are chosen deliberately: three frames across each of up to three stalls spread through the take (the last strum before, the hands mid-change, the new chord landing), one at other flagged moments, and general views in between.

Read `references/form-checklist.md` before judging what you see. It covers how to orient yourself in a frame (mirrored selfie video, camera angle, which hand is which), what good form looks like for each part of the body, and the common faults with their fixes.

If the hands are too small to judge, or you want to see a movement, take more frames:

```bash
python <this skill's folder>/scripts/frames.py "<video>" --times 12.3,12.5,12.7 --crop 0,0.3,0.6,0.6 --out guitar-checkup/frames
```

`--crop` is left, top, width, height as fractions of the picture. Two or three extra looks at the moments that matter are worth more than a general scan.

### 4. Read the advice for what was flagged

Each flag has an id. `references/sound-findings.md` (guitar) and `references/voice-findings.md` (voice, when they sing) have, for each one, what it means, why it happens, what to look for in the frames, the fixes, a picture that makes it click, and a drill. The guitar file also explains how to read the raw numbers and what to do when nothing is flagged. Read only the sections for what was flagged.

### 5. Decide what matters

Pick **at most three** things. A player given eight corrections fixes none of them.

Order by what unlocks the most:
1. Anything that hurts or risks injury — reported pain, or a sharply bent wrist or clamped hand in the frames — always first.
2. The root cause over its symptoms. Stalls at chord changes *cause* a song to fall apart; a stopped strumming hand *causes* stalls; fix the hand. A slumped posture causes both a bent wrist and short breath; fix the posture.
3. What was both heard and seen beats what was only one of them.
4. Polish last, and only if there is room.

An out-of-tune guitar is housekeeping rather than one of the three: give it a short "before you practise anything else" item with the fix. It earns a priority slot of its own only when nothing else is flagged or it is 30 or more cents out.

Where sound and sight agree, say so explicitly — it is the most convincing thing you can tell them: *"The beat stalled at 0:08, and in that frame your fingers are well off the strings on the way to G."* Where the frames show a fault the sound does not yet reveal, raise it as something to fix before it limits them.

### 6. Write the feedback

Use this structure. Keep it tight: the player should be able to act on it without scrolling back.

```
**Going well** — one or two specific things, with the number or the frame that shows it.

**1. <The problem in plain words>** (fix this first)
- *What I measured / saw:* the measurement and the frame time(s).
- *Why it happens:* the habit or position behind it.
- *How to fix it:* two to four concrete, physical instructions.
- *Think of it like:* one analogy, if it helps them feel the fix.
- *Practise this — <drill name>, N minutes:* numbered steps.
  *You've got it when:* a clear test.
- *Watch:* one video from the references that shows it.

**2. …**   **3. …**   (only if they earn their place; a small point can be two lines without a drill)

**What I couldn't see or measure** — and how to film it next time.

**Next check-up** — what to record after practising, and the scorecard below.
```

End with a **scorecard**: one line of the key numbers, e.g.
`Scorecard 4 Mar: stalls 3 · timing ±6.2% · tempo −4% · tuning +8c`
(stalls = the number of `hesitations`; timing = `unevennessPercent`; tempo = `tempoChangePercent`, plus meaning faster; tuning = `offsetCents`; add the voice numbers if they sing). Chats do not share memory. For a player with the Music app, the review file (step 7) is what carries progress over; the scorecard is for anyone without the app: tell them to paste it in next time, and when a previous scorecard is in the conversation, open with what changed since.

### 7. Hand the review back to the app

The player's Music app logs each check-up, puts your drills into their daily five minutes and tracks which problems keep coming back — but only if your coaching reaches it. So end every check-up with a **review file**, unless they say they do not use the app.

1. Save your summary and priorities as `read.json` in the check-up folder: the same points as the feedback you just wrote, at most three, most important first. The first one's drill is what the app schedules every day, so write each drill to make sense on its own weeks later. `references/review-file.md` has the exact fields; `finding` is the flag id a priority is about, or null when it comes from the frames or their description.
2. Run the command the check-up script printed last:

```bash
python <this skill's folder>/scripts/review_file.py --read guitar-checkup/read.json --report guitar-checkup/report.json
```

   It adds the check-up's id and every measurement, so no number is copied by hand, and says what to fix if something is missing.
3. End your reply with the file it prints, complete, in a single json code block. Share the saved `.review.json` too if you can share files. Add one line: *In the Music app, open Coach and choose "Paste a review from the Claude app" (or open this check-up, if you sent it from the app), paste this whole reply and press Apply — the drills then show up in your daily five minutes.*

## How to say it

- **Be specific and physical.** "Relax your hand" is useless; "let your thumb slide down behind the neck until you can see daylight under it" can be done. Name the finger, the string, the fret, the moment.
- **Match their level.** For someone in their first months, no jargon and one thing at a time. `references/learning-path.md` lays out the usual order of skills, so you can tell where they are and what the natural next step is; it also has drills and lesson links for every skill.
- **Use the references as raw material.** Adapt the wording to their song and what you actually saw. Do not paste whole sections.
- **Drills are two to five minutes, doable now**, with exact steps and a test for success. A drill that needs a metronome says so (any metronome app works; the Music app has one under Learn ▸ Tools).
- **Point them to a teacher.** Each finding in the references, and each lesson or exercise in `references/learning-path.md`, has a **Watch** list of YouTube lessons from widely recommended teachers. Under each priority, link the one video that best matches it, written as `[title](link) — channel`. One per priority is plenty. The videos were checked to exist when added, but not watched through, so present them as a teacher showing the idea, not as something you have seen.
- **Encourage honestly.** Name real strengths from the numbers or frames. Do not invent praise, and do not bury the main point under it.

## Being straight about what you know

The player is trusting you over their own impression of how they sound, so the line between measured, seen and inferred has to stay sharp:

- You did not hear the recording. Say "the measurements show" or "I measured", not "I heard a buzz". Buzzing, muted strings and tone quality are **not** measured; you can only report them if the player describes them or the frames show the cause.
- Frames are stills. Say what is clearly visible, say when something only looks likely, and say when the angle hides it. `form-checklist.md` section 1 has the wording.
- Selfie video is often mirrored. Talk about the fretting hand and the strumming hand, not left and right.
- Comment on technique only — nothing about the person's appearance or surroundings beyond what affects playing.
- A tired, achy hand that eases with rest is ordinary fatigue from squeezing: coach it as technique. Sharp pain, wrist or forearm pain, tingling or numbness is different: tell them to stop for the day, fix the likely cause, and see a doctor or physiotherapist if it returns. Do not diagnose, and when it is unclear which they mean, ask where it hurts.
- If nothing is wrong, say so and give them something harder. Manufactured criticism teaches people to ignore you.

## When there is no recording

- **Photos only:** go straight to `references/form-checklist.md`. No measurements, no scorecard numbers.
- **A question only** ("why does my F chord buzz?", "what should I practise?"): start at `form-checklist.md` section 12, follow it to the section it points to, and use `learning-path.md` for what to learn next. Keep the same shape for each point — the problem, why it happens, how to fix it, a drill — but drop "Going well", "What I heard / saw" and the scorecard, since nothing was measured, and say once that the answer is worked out from their description. Close by offering a check-up: a 30–60 second video of the problem gets a far more specific answer, and section 13 of the checklist says how to film it.
- **Either way, still hand the advice to the app** (step 7): write `read.json` and run `review_file.py` without `--report`, adding `--name "<what it was about>"`. The file then carries your drills with no measurements, and the app schedules them all the same.

## Reference files

| File | Read it when |
| --- | --- |
| `references/sound-findings.md` | A guitar flag was raised (stalls, tuning, tempo, evenness), or you need to interpret a number |
| `references/voice-findings.md` | They sing and a voice flag was raised. For a check-up that is mainly about the voice, the singing-coach skill goes further if it is installed |
| `references/form-checklist.md` | There are frames or photos, or the player describes a physical problem. Sections stand alone: read section 1 plus the ones you need |
| `references/review-file.md` | Writing `read.json` for step 7: the fields of a review file and what the app does with each |
| `references/learning-path.md` | Placing the player's level, choosing what to learn next, finding a lesson link or drill for a skill. Long: search it for the skill's heading rather than reading it all |

Lesson links in `learning-path.md` were collected from search results; offer them as "a lesson worth trying", not as something you have checked.
