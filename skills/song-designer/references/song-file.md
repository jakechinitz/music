# Song files for the Music app's live tool

## What the live tool does
A solo musician plays a song live, singing while playing acoustic guitar or piano. The app listens, follows where they are in the song, and switches effects automatically so the solo performance carries the feel of the finished studio recording: the reverbs, delays, doubled and harmonised vocals, the lift in the chorus, the drive on a solo. A song file says which effects are on in which part of the song and how they are set.

## The file
One JSON object:

```json
{
  "format": "music-song",
  "version": 1,
  "title": "Song title",
  "artist": "Artist",
  "key": "G",
  "bpm": 96,
  "beatsPerBar": 4,
  "productionNotes": "What the studio recording sounds like, section by section, in a short paragraph.",
  "sound": {
    "voice": { "compressor": { "amount": 0.45 }, "reverb": { "size": 1.8, "mix": 0.15 } },
    "instrument": { "reverb": { "mix": 0.12 } }
  },
  "sections": [
    { "name": "Verse 1", "chart": "G | D | Em | C |\nG | D | C | % |" },
    {
      "name": "Chorus 1",
      "chart": "C | G | D | Em |\nC | G | D | % |",
      "sound": { "voice": { "harmony": { "voice1": "third-above", "level": 0.45 }, "reverb": { "mix": 0.25 } } },
      "moments": [ { "fromBar": 8, "toBar": 8, "sound": { "voice": { "delay": { "time": "1/4", "mix": 0.3 } } } } ]
    }
  ]
}
```

- **id**: if the file you were given has an "id", keep it exactly, so importing updates that song instead of making a copy.
- **sound** at the top is the whole song. A section's **sound** changes it while that section plays, and only then: the next section goes back to the top-level sound plus its own changes, so nothing carries over from one section to the next. **moments** change it for a range of bars inside a section (bars count from 1): a delay throw on the last line, a swell into the chorus.
- Inside a sound, each path — **voice** (the vocal mic), **instrument** (the guitar or piano), **master** (everything together) — maps effect ids to their settings. Settings you leave out keep their defaults.
- An effect set to **null** is switched off there: `"reverb": null` in a verse turns off a reverb the whole song has. An effect not mentioned carries on from the layer above. Put what is constant at the top and only differences in sections.
- **chart**: bars separated by "|", lines by "\n". Several chords in one bar share it equally ("Em C" is two beats each in 4/4). "%" repeats the previous bar. No lyrics. Every section needs at least one bar.
- Section names should be unique ("Chorus 1", "Chorus 2"); sections play in the order listed.
- Numbers outside an effect's range are clamped and unknown effects are skipped, but write valid ones.

## Effects
- compressor (voice, instrument, master) — Evens out loud and quiet moments so the part sits steadily, the way a mixed record does.
    - amount: 0 to 1 (default 0.4) — 0 = barely touching, 1 = heavily squashed
- pitchCorrection (voice) — Pulls the voice onto the nearest note of the song key, as on almost every modern record. Low speed is invisible polish; full speed and strength is the robotic "auto-tune" effect. Adds a slight delay to the voice.
    - strength: 0 to 1 (default 0.7) — How much of the way to the right note the voice is moved
    - speed: 0 to 1 (default 0.35) — 0 = gentle and natural, 1 = instant and robotic
- overdrive (instrument) — A drive pedal: from a little grit to thick distortion. For solos, riffs and big choruses.
    - drive: 0 to 1 (default 0.4) — 0 = warm edge, 1 = heavy distortion
    - tone: 0 to 1 (default 0.5) — 0 = dark, 1 = bright
    - level: -18 to 6 dB (default 0)
- fuzz (instrument) — Heavy, buzzing distortion that squares the sound off completely. Much more aggressive than overdrive; for big riffs and wild solos.
    - fuzz: 0 to 1 (default 0.6)
    - tone: 0 to 1 (default 0.45) — 0 = woolly, 1 = cutting
    - level: -18 to 6 dB (default -3)
- octaver (instrument) — Adds a copy of the instrument an octave lower (a bass under a guitar) or higher (a twelve-string shimmer). Fills out a solo performance.
    - octave: one of "down", "up" (default "down")
    - mix: 0 to 1 (default 0.4)
- filter (voice, instrument, master) — Removes part of the sound for an effect: muffled as if from another room, thin and distant, or a telephone/old-radio voice. Good for intros and breakdowns before the full sound returns.
    - shape: one of "lowpass", "highpass", "bandpass" (default "lowpass")
    - cutoff: 80 to 12000 Hz (default 1200) — Where the cut happens
    - resonance: 0 to 1 (default 0.15) — Emphasis right at the cutoff
- eq (voice, instrument, master) — Three-band tone control: low for warmth and weight, mid for body or honk, high for air and sparkle.
    - low: -12 to 12 dB (default 0) — Below ~200 Hz
    - mid: -12 to 12 dB (default 0) — Around 1 kHz
    - high: -12 to 12 dB (default 0) — Above ~4 kHz
- harmony (voice) — Adds up to two harmony singers that follow the lead voice and stay in the key of the song. Thirds are the classic pop harmony; "double" thickens the lead like a double-tracked vocal.
    - voice1: one of "off", "double", "third-above", "third-below", "fifth-above", "fourth-below", "sixth-below", "octave-above", "octave-below" (default "third-above")
    - voice2: one of "off", "double", "third-above", "third-below", "fifth-above", "fourth-below", "sixth-below", "octave-above", "octave-below" (default "off")
    - level: 0 to 1 (default 0.5) — How loud the harmonies are next to the lead
- phaser (voice, instrument) — A slow, swirling sweep through the tone. The sound of 70s electric pianos and funk guitar.
    - rate: 0.05 to 4 Hz (default 0.5)
    - depth: 0 to 1 (default 0.6)
    - mix: 0 to 1 (default 0.5)
- flanger (instrument) — A dramatic jet-plane sweep. Stronger and more metallic than chorus or phaser; best in short doses.
    - rate: 0.05 to 3 Hz (default 0.25)
    - depth: 0 to 1 (default 0.6)
    - feedback: 0 to 0.85 (default 0.5)
    - mix: 0 to 1 (default 0.5)
- chorus (voice, instrument) — A shimmering, widened sound, as if the part were doubled. Classic on clean guitar and keys.
    - rate: 0.1 to 5 Hz (default 0.9)
    - depth: 0 to 1 (default 0.5)
    - mix: 0 to 1 (default 0.4)
- vibrato (voice, instrument) — Wobbles the pitch itself, like a warped record or a whammy bar. Dreamy at low depth, seasick at high.
    - rate: 0.5 to 8 Hz (default 4.5)
    - depth: 0 to 1 (default 0.3)
- tremolo (instrument) — A rhythmic pulsing of the volume. Vintage, moody; good on held chords.
    - rate: 1 to 12 Hz (default 5)
    - depth: 0 to 1 (default 0.6)
- lofi (voice, instrument, master) — Makes the sound gritty and small, like an old sampler or a cheap recording. For lo-fi intros and breakdowns.
    - crush: 0 to 1 (default 0.4) — How coarse and gritty it gets
    - tone: 0 to 1 (default 0.4) — 0 = dull, 1 = bright
- warmth (voice, instrument, master) — Gentle tape-style saturation: thicker lows, softer highs and a little glue. Makes a dry, close recording sound more like a finished one.
    - amount: 0 to 1 (default 0.4)
- widener (voice, instrument, master) — Spreads a single source across left and right so it sounds wide, like double-tracked guitars. Only heard in stereo (headphones or two speakers).
    - width: 0 to 1 (default 0.5)
- delay (voice, instrument) — Echoes that repeat in time with the song. Short for slapback, dotted eighths for rhythmic guitar, long for trailing vocal lines.
    - time: one of "1/16", "1/8", "1/8.", "1/4", "1/2" (default "1/4") — Gap between echoes, in note lengths at the song tempo
    - feedback: 0 to 0.85 (default 0.35) — How many echoes: 0 = one, 0.85 = many
    - mix: 0 to 1 (default 0.25)
- pingPong (voice, instrument) — Echoes that bounce between left and right in time with the song. Wide and spacious; lovely on sparse guitar parts and the ends of vocal lines.
    - time: one of "1/8", "1/8.", "1/4" (default "1/8.")
    - feedback: 0 to 0.8 (default 0.4)
    - mix: 0 to 1 (default 0.25)
- reverb (voice, instrument, master) — The sound of a space around the part: small and short for intimacy, long and loud for big, washed-out moments.
    - size: 0.3 to 8 s (default 1.8) — How long the tail rings
    - tone: 0 to 1 (default 0.5) — 0 = dark and warm, 1 = bright
    - mix: 0 to 1 (default 0.2)
- shimmer (voice, instrument) — A long reverb that glows an octave above what you play, like a choir or string pad behind the part. For ambient intros, held chords and big endings.
    - size: 2 to 10 s (default 5)
    - mix: 0 to 1 (default 0.25)
- autopan (voice, instrument) — Moves the sound slowly from side to side. Adds motion to a held part; only heard in stereo.
    - rate: 0.05 to 4 Hz (default 0.4)
    - depth: 0 to 1 (default 0.6)
- level (voice, instrument, master) — Makes this part louder or quieter. Use it to lift a chorus or pull a verse back.
    - gain: -24 to 12 dB (default 0)

## Judgement
- Translate what the record does with a full band and studio into this small palette. A stacked chorus vocal becomes backing vocals; a wall of guitars becomes a little drive, chorus and level; a dry, close verse becomes less reverb.
- Contrast between sections is what makes it feel produced. Verses usually stay drier and smaller so choruses can open up.
- This is live, through speakers or headphones, on real takes. Stay musical: vocal reverb mix mostly 0.1–0.35, backing vocal level 0.3–0.6, delays below 0.3 mix unless it is a deliberate moment.
- Backing vocals follow the song key, so make sure the key is right.
- If the musician uses one microphone for voice and instrument together, every voice and instrument effect is heard on both: keep overdrive, fuzz and tremolo gentle or leave them out, and expect harmonies to follow whatever note is loudest.
- Recall the studio recording as precisely as you can: key, tempo, the order and length of sections, the chords, and how each section is produced. If you do not know it well, say so plainly and keep the structure simple rather than inventing detail.
- When asked to change a song, change exactly what was asked and leave everything else as it is. "A bit more" means a small step.
