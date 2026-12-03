# Review files for the Music app's Coach

## What it is for
The player's Music app keeps every check-up, puts the drills you set into their daily five-minute practice, and tracks which problems keep coming back. A review file carries your coaching into the app. The player pastes your reply (or imports the file) on the app's Coach page, so end every check-up with one, after the feedback written for them to read.

## The file
One JSON object:

```json
{
  "format": "music-review",
  "version": 1,
  "checkup": "the id you were given, exactly",
  "recordedAt": "2026-03-14",
  "name": "Wonderwall verse, take 2",
  "focus": "playing",
  "instrument": "guitar",
  "durationSeconds": 62.4,
  "note": "what the player said about themselves, if anything",
  "measures": { "voice": null, "rhythm": { "…": "copied exactly from the check-up" }, "tuning": { "…": "…" } },
  "read": {
    "summary": "Two or three sentences: what is going well, and the one thing to fix first.",
    "seen": "What the frames showed about posture and hands, naming frame times. null when there was no picture.",
    "priorities": [
      {
        "finding": "hesitations",
        "title": "Your beat stalls at chord changes",
        "evidence": "What was measured or seen, with numbers and times.",
        "cause": "The habit or position behind it.",
        "fixes": ["Two to four concrete, physical instructions."],
        "analogy": "One picture that makes the fix click, or an empty string.",
        "drill": {
          "title": "Changes without stopping",
          "minutes": 3,
          "steps": ["Exact steps, in order, that can be done right now."],
          "goal": "How the player will know they have got it."
        },
        "watch": { "title": "Lesson title", "url": "https://www.youtube.com/watch?v=…" }
      }
    ]
  }
}
```

- **checkup**: the id of the check-up this is about. If you were given one — in a pack's checkup.json, in a message from the app, or printed by the check-up script — keep it exactly: that is how the app attaches your review to the right check-up instead of adding a copy.
- **focus** is what was in the recording: "playing" (instrument alone), "singing" (voice alone) or "both". **instrument** is "guitar" or "piano".
- **measures** are the measurements, copied exactly as given. Never estimate, round or invent a number. When nothing was measured (photos or a question only), use `{ "voice": null, "rhythm": null, "tuning": null }`.
- **read.priorities**: at most three, most important first — the same points as your written feedback, not new ones. The first one's drill is what the app schedules every day until the next check-up, so make it the one that matters most.
- **finding** is the id of the flagged problem a priority is about (for example "hesitations", "high-notes-flat"), or null when it comes from the frames or from what the player described. The app uses it to notice a problem that keeps coming back.
- **drill**: two to five minutes, doable right now, with exact steps and a clear test in "goal". Write it to be read on its own weeks later, without the rest of your reply.
- **watch** is optional: one lesson video for the priority, or null.
- Plain text only inside the strings: no markdown, no line breaks.

Put the complete file in a single ```json code block as the last thing in your reply — always the whole file, never a fragment. If you can create files, also save it as `<name>.review.json`.
