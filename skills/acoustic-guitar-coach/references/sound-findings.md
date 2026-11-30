# What the measurements mean, and what to do about each

`checkup.py` flags problems by id. This file has, for each id: what it means, why it happens, what to look for in the frames, how to fix it, a picture that makes the fix click, and a short drill. Use the wording as raw material, not a script: adapt it to the player's level, their song and what the frames actually show.

## Contents

`hesitations` · `instrument-tuning` · `rushing` · `dragging` · `uneven-rhythm` · `uneven-volume` · reading the raw numbers · when nothing is flagged

Flags about the voice (`high-notes-flat`, `scooping`, `sagging-ends` and so on) are in `voice-findings.md`.

Severity: 3 = fix first, 2 = worth fixing, 1 = polish.

---

## Guitar

### hesitations — the beat stalls at chord changes

**Means:** the pulse was steady, then the next strum arrived clearly late, three or more times. This is the single most common beginner problem and the one that most makes a song sound "not like a song yet".

The script also says how late the strum was, whether the stalls come regularly (every change) or irregularly (particular changes), and its best guess at the chords either side of each stall. The chord names are worked out from the sound, limited to plain major and minor chords, and are the *sounding* chords: with a capo the shapes are different. Treat them as a strong hint. Confirm them from the frames when the hands are visible. When they are not, build the drill on the guess, say that it is a guess from the sound, and use your one question at the end to check the chords and whether there is a capo.

**Which pair to drill:** if the same change keeps appearing (every stall is "C to G"), that pair. If the stalls fall on every change about equally, let the player choose the one that feels worst, and otherwise start with a pair that shares no finger, since that is the hardest kind.

**Fingers that can stay or slide** (standard open-chord fingerings; say that it depends on which fingers they use unless you can see them):
- G ↔ Em: the finger on the A string, 2nd fret stays.
- Em ↔ C: the finger on the D string, 2nd fret stays.
- C ↔ Am: the fingers on the B string 1st fret and D string 2nd fret both stay; only the third finger moves.
- A ↔ D and A ↔ E: with the first finger on the G string for A, it stays for D and slides back one fret for E.
- D ↔ A: the third finger slides along the B string between frets 3 and 2.
- E ↔ Am: the same shape, moved across by one string.
- Em ↔ Am: the two fingers move over one string together; the first finger is added.
- G ↔ D ↔ Cadd9 ↔ Em7 with the four-finger G (B string fretted at 3): the third finger stays on the B string, 3rd fret, for all of them.
- C ↔ G, C ↔ D, G ↔ D with a three-finger G: no shared finger. Move the shape as one block and land the lowest finger first.

**Why:** the fretting hand arrives late, and the strumming hand politely waits for it. The song stops every time a chord does not land in time.

**In the frames** (three frames span each stall): is the strumming hand frozen in mid-air? Are fretting fingers lifting far off the strings, or landing one at a time? Is the player's head down, hunting for the next shape? Is the thumb clamped so the hand cannot move? Which chord are they leaving and which are they landing — name them if you can read the shapes.

**Fix:**
1. Never stop the strumming hand. Let it keep swinging through the change, even over open or half-fretted strings. A messy chord in time sounds better than a clean chord late.
2. Start the change early: lift off during the last up-strum of the bar. Open strings on that last "and" sound fine and nobody notices.
3. Land the finger that plays the lowest note first; the others can arrive a moment later because the strum reaches them later.
4. Look for a finger the two chords share (an anchor) or a finger that only slides along its string (a guide). Keep it down or on the string.
5. Look at where the fingers are going, not where they are.

**Picture:** the strumming hand is a windscreen wiper. It keeps the same sweep whatever else is going on.


**Watch:**
- [Stopping Between Chord Changes? Here's How To Fix It!](https://www.youtube.com/watch?v=d9YRzCF5A9M) — JustinGuitar. Fixing the pause between chord changes so the rhythm keeps going
- [One Minute Changes (Guitar Lesson BC-115) Guitar for beginners Stage 1](https://www.youtube.com/watch?v=qXK_If0QzDM) — JustinGuitar. The classic one-minute-changes drill, step by step.

**Drill — One-minute changes (4 min):**
1. Take the two chords either side of a stall.
2. Set a 60-second timer and switch between them, one strum each, counting changes. Write the number down.
3. Do it twice more, trying to beat the count.
4. Then play the change in time with a metronome at 60 bpm, strumming hand never stopping.

*Got it when:* 30 or more changes in a minute, and no gap at 60 bpm. (60 a minute is the long-term target.)

**Also check:** if stalls come at only one particular change, the problem is that chord, not changes in general — find it in `form-checklist.md` (F and barre chords especially).

---

### instrument-tuning — the guitar is out of tune

**Means:** the whole guitar measured 10 cents or more away from standard pitch (negative = flat), with the strings agreeing with each other. Everything played on it sounds slightly sour, and it trains the ear and any singing to the wrong pitch.

**Why:** strings stretch and slip, especially new ones; temperature and humidity move them; a capo clamped hard or far from the fret pulls everything sharp.

**In the frames:** is there a capo? Is it right behind the fret and straight? (A capo makes everything a little sharp if it is squeezing hard in the middle of the fret.) Is the player pressing very hard or bending strings sideways? That also pulls notes sharp.

**Fix:**
1. Tune before every session and again after ten minutes of playing.
2. Always tune *up* to the note: if you go past it, drop below and come back up, so the string does not slip later.
3. After tuning all six strings, check the first ones again; tightening one string loosens the others slightly.
4. With a capo: put it on, then check the tuning again.

**Picture:** tuning is washing your hands before cooking. Thirty seconds that everything afterwards depends on.


**Watch:**
- [How to Tune Your Guitar For Beginners](https://www.youtube.com/watch?v=X2EmpWr9vUc) — JustinGuitar. Justin's beginner tuning lesson with a tuner
- [How to Tune an Acoustic Guitar for Beginners | Fender Play | Fender](https://www.youtube.com/watch?v=woGj3RsJwv8) — Fender. A short, clear tuner walkthrough for acoustic guitar

**Drill — Tune up properly (2 min):** use a tuner (a clip-on, any phone app, or the Music app's Learn ▸ Tools). Tune each string from lowest to highest, approaching each note from below. Go round a second time. Strum G and E minor and listen.

*Got it when:* every string reads within 5 cents and the chords ring without a wobble.

**Where it goes in the feedback:** tuning is housekeeping, not technique. Give it one short "before you practise anything else" item with the fix, and keep the top priority and the main drill for the technique problem. It takes a priority slot of its own only when nothing else is flagged or the guitar is 30 or more cents out.

If `agreement` is low (under about 0.4) no single offset is reported: the strings disagree with *each other*, which sounds worse than being evenly flat. Say so and send them to the tuner.

---

### rushing — speeding up

**Means:** the last third of the recording was 6% or more faster than the first third.

**Why:** excitement and momentum. Easy parts run away, louder sections pull the tempo up, and tension speeds people up. Almost everyone does it until they practise against a click.

**In the frames:** raised shoulders, a tight strumming arm, a small jerky strum from the elbow, breath held, leaning forward into the guitar.

**Fix:**
1. Play with a metronome at the starting tempo and notice where you pull ahead of it.
2. Count the off-beats out loud ("one-and-two-and"). Rushing lives in the gaps between beats.
3. Breathe out and drop the shoulders before the chorus.
4. Make the strum bigger and lazier, not faster.

**Picture:** walking downhill. Unless you deliberately take small, even steps, you break into a run.


**Watch:**
- [Are You Strumming on the Beat?](https://www.youtube.com/watch?v=JRhwvxl46-8) — JustinGuitar. Checking that your strums land on the beat, not ahead of it
- [TOTW #8 | Improving your timing made fun and easy! | Rhythm and Timing |](https://www.youtube.com/watch?v=MRfDhl-utjg) — Paul Davids. Paul Davids' exercises for tighter rhythm and timing

**Drill — Stay with the click (3 min):** metronome at the tempo the take *started* at, one click per beat. Play the progression round for two minutes, counting out loud. If you drift ahead, stop, listen for two bars, come back in.

*Got it when:* after two minutes you are still landing with the click.

**Step up — Click on two and four:** when that is easy, halve the metronome and hear each click as beats 2 and 4. You have to supply beats 1 and 3 yourself, which is what really cures rushing. For players in their first months, give only the first version.

---

### dragging — slowing down

**Means:** the last third was 6% or more slower than the first.

**Why:** a hard passage sets the pace. The player eases off to get through it and never comes back up. Tired fretting hand late in a take does the same.

**In the frames:** where does the effort show — a barre, a stretch, a fast change? Late frames versus early frames: has the posture slumped, has the hand crept away from the frets?

**Fix:**
1. Find the hardest bar. That bar, not the easy intro, decides how fast to start.
2. Practise the hard bar alone until it works at the tempo of the rest.
3. Tap a foot. A body that keeps moving does not let the tempo sag.

**Picture:** a convoy travels at the speed of its slowest truck. Speed that truck up, or set off at its pace.


**Watch:**
- [How To Use A Metronome with Guitar & Get FASTER Chord Changes](https://www.youtube.com/watch?v=TrsmVeOi2HA) — Lauren Bateman. Using a metronome to work chord changes slowly up to tempo
- [How To Use A Metronome - Guitar Lesson](https://www.youtube.com/watch?v=cxLFgaNvdSY) — GuitarLessons365. How to use a metronome: start slow and build up the tempo

**Drill — Raise the slowest bar (4 min):** loop the hardest bar with a metronome at a tempo where it is easy. Four clean repeats, then +5 bpm. Repeat until song tempo. Then play the bars either side to join it back in.

*Got it when:* the hard bar plays cleanly four times running at the tempo of the rest.

---

### uneven-rhythm — strums are unevenly spaced

**Means:** attacks typically landed 9% of a beat or more away from an even pulse (steady players are under about 4%). Deliberate swing or shuffle also reads as uneven: if the pattern sounds intentional and consistent, say that it may simply be swing.

**Why:** an arm that stops and starts. If the hand only moves when it means to hit the strings, every strum is a fresh guess at the timing.

**In the frames:** is the strumming hand at rest between strums instead of mid-swing? Is the motion coming from a locked wrist and the whole forearm, or the shoulder? Is the pick gripped hard (white fingertip, lots of pick showing)? Is the hand planted on the top so it cannot swing?

**Fix:**
1. Keep the hand swinging down-up like a pendulum the whole time. For a rest, *miss* the strings — do not stop the arm.
2. Move from a loose wrist with a little forearm rotation, like turning a door knob.
3. Hold the pick lightly; a clenched grip makes each stroke catch differently.

**Picture:** shake your hand as if flicking water off it. That loose, constant motion is the strum; the strings just happen to be in the way.


**Watch:**
- [Learn ANY Strumming Patterns with this Guitar Exercise](https://www.youtube.com/watch?v=CjM5fyXoV8w) — JustinGuitar. Keep the down-up hand moving constantly so any pattern stays even
- [5 Minute Beginner Strumming Workout & Technique Lesson! (How to Strum/Tutorial)](https://www.youtube.com/watch?v=hCLp1g8KilA) — Pow Music. A follow-along beginner strumming workout for a steady, even hand

**Drill — Muted pendulum (3 min):**
1. Rest the fretting hand lightly across all strings so they make a "chk".
2. Metronome at 70 bpm: down on the click, up between clicks. One minute.
3. Accent the down-strums on 2 and 4 without changing the swing.
4. Now hold a chord and keep exactly the same motion.

*Got it when:* a minute of strumming where every "chk" lines up with the click and none surprises you.

---

### uneven-volume — some strums much louder than others

**Means:** strum loudness varied by ±5 dB or more. Accents are good; this much spread is usually not deliberate. If the player is clearly accenting a pattern (2 and 4, or a bass-strum pattern), say it may be intentional.

**Why:** the pick digs in by a different amount each stroke, or catches more strings on some strums than others. Up-strums that only brush the top strings are normal and fine; wildly different down-strums are the issue.

**In the frames:** how much pick is showing? Is the pick angled flat against the strings or tilted so it glides? Does the strum arc pass the same place each time, or wander between the soundhole and the bridge?

**Fix:**
1. Show only a small tip of the pick and let it give a little as it crosses the strings.
2. Strum across the same set of strings each time, with the same arc.
3. Choose your accents (usually beats 2 and 4) and keep everything else deliberately lighter.

**Picture:** brush the strings the way you would dust a table — an even sweep across the surface, not a series of jabs.


**Watch:**
- [Strumming Dynamics for Beginners | Transform Your Play!](https://www.youtube.com/watch?v=mP4knhljqj0) — JustinGuitar. Strumming dynamics: controlling how loud each strum is
- [Why Pick Angle & Strumming Mechanics are CRUCIAL! Guitar for Beginners](https://www.youtube.com/watch?v=c5pipuvb-EM) — JustinGuitar. Pick angle and a loose grip so strums brush evenly through the strings

**Drill — Loud to soft on purpose (2 min):** on one chord, steady down-ups for eight bars: very soft for two, medium for two, loud for two, soft for two. Then eight bars at medium where every strum matches the last, except a clear accent on 2 and 4.

*Got it when:* you can choose the volume of each stroke instead of discovering it.

---

## Reading the raw numbers

- `pulsesPerMinute` is the fastest regular unit, usually eighth notes. 152 pulses per minute is a song at about 76 bpm strummed in eighths, or 152 bpm strummed once a beat. Do not quote it as "the tempo" without saying which you are assuming.
- `loudnessSpreadDb` is how much strum loudness varies. Under about 2 is very even and worth praising; 2 to 5 is ordinary, and includes normal accents; 5 or more is flagged.
- `onsetCount` under about 20 means a short or sparse take: treat every rhythm number as rough.
- `hesitations` under 3 are not flagged, but one or two are still worth a look in the frames if they sit on the same chord change.
- A stall's `gapSeconds` is the whole wait from the strum before it to the late strum; the evidence line gives how much of that was lateness. Under about 0.15 s late is a slight hitch; over 0.4 s is a full stop.
- `tempoChangePercent` between 3 and 6 either way is normal for a human; mention it only as a trend to watch.
- `unevennessPercent` 4–9 is the ordinary range for someone a few months in. Not a fault; a thing that improves with the pendulum drill.
- `tuning.agreement` near 1 with a small offset is a well-tuned guitar. Fingerpicked or single-note playing gives a less reliable tuning reading than strummed chords.
- Voice `biasCents` near zero with a large `spreadCents` means "sometimes high, sometimes low", not "in tune".

## When nothing is flagged

Say so plainly, and name what the numbers show is good. Then stretch them: a harder song from the next stage of `learning-path.md`, the same song 10 bpm faster, a longer take (habits show when tired), or adding the voice. The frames may still show form worth fixing before it becomes a problem at higher speed — that is often the most valuable feedback for a player whose sound is already clean.
