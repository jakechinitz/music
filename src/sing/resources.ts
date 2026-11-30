/**
 * Recommended reading and watching for singers. Every link here was checked
 * when it was added; add new ones only after opening them yourself.
 */
export interface Resource {
  title: string
  url: string
  source: string
  kind: 'video' | 'course' | 'article' | 'book' | 'tool'
  /** Why it is worth the time, in one line. */
  why: string
}

export interface ResourceTopic {
  id: string
  title: string
  resources: Resource[]
}

/** Good places to start, whatever you are working on. */
export const startingPoints: Resource[] = [
  {
    title: 'SingWise articles',
    url: 'https://www.singwise.com/articles',
    source: 'SingWise',
    kind: 'article',
    why: 'Free in-depth technique library by a voice teacher.',
  },
  {
    title: 'How To Sing! 25 Easy Steps To Become a Better Singer',
    url: 'https://www.30daysinger.com/how-to-sing',
    source: '30 Day Singer',
    kind: 'article',
    why: 'Broad beginner overview from a popular lesson platform.',
  },
  {
    title: 'SOVT Exercises',
    url: 'https://www.voicescienceworks.org/sovt-exercises.html',
    source: 'VoiceScienceWorks',
    kind: 'article',
    why: 'Science-based reference for warm-ups and voice function.',
  },
  {
    title: 'Singing Carrots',
    url: 'https://www.singingcarrots.com/',
    source: 'Singing Carrots',
    kind: 'tool',
    why: 'Free browser pitch and range tools giving the feedback self-learners lack.',
  },
  {
    title: 'Tips for Practicing Singing: A Practical Guide to Vocal Development',
    url: 'https://www.singwise.com/articles/tips-for-practicing-singing-a-practical-guide-to-vocal-development',
    source: 'SingWise',
    kind: 'article',
    why: 'How to structure practice sessions.',
  },
]

/** Resources by topic, in the order a beginner usually needs them. */
export const topics: ResourceTopic[] = [
  {
    id: 's-warmups',
    title: 'Warming up',
    resources: [
      {
        title: 'SOVT Exercises',
        url: 'https://www.voicescienceworks.org/sovt-exercises.html',
        source: 'VoiceScienceWorks',
        kind: 'article',
        why: 'What semi-occluded exercises are (lip trills, straws, etc.) and why they work.',
      },
      {
        title: 'Straw Phonation',
        url: 'https://www.voicescienceworks.org/straw-phonation.html',
        source: 'VoiceScienceWorks',
        kind: 'article',
        why: 'How to do straw phonation and choose a straw.',
      },
      {
        title: 'How to warm up before singing: easy vocal warm ups for beginners',
        url: 'https://singingcarrots.com/blog/how-to-warm-up-before-singing-easy-vocal-warm-ups-for-beginners/',
        source: 'Singing Carrots',
        kind: 'article',
        why: 'Beginner warm-up routine including lip trills.',
      },
    ],
  },
  {
    id: 's-breath',
    title: 'Breath support',
    resources: [
      {
        title: 'Correct Breathing and "Support" for Singing',
        url: 'https://www.singwise.com/articles/correct-breathing-and-support-for-singing',
        source: 'SingWise',
        kind: 'article',
        why: 'Detailed, teacher-written guide to breathing and support.',
      },
      {
        title: "Breath Management ('Support' of the Singing Voice)",
        url: 'https://www.singwise.com/articles/breath-management-support-of-the-singing-voice',
        source: 'SingWise',
        kind: 'article',
        why: "Explains appoggio as slowing the diaphragm's ascent, with exercises.",
      },
      {
        title: 'How to Train Your Singing Voice with Breathing, Pitch, and Vocal Style Exercises',
        url: 'https://online.berklee.edu/takenote/singing-lessons-to-develop-your-sound-and-style/',
        source: 'Berklee Online',
        kind: 'article',
        why: 'Shorter beginner-level overview with exercises.',
      },
    ],
  },
  {
    id: 's-pitch-matching',
    title: 'Singing in tune',
    resources: [
      {
        title: 'Pitch Matching for Beginning Singers',
        url: 'https://www.30daysinger.com/blog/pitch-matching-for-beginning-singers',
        source: '30 Day Singer',
        kind: 'article',
        why: 'Play a note, sing it back, check with a tuner; 5-10 minutes daily.',
      },
      {
        title: "How to tell if you're singing in tune using free websites + apps",
        url: 'https://www.30daysinger.com/blog/how-to-tell-if-you-re-singing-in-tune-using-free-websites-apps-to-improve-your-pitch-accuracy',
        source: '30 Day Singer',
        kind: 'article',
        why: 'Roundup of free pitch-feedback tools.',
      },
      {
        title: 'Singing Carrots interactive exercises',
        url: 'https://singingcarrots.com/exercises',
        source: 'Singing Carrots',
        kind: 'tool',
        why: 'Browser-based pitch exercises with real-time pitch display.',
      },
    ],
  },
  {
    id: 's-range',
    title: 'Range and voice type',
    resources: [
      {
        title: 'Vocal Range Explained: How to Identify Your Vocal Range',
        url: 'https://www.masterclass.com/articles/vocal-range',
        source: 'MasterClass',
        kind: 'article',
        why: 'How to find lowest/highest notes and what the voice types are.',
      },
      {
        title: 'Determining Your Voice Type',
        url: 'https://www.interlochen.org/online/determining-your-voice-type',
        source: 'Interlochen',
        kind: 'video',
        why: 'Short guided voice-type test from a music school.',
      },
      {
        title: 'Singing Carrots',
        url: 'https://www.singingcarrots.com/',
        source: 'Singing Carrots',
        kind: 'tool',
        why: 'Browser vocal range test plus database of songs by range.',
      },
    ],
  },
  {
    id: 's-registers',
    title: 'Chest, head and mixed voice',
    resources: [
      {
        title: 'Chest Voice, Head Voice, and Mixed Voice',
        url: 'https://www.30daysinger.com/tutorial/your-first-singing-lesson-with-abram/3',
        source: '30 Day Singer',
        kind: 'video',
        why: 'Beginner video lesson demonstrating the three registers.',
      },
      {
        title: 'Head voice vs chest voice: what they are and how to use both',
        url: 'https://singingcarrots.com/blog/head-voice-vs-chest-voice-what-they-are-and-how-to-use-both/',
        source: 'Singing Carrots',
        kind: 'article',
        why: 'Plain-language explanation for beginners.',
      },
      {
        title: 'Singing in the Upper Range',
        url: 'https://www.singwise.com/articles/singing-in-the-upper-range',
        source: 'SingWise',
        kind: 'article',
        why: 'In-depth treatment of register transitions and high notes.',
      },
    ],
  },
  {
    id: 's-vibrato',
    title: 'Vibrato',
    resources: [
      {
        title: 'Vibrato: What It Is and How to Develop It',
        url: 'https://www.singwise.com/articles/vibrato-what-it-is-and-how-to-develop-it',
        source: 'SingWise',
        kind: 'article',
        why: 'Vibrato as a result of good technique, not something to force.',
      },
    ],
  },
  {
    id: 's-resonance-tone',
    title: 'Tone and resonance',
    resources: [
      {
        title: 'Resonance',
        url: 'https://www.voicescienceworks.org/resonance.html',
        source: 'VoiceScienceWorks',
        kind: 'article',
        why: 'Accessible science of resonance and vowel shaping.',
      },
      {
        title: 'Good Tone Production for Singing',
        url: 'https://www.singwise.com/articles/good-tone-production-for-singing',
        source: 'SingWise',
        kind: 'article',
        why: 'Practical guide to tone, vowels and placement.',
      },
      {
        title: 'Harmonics Vs. Formants',
        url: 'https://www.voicescienceworks.org/harmonics-vs-formants.html',
        source: 'VoiceScienceWorks',
        kind: 'article',
        why: 'Explains twang/brightness in terms of formants.',
      },
    ],
  },
  {
    id: 's-vocal-health',
    title: 'Looking after your voice',
    resources: [
      {
        title: 'Taking Care of Your Voice',
        url: 'https://www.nidcd.nih.gov/health/taking-care-your-voice',
        source: 'NIDCD (NIH)',
        kind: 'article',
        why: 'Authoritative voice-care guidance and warning signs.',
      },
      {
        title: 'Tips for Caring for Your Voice',
        url: 'https://www.mountsinai.org/locations/grabscheid-voice-swallowing-center/our-services/professional-performance-voice-care/tips',
        source: 'Mount Sinai',
        kind: 'article',
        why: 'Performer-oriented tips: rest, sleep, drying medications.',
      },
      {
        title: 'Preserve your voice through the years: 10 tips',
        url: 'https://health.clevelandclinic.org/preserve-your-voice-through-the-years-10-tips/',
        source: 'Cleveland Clinic',
        kind: 'article',
        why: 'Concise general vocal hygiene list.',
      },
    ],
  },
]

/** What singing teachers and learner communities broadly agree on. */
export const consensus: string[] = [
  "A teacher who can hear you and give direct feedback is the community's strongest recommendation; self-learners should record themselves and use pitch-feedback tools to substitute.",
  'Default warm-ups are gentle semi-occluded (SOVT) exercises: lip trills, humming, straw phonation and sirens/pitch glides.',
  'Pitch matching comes first: play a reference note, sing it back, check with a tuner or pitch monitor (headphones on); 5-10 minutes a day.',
  'Breath work is about managing a slow, steady exhale (appoggio), not pushing more air; more pressure on high notes causes strain.',
  'Find your comfortable range and choose or transpose songs to fit it; exact voice-type labels matter little for beginners.',
  'Register terms (chest, head, mix, falsetto) are used inconsistently across sources; teach them as sensations and smooth the transition gradually with glides rather than forcing chest voice up.',
  'Vibrato and advanced resonance/twang are late skills that emerge from good breath management and relaxed production; do not force them.',
  'Vocal health basics: hydrate, rest the voice, avoid shouting and throat clearing, stop when it hurts, and see a clinician for persistent hoarseness.',
  'Short, frequent sessions beat long ones; the voice tires faster than fingers do.',
]
