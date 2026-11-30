import type { Video } from '@/shared/ui/VideoList'
import type { Instrument } from './types'

/**
 * Videos that teach the fix for each Coach finding. Keys are
 * `guitar:<finding id>`, `piano:<finding id>` or `voice:<finding id>`,
 * because the same finding (say, rushing) is fixed differently on each.
 */
export const findingVideos: Record<string, Video[]> = {
  "guitar:hesitations": [
    {
      videoId: "d9YRzCF5A9M",
      title: "Stopping Between Chord Changes? Here's How To Fix It!",
      channel: "JustinGuitar",
      why: "Fixing the pause between chord changes so the rhythm keeps going",
    },
    {
      videoId: "qXK_If0QzDM",
      title: "One Minute Changes (Guitar Lesson BC-115) Guitar for beginners Stage 1",
      channel: "JustinGuitar",
      why: "The classic one-minute-changes drill, step by step.",
    },
  ],
  "guitar:instrument-tuning": [
    {
      videoId: "X2EmpWr9vUc",
      title: "How to Tune Your Guitar For Beginners",
      channel: "JustinGuitar",
      why: "Justin's beginner tuning lesson with a tuner",
    },
    {
      videoId: "woGj3RsJwv8",
      title: "How to Tune an Acoustic Guitar for Beginners | Fender Play | Fender",
      channel: "Fender",
      why: "A short, clear tuner walkthrough for acoustic guitar",
    },
  ],
  "guitar:rushing": [
    {
      videoId: "JRhwvxl46-8",
      title: "Are You Strumming on the Beat?",
      channel: "JustinGuitar",
      why: "Checking that your strums land on the beat, not ahead of it",
    },
    {
      videoId: "MRfDhl-utjg",
      title: "TOTW #8 | Improving your timing made fun and easy! | Rhythm and Timing |",
      channel: "Paul Davids",
      why: "Paul Davids' exercises for tighter rhythm and timing",
    },
  ],
  "guitar:dragging": [
    {
      videoId: "TrsmVeOi2HA",
      title: "How To Use A Metronome with Guitar & Get FASTER Chord Changes",
      channel: "Lauren Bateman",
      why: "Using a metronome to work chord changes slowly up to tempo",
    },
    {
      videoId: "cxLFgaNvdSY",
      title: "How To Use A Metronome - Guitar Lesson",
      channel: "GuitarLessons365",
      why: "How to use a metronome: start slow and build up the tempo",
    },
  ],
  "guitar:uneven-rhythm": [
    {
      videoId: "CjM5fyXoV8w",
      title: "Learn ANY Strumming Patterns with this Guitar Exercise",
      channel: "JustinGuitar",
      why: "Keep the down-up hand moving constantly so any pattern stays even",
    },
    {
      videoId: "hCLp1g8KilA",
      title: "5 Minute Beginner Strumming Workout & Technique Lesson! (How to Strum/Tutorial)",
      channel: "Pow Music",
      why: "A follow-along beginner strumming workout for a steady, even hand",
    },
  ],
  "guitar:uneven-volume": [
    {
      videoId: "mP4knhljqj0",
      title: "Strumming Dynamics for Beginners | Transform Your Play!",
      channel: "JustinGuitar",
      why: "Strumming dynamics: controlling how loud each strum is",
    },
    {
      videoId: "c5pipuvb-EM",
      title: "Why Pick Angle & Strumming Mechanics are CRUCIAL! Guitar for Beginners",
      channel: "JustinGuitar",
      why: "Pick angle and a loose grip so strums brush evenly through the strings",
    },
  ],
  "piano:hesitations": [
    {
      videoId: "v-hyBOrUHwg",
      title: "CYCLING - Eliminate Pauses in Your Playing With This Simple Practice Technique",
      channel: "Josh Wright",
      why: "Cycling: loop the transition across the hand move until the pause disappears",
    },
    {
      videoId: "3e1MwjLcK6c",
      title: "Tips for Reading Notes Ahead in Sheet Music",
      channel: "Piano Lessons On The Web",
      why: "Short drill for keeping your eyes reading ahead of your hands",
    },
  ],
  "piano:rushing": [
    {
      videoId: "XGKdMYSitAY",
      title: "How To Use a Metronome (Piano Practice Tips)",
      channel: "Pianote",
      why: "How to practise with a metronome so the beat stays steady",
    },
    {
      videoId: "lRWPtMwqaxQ",
      title: "How To Keep Time While Playing Piano",
      channel: "Piano with Nate",
      why: "Exercises for keeping time and not speeding up",
    },
  ],
  "piano:dragging": [
    {
      videoId: "UpwHVhrLNlM",
      title: "SLOW PRACTICE - Strategies and Tips for Inspiration - Josh Wright Piano TV",
      channel: "Josh Wright",
      why: "Slow practice of the hard passage, done well",
    },
    {
      videoId: "o6bhnLYJSHQ",
      title: "How to Practice at different Tempos: PART 1",
      channel: "Pianist Magazine",
      why: "Practising at several tempos and raising speed step by step",
    },
  ],
  "piano:uneven-rhythm": [
    {
      videoId: "uYVcypv8Gtw",
      title: "RHYTHMS! One of my TOP Practice Strategies - 2,3,4,5,7,9 Rhythms and MORE",
      channel: "Josh Wright",
      why: "Practising passages in dotted and other rhythms to even them out",
    },
    {
      videoId: "LVnIhTgsL3Q",
      title: "Conquering Problems With Unevenness In Piano Playing - Josh Wright Piano TV",
      channel: "Josh Wright",
      why: "Diagnosing and fixing uneven runs and passages",
    },
  ],
  "piano:uneven-volume": [
    {
      videoId: "p8GmQ55ilVg",
      title: "The ACCENT EXERCISE - Improve Evenness and Control",
      channel: "Josh Wright",
      why: "The accent exercise for even tone and finger control",
    },
    {
      videoId: "9VKRnY8kZts",
      title: "The Hand Volume Problem Every Pianist Faces",
      channel: "Learn Piano with Jazer Lee",
      why: "Controlling the volume of each hand so no notes jump out",
    },
  ],
  "voice:high-notes-flat": [
    {
      videoId: "KRTNG2pwBtU",
      title: "Sing High Without Strain",
      channel: "Madeleine Harvey",
      why: "Exercises for reaching high notes lightly, without squeezing, so they land in tune",
    },
    {
      videoId: "6tsRZ6yce5E",
      title: "Effortless HIGH Singing (3 essential TIPS)",
      channel: "Chris Liepe",
      why: "Three cues for easier high singing: less push, lighter as you go up",
    },
  ],
  "voice:flat-overall": [
    {
      videoId: "faKl9IqRPOo",
      title: "Fix FLAT Singing FAST | Exercises to improve Pitch  🎤",
      channel: "Dr Dan's Voice Essentials",
      why: "Pitch exercises aimed squarely at singing under the note",
    },
    {
      videoId: "FeAw0sb3ZzE",
      title: "\"How To Not Sing Flat\" - Quick Singing Tips Ep. 9",
      channel: "New York Vocal Coaching",
      why: "Short lesson on the common causes of flat singing and how to lift the pitch",
    },
  ],
  "voice:sharp-overall": [
    {
      videoId: "ooHY9PniFkQ",
      title: "Stop Singing Sharp! | Tutorials Ep.33 | Stay On Key",
      channel: "Tara Simon Studios",
      why: "Explains why singers go sharp (over-pushing, tension) and how to settle onto the pitch",
    },
    {
      videoId: "vFATG3E7yAo",
      title: "Ep. 82 \"How To Not Strain Your Voice (Or Your Soul)\"",
      channel: "New York Vocal Coaching",
      why: "How to stop pushing and straining, the usual cause of drifting sharp",
    },
  ],
  "voice:sagging-ends": [
    {
      videoId: "kJUSz0U2MDU",
      title: "🎤Breathing for Singing💨: How to Breathe and How to Sustain Long Notes",
      channel: "Kurt Wolf",
      why: "Breathing and support so long notes stay up to the very end",
    },
    {
      videoId: "339vTFR2lD0",
      title: "Sustain Vocal Exercise",
      channel: "Jacobs Vocal Academy",
      why: "Short follow-along sustain exercise for holding notes steady",
    },
  ],
  "voice:scooping": [
    {
      videoId: "S0C5mmOU5Cw",
      title: "Singers, stop SCOOPING! 2 Exercises for precise onsets an first notes",
      channel: "The Weekly Warmup - Vocal Exercises for Singers",
      why: "Two exercises for clean onsets that start right on the note",
    },
    {
      videoId: "BQqdnz9J7so",
      title: "Vocal Warmups & Exercises for Accurate Vocals | No Scooping | Accurate Vocals, Onsets & Transitions",
      channel: "Vocal Warmups with Kathleen",
      why: "Follow-along warm-up for accurate onsets and transitions with no scooping",
    },
  ],
  "voice:wavering": [
    {
      videoId: "gA-RPXhP4GA",
      title: "Stabilize Your Shaky Voice",
      channel: "EricArceneaux",
      why: "Quick lesson on steadying a shaky held note with consistent airflow",
    },
    {
      videoId: "1fzQb0Ccm-U",
      title: "Best Singing Warmup - No Talking, Just Exercises (with the Singing / Straw)",
      channel: "Singing Straw with Whitney Nichole",
      why: "No-talking straw warm-up to follow along with for a steady, even tone",
    },
  ],
  "voice:uneven-vibrato": [
    {
      videoId: "U0N4PRUQ5x8",
      title: "HOW TO CONTROL YOUR VIBRATO (width and speed)",
      channel: "Freya Casey - Master Your Voice",
      why: "How to control vibrato width and speed, for wobbly or fluttery vibrato",
    },
    {
      videoId: "IhQ7g8Tnlhs",
      title: "Ep. 64 \"Vibrato 2 - Faster Freer Vibrato\" - Voice Lessons To The World",
      channel: "New York Vocal Coaching",
      why: "Freeing a tight vibrato so it becomes even and natural",
    },
  ],
  "voice:inconsistent-pitch": [
    {
      videoId: "tBPPOCPByTE",
      title: "Sing Every Note Perfectly | Pitch Accuracy Drill 🎤",
      channel: "Dr Dan's Voice Essentials",
      why: "Follow-along pitch accuracy drill for hitting every note in tune",
    },
    {
      videoId: "Of_axvJQ22s",
      title: "How to Sing on Pitch - Ear Training for Singers",
      channel: "Madeleine Harvey",
      why: "Ear training for singers: hearing and matching pitches reliably",
    },
  ],
  "voice:breathy-tone": [
    {
      videoId: "FFkhKFCSvg8",
      title: "How to STOP singing BREATHY: close the phonatory gap  🎤",
      channel: "Dr Dan's Voice Essentials",
      why: "Exercises to close the gap between the vocal folds for a clearer tone",
    },
    {
      videoId: "rcAqCyEQUXQ",
      title: "Strengthen a Breathy Head Voice",
      channel: "Madeleine Harvey",
      why: "Strengthening an airy, breathy head voice into a clear one",
    },
  ],
  "voice:short-phrases": [
    {
      videoId: "Wd8tHaAruiw",
      title: "Ep. 62 \"Running Out Of Breath\" - Voice Lessons To The World",
      channel: "New York Vocal Coaching",
      why: "Why singers run out of breath and how to pace air across a phrase",
    },
    {
      videoId: "_3HTdW3GjMM",
      title: "Get Better Breath Control",
      channel: "Madeleine Harvey",
      why: "Breath control exercises for singing longer phrases",
    },
  ],
  "voice:flat-dynamics": [
    {
      videoId: "RVc4biG6-14",
      title: "Messa Di Voce - Vocal Lesson + Vocal Exercise",
      channel: "Jacobs Vocal Academy",
      why: "Messa di voce: swelling and fading a note, the classic dynamics exercise",
    },
    {
      videoId: "dftvtoyMQtA",
      title: "Vocal Development - Crescendo & Decrescendo",
      channel: "NewVoice Studio",
      why: "A short follow-along drill for growing and shrinking the volume on one note.",
    },
  ],
}

export function videosForFinding(findingId: string, instrument: Instrument, isVoice: boolean): Video[] {
  return findingVideos[`${isVoice ? 'voice' : instrument}:${findingId}`] ?? []
}
