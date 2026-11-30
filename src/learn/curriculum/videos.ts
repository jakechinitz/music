import type { Video } from '@/shared/ui/VideoList'

/**
 * YouTube lessons for each skill, from teachers beginner communities widely
 * recommend. Each video was found by search and confirmed to exist when added;
 * see `skills/README.md` for the helper used. Keyed by skill id.
 */
export const skillVideos: Record<string, Video[]> = {
  "g-setup": [
    {
      videoId: "MlV6WhM9YhE",
      title: "How to (Really) Hold a Guitar When Playing",
      channel: "JustinGuitar",
      why: "Sitting posture and guitar position, the basics of holding it comfortably",
    },
    {
      videoId: "HfjWaIgRddI",
      title: "How to Tune A Guitar for Beginners (Guitar Basics - Lesson 4)",
      channel: "Andy Guitar",
      why: "Andy Guitar's step-by-step tuning lesson for beginners",
    },
    {
      videoId: "X2EmpWr9vUc",
      title: "How to Tune Your Guitar For Beginners",
      channel: "JustinGuitar",
      why: "Justin's beginner tuning lesson with a tuner",
    },
  ],
  "g-fretting": [
    {
      videoId: "IscDj_-Nr0s",
      title: "Body Posture and Finger Placement Exercise (Guitar Lesson BC-106) Guitar for beginners",
      channel: "JustinGuitar",
      why: "Posture and a finger-placement exercise for clean fretted notes",
    },
    {
      videoId: "VB0vWNqNMbA",
      title: "How to Avoid Finger Pain When Learning Guitar",
      channel: "JustinGuitar",
      why: "Sore fingertips: how hard to press and how to avoid finger pain",
    },
    {
      videoId: "DBNNf4Ri3yc",
      title: "Finger Dexterity Exercise Guitar #1 - Spider Exercises",
      channel: "Lauren Bateman",
      why: "Spider exercise to wake up all four fingers, one finger per fret",
    },
  ],
  "g-first-chords": [
    {
      videoId: "QkrIZBLZEXw",
      title: "How to Play the D Chord on Guitar",
      channel: "JustinGuitar",
      why: "The D chord, finger by finger",
    },
    {
      videoId: "6ny8htqHHuM",
      title: "Beginner Acoustic Guitar Lesson 2 - The A Major Chord",
      channel: "Marty Music",
      why: "The A major chord taught by a second teacher",
    },
    {
      videoId: "9NSoRXC9PJI",
      title: "How to Play the E Chord | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "The E chord and keeping all six strings ringing",
    },
  ],
  "g-strumming-basics": [
    {
      videoId: "n45PDizCRLw",
      title: "Your FIRST Strumming Pattern EVER! | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "First strumming pattern: steady down strums in time while counting",
    },
    {
      videoId: "RPBtKqD6ddQ",
      title: "WHY and HOW? Foot Tapping While Playing | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "Why and how to tap your foot on the beat while strumming",
    },
    {
      videoId: "iXOvC_j_Rz8",
      title: "Rhythm Guitar Lessons for BEGINNERS - How to Count Rhythm on Guitar",
      channel: "Lauren Bateman",
      why: "Counting the beat out loud while strumming, from a second teacher",
    },
  ],
  "g-chord-changes": [
    {
      videoId: "mAgc7hr44WM",
      title: "Get FASTER Chord Changes On Guitar!",
      channel: "JustinGuitar",
      why: "Faster chord changes with the One-Minute Changes drill",
    },
    {
      videoId: "McSfLPmXcLw",
      title: "A, D, and E - Easy Chord Changes Using Anchor Fingers",
      channel: "JustinGuitar",
      why: "Anchor fingers between A, D and E",
    },
    {
      videoId: "VaegrntyEgk",
      title: "Change Chords FASTER on Guitar for Beginners",
      channel: "Andy Guitar",
      why: "Andy Guitar's beginner tips for changing chords faster",
    },
  ],
  "g-more-open-chords": [
    {
      videoId: "lRJ_d3PqPIQ",
      title: "8 Open Chords That You Should Know! | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "Overview of the eight essential open chords, including Em, Am, Dm, G and C",
    },
    {
      videoId: "R_qmvyUDvEc",
      title: "First 7 Chords To Learn on Guitar",
      channel: "Andy Guitar",
      why: "The first open chords to learn, shown slowly with finger placement",
    },
    {
      videoId: "lTPHjzI0mF8",
      title: "The 7 Chords You NEED To Know - Beginner Chords For Acoustic Guitar",
      channel: "Lauren Bateman",
      why: "The core beginner open chords from a third teacher",
    },
  ],
  "g-strum-patterns": [
    {
      videoId: "6LmQCdt_ZhQ",
      title: "The Most Common Strumming Pattern of All Time! Guitar for Beginners",
      channel: "JustinGuitar",
      why: "Justin's 'Old Faithful' pattern, the most common strumming pattern",
    },
    {
      videoId: "aF661jj7QdU",
      title: "Beginner Guitar Strumming: Learn the 'Down Down Up Up' Pattern",
      channel: "Marty Music",
      why: "The 'down down up up' pattern taught step by step",
    },
    {
      videoId: "4bPp3-p0H2k",
      title: "Top 5 Strumming Patterns for Acoustic Guitar (must know!)",
      channel: "Andy Guitar",
      why: "Five common acoustic strumming patterns to try once Old Faithful is solid",
    },
  ],
  "g-first-songs": [
    {
      videoId: "p5Ln39q8cj4",
      title: "Super EASY 3 Chord Songs using A, D, E | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "Three-chord songs using just A, D and E",
    },
    {
      videoId: "1hOYm1iQr3o",
      title: "Beginner Play Along with Three Little Birds by Bob Marley Guitar Lesson Guitar-aoke",
      channel: "JustinGuitar",
      why: "Play along with Three Little Birds: a first whole song with A, D and E",
    },
    {
      videoId: "lr9yxVx-KWc",
      title: "Play 20 guitar songs with 3 EASY chords - E, A and D major",
      channel: "Andy Guitar",
      why: "Twenty songs with E, A and D to pick a first song from",
    },
  ],
  "g-reading-tab": [
    {
      videoId: "9xsG7n4Jalo",
      title: "How to Read Guitar TABs made EASY for Beginners!",
      channel: "JustinGuitar",
      why: "How to read tab: lines are strings, numbers are frets",
    },
    {
      videoId: "E5Kne6ElzI0",
      title: "How to Read Guitar TAB & Chord Boxes (Guitar Basics - Lesson 6)",
      channel: "Andy Guitar",
      why: "Tab and chord boxes in one short lesson",
    },
    {
      videoId: "LlN2yrFQKzY",
      title: "How to Read Guitar Chord Charts",
      channel: "JustinGuitar",
      why: "How to read chord charts: strings, frets, dots, x and o",
    },
  ],
  "g-rhythm-timing": [
    {
      videoId: "sNa44EmrsDc",
      title: "HOW and WHY to Use a Metronome | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "How and why to practise with a metronome",
    },
    {
      videoId: "xkNTYfum2pI",
      title: "Difference Between 8th and 16th Note Strumming - Guitar Lesson Tutorial [QA-001] - JustinGuitar",
      channel: "JustinGuitar",
      why: "The difference between eighth- and sixteenth-note strumming",
    },
    {
      videoId: "YQ9H_tbiRug",
      title: "How To Count Rhythm On Guitar - Guitar Rhythm Basics",
      channel: "Lauren Bateman",
      why: "Counting quarter, eighth and sixteenth notes on guitar",
    },
  ],
  "g-f-chord": [
    {
      videoId: "4cR1sa1_d_8",
      title: "The Easiest F Chord Guitar Lesson You'll Find :)",
      channel: "JustinGuitar",
      why: "Justin's easiest way into the F chord, building up step by step",
    },
    {
      videoId: "yrn3kbBaOMI",
      title: "Beginner Lesson 7 F Major Chord",
      channel: "Marty Music",
      why: "The F major chord taught step by step by a second teacher",
    },
    {
      videoId: "vUNxt5EvXv8",
      title: "Pain Free F Chord for Beginners",
      channel: "Lauren Bateman",
      why: "A pain-free F for beginners, without squeezing",
    },
  ],
  "g-sus-7th-chords": [
    {
      videoId: "otjuDwSMRjk",
      title: "The Ultimate Sus Chords Guide For Beginners :)",
      channel: "JustinGuitar",
      why: "Beginner guide to sus2 and sus4 chords and how to use them",
    },
    {
      videoId: "JBUKxR_y0nA",
      title: "7th Chord Grips & Variations For Beginners Guitar Players",
      channel: "JustinGuitar",
      why: "Open seventh chord grips and variations for beginners",
    },
    {
      videoId: "WOr7gRlWe5o",
      title: "The beauty of Sus2/Sus4 and  Barre Chords! (Music theory ep. 4)",
      channel: "Paul Davids",
      why: "Why sus2 and sus4 sound the way they do (theory; also touches on barre chords)",
    },
  ],
  "g-fingerpicking-basics": [
    {
      videoId: "2WB8otOcz78",
      title: "Finger Style For Beginners. Start Here.",
      channel: "JustinGuitar",
      why: "Where to start with fingerstyle: finger names, hand position, first patterns",
    },
    {
      videoId: "UWY1OnCXPB0",
      title: "2 MUST KNOW Beginner Fingerpicking Patterns",
      channel: "Lauren Bateman",
      why: "Two beginner fingerpicking patterns over open chords",
    },
    {
      videoId: "RY3BllNolnY",
      title: "Beginner Fingerpicking Guitar Lesson - How to play Fingerstyle Guitar For a Beginner",
      channel: "Marty Music",
      why: "A full beginner fingerpicking lesson from a third teacher",
    },
  ],
  "g-barre-chords": [
    {
      videoId: "-uJP2rWbMig",
      title: "E Shape Barre Chord Grip, Major and Minor (Guitar Lesson  IM-111) How to play IF Stage 1",
      channel: "JustinGuitar",
      why: "E-shape barre chords, major and minor",
    },
    {
      videoId: "C7k0CWgI-xI",
      title: "A Shape Major Barre Chords on Guitar (my best tricks and exercises)",
      channel: "JustinGuitar",
      why: "A-shape major barre chords with exercises",
    },
    {
      videoId: "EMerE4R8gW8",
      title: "How To Have Cleaner & Buzz Free Barre Chords - Tips for Beginners!",
      channel: "Lauren Bateman",
      why: "Getting barre chords clean and buzz-free",
    },
  ],
  "g-power-chords-muting": [
    {
      videoId: "DVveuwoVmmY",
      title: "Your Very First Guitar Power Chord Lesson",
      channel: "Marty Music",
      why: "A first power chord lesson: the two-finger shape and moving it",
    },
    {
      videoId: "QJO5vYO4_8I",
      title: "Power Chord Shifts and Palm Mutes (Guitar Lesson BC-192) Guitar for beginners Stage 9",
      channel: "JustinGuitar",
      why: "Shifting power chords and adding palm mutes",
    },
    {
      videoId: "5H7Q6dSxuQc",
      title: "This Is How Rock Guitar Players Palm Mute",
      channel: "JustinGuitar",
      why: "How to palm mute: where the picking hand rests",
    },
  ],
  "g-pentatonic-scale": [
    {
      videoId: "G-X1RemAzks",
      title: "Minor Pentatonic Scale - Stage 7 Guitar Lesson - Guitar For Beginners [BC-176]",
      channel: "JustinGuitar",
      why: "Justin's beginner lesson on the minor pentatonic, pattern 1",
    },
    {
      videoId: "l6ayje1ug_0",
      title: "The MINOR PENTATONIC scale on Guitar Explained",
      channel: "Lauren Bateman",
      why: "The minor pentatonic scale explained by a second teacher",
    },
    {
      videoId: "0zE_VkM8fI8",
      title: "Beginner’s Guide to the Minor Pentatonic Scale: Essential Lesson for Blues Guitar",
      channel: "Marty Music",
      why: "A beginner's guide to the minor pentatonic for blues and rock",
    },
  ],
  "g-capo-and-keys": [
    {
      videoId: "A4mEBSFn-7w",
      title: "All About Guitar Capo | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "What a capo does, how to put it on and how it changes the key",
    },
    {
      videoId: "Ky8uOOfI2tY",
      title: "How to Use a Guitar Capo to Change a Song's Key",
      channel: "JustinGuitar",
      why: "Using a capo to move a song to a key that suits your voice",
    },
    {
      videoId: "B-49h6lZP_w",
      title: "How to use a capo (and why you NEED to get one!)",
      channel: "Andy Guitar",
      why: "A second teacher on using a capo and why every player needs one",
    },
  ],
  "g-major-scale-theory": [
    {
      videoId: "jfDxUUW6o6Y",
      title: "What you need to know: The most important SCALE (Ep. 2 Music Theory)",
      channel: "Paul Davids",
      why: "Paul Davids on the major scale, the most important scale in theory",
    },
    {
      videoId: "q_0X6b_MFGw",
      title: "Understanding Chords in a Key | Guitar for Beginners",
      channel: "JustinGuitar",
      why: "How the chords of a key come from the major scale",
    },
    {
      videoId: "40WtL0Ehe9c",
      title: "The Most Important Piece of Music Theory - Chords of a Key",
      channel: "Marty Music",
      why: "The chords of a key and why they belong together",
    },
  ],
  "g-fingerstyle-patterns": [
    {
      videoId: "m6b371mNkCw",
      title: "The LEGENDARY picking pattern - 'Travis Picking'",
      channel: "Paul Davids",
      why: "Paul Davids on Travis picking, the alternating-thumb pattern",
    },
    {
      videoId: "K2Z3RZc5t-A",
      title: "Basic Fingerstyle - Travis Finger Picking - Folk Guitar Lesson [FO-108]",
      channel: "JustinGuitar",
      why: "Basic Travis picking from Justin's folk course",
    },
    {
      videoId: "wvUG7AyZ4aw",
      title: "How To Travis Pick On Guitar - AWESOME FINGERPICKING PATTERN",
      channel: "Lauren Bateman",
      why: "A step-by-step Travis picking pattern from a third teacher",
    },
  ],
  "g-embellishments": [
    {
      videoId: "7hDdZAjKBjY",
      title: "Hammer-Ons Explained + Exercise For Beginners",
      channel: "JustinGuitar",
      why: "Hammer-ons explained with a beginner exercise",
    },
    {
      videoId: "To7vDfgzSJE",
      title: "Hammer-Ons and Pull-Offs Guitar Lesson",
      channel: "Guitar Compass",
      why: "Hammer-ons and pull-offs with clear technique tips",
    },
    {
      videoId: "xBvqYS9otiQ",
      title: "Beginner Guitar Lesson For Acoustic Embellishments",
      channel: "Marty Music",
      why: "Simple embellishments that bring strummed open chords to life",
    },
  ],
  "g-percussive-strum": [
    {
      videoId: "MP292DdVOKs",
      title: "Here's How You Get A Percussive Strumming on Guitar",
      channel: "JustinGuitar",
      why: "How to get a percussive strum on acoustic guitar",
    },
    {
      videoId: "Vu3lEj16Vus",
      title: "How to Strum and Drum - Percussive Acoustic Guitar Lesson 1",
      channel: "Andy Guitar",
      why: "Strum and drum: basic percussive acoustic grooves",
    },
    {
      videoId: "iQ7pLK4oUEc",
      title: "How to slap strum (percussive muting technique)",
      channel: "Song Notes by David Pots",
      why: "The slap strum (percussive muting technique), step by step",
    },
  ],
  "g-singing-while-playing": [
    {
      videoId: "29w4RyBjugo",
      title: "How To Sing And Play Guitar At The Same Time - 10 Step Method Guitar Lesson Singing Tutorial",
      channel: "JustinGuitar",
      why: "Justin's 10-step method: automate the guitar, then hum, speak, sing",
    },
    {
      videoId: "lOWmdTuUwJY",
      title: "How To Sing and Play Guitar at the Same Time",
      channel: "Marty Music",
      why: "Marty's tips for singing and playing at the same time",
    },
    {
      videoId: "ttSjXUlsuxA",
      title: "Play Guitar & Sing at the Same Time (in 3 Easy Steps)",
      channel: "Tony Polecastro",
      why: "Three steps to singing and playing at the same time",
    },
  ],
  "g-ear-training": [
    {
      videoId: "heaI1aGdYCg",
      title: "Play It By Ear For Beginners :)",
      channel: "JustinGuitar",
      why: "Justin's introduction to playing by ear for beginners",
    },
    {
      videoId: "8Ldj9PLhI1I",
      title: "How To Figure Out The KEY Of A Song by EAR On Guitar | GUITAR EAR TRAINING",
      channel: "Samjamguitar",
      why: "Finding the key of a song by ear on guitar",
    },
    {
      videoId: "kmAK4tRmLec",
      title: "Find The Chords To Any Song On Guitar In 3 Steps (Without Tabs or Sheet Music)",
      channel: "Andrew Clarke",
      why: "A three-step method to find a song's chords by ear, without tabs",
    },
  ],
  "g-performance": [
    {
      videoId: "0X99ZZhdsQY",
      title: "My Best Tips On How to Memorize Songs on Guitar",
      channel: "JustinGuitar",
      why: "Tips for memorising whole songs so you can play them without a chart",
    },
    {
      videoId: "WcH0kyEcYtk",
      title: "How To Overcome Stage Fright (For Guitar Players)",
      channel: "HowToPracticeGuitar",
      why: "Overcoming stage fright and playing for other people",
    },
  ],
  "g-reading-notation": [
    {
      videoId: "K7m91m6yK74",
      title: "How To Read Guitar Notation (Part 1)",
      channel: "Rainy Day Studio",
      why: "Guitar-specific intro to standard notation: the staff and the notes on the neck",
    },
    {
      videoId: "_JH8Hnt2Cgg",
      title: "How To Read Guitar Notation (Part 2)",
      channel: "Rainy Day Studio",
      why: "Part 2 of the same series, continuing the notes and rhythms",
    },
    {
      videoId: "IZU3BZBRq2A",
      title: "How to Practice Sight-Reading on Guitar (methods and tips)",
      channel: "Classical Guitar Shed",
      why: "How to practise sight-reading slowly and steadily",
    },
  ],
  "p-setup": [
    {
      videoId: "BmTcXlfT1OE",
      title: "What Is Proper Piano Posture? Tips for Hand, Arm, and Seat Position",
      channel: "Hoffman Academy",
      why: "Bench height and distance, arm and hand shape, explained step by step",
    },
    {
      videoId: "QBH6IpRkVDs",
      title: "How To Play Piano for Beginners, Lesson 1 || The Piano Keyboard",
      channel: "Bill Hilton",
      why: "Black-key groups, finding C and F, and naming every white key",
    },
    {
      videoId: "r8G_0z-AzaY",
      title: "Piano Keyboard Layout and Key Names - A Lesson For Beginners. Learn to Play Piano Lesson 3",
      channel: "Piano Lessons On The Web",
      why: "Keyboard layout and key names for absolute beginners, at a gentle pace",
    },
  ],
  "p-five-finger": [
    {
      videoId: "U4mU0uu-0Aw",
      title: "Good Hand Placement Is A GAME CHANGER For Beginners | Easy Lesson",
      channel: "Piano From Scratch",
      why: "Placing one finger per key and keeping a relaxed, curved hand in position",
    },
    {
      videoId: "g4G8VQ194sc",
      title: "Piano Exercises For Beginners (Speed, Dexterity, Hand Independence, Control)",
      channel: "Pianote",
      why: "Simple five-finger exercises for control and evenness",
    },
    {
      videoId: "NDe9tdHeS1U",
      title: "How to Play \"Ode to Joy\" on Piano | Piano Lesson",
      channel: "Hoffman Academy",
      why: "Follow-along lesson for Ode to Joy, a classic first melody in one hand position",
    },
  ],
  "p-left-hand": [
    {
      videoId: "AA3tWCZ7hIM",
      title: "\"Melody for Left Hand\" | Piano Lesson",
      channel: "Hoffman Academy",
      why: "A beginner tune played by the left hand alone, taught note by note",
    },
    {
      videoId: "f9JI_5y0K68",
      title: "How To Play Piano for Beginners, Lesson 4 || The Left Hand And The Scale Of C Major",
      channel: "Bill Hilton",
      why: "Brings the left hand in, reads its notes and plays C major with it",
    },
    {
      videoId: "pD-9F1r3uMQ",
      title: "5 Easy Piano Exercises for a Strong Left Hand",
      channel: "Learn Piano with Emma Blair",
      why: "Five easy exercises to strengthen and coordinate a weak left hand",
    },
  ],
  "p-rhythm-basics": [
    {
      videoId: "yFAcDynQdeQ",
      title: "Understanding Rhythm (Beginner Piano Theory)",
      channel: "Pianote",
      why: "Note values, beats and time signatures for beginners",
    },
    {
      videoId: "wPWo3h0kDHU",
      title: "How Do You Count the Beat in Music?",
      channel: "Hoffman Academy",
      why: "Feeling the beat and counting it out loud",
    },
    {
      videoId: "fOjpTnNbZ6k",
      title: "How to Count Basic Rhythms PERFECT Using This Simple Method",
      channel: "Piano Lessons On The Web",
      why: "A simple counting method for quarter, half, whole and eighth notes",
    },
  ],
  "p-reading-notes": [
    {
      videoId: "g6CX4FqV1R8",
      title: "The Grand Staff Explained: Notes, Names, & Piano Tips",
      channel: "Hoffman Academy",
      why: "How the treble and bass staves join around middle C",
    },
    {
      videoId: "PyOKefHURsg",
      title: "How to Read Notes The EASY Way You Weren’t Taught",
      channel: "Pianote",
      why: "Reading by landmark notes and intervals instead of counting lines",
    },
    {
      videoId: "3BULT0-joT0",
      title: "How To Play Piano for Beginners, Lesson 2 || Starting to Read Music",
      channel: "Bill Hilton",
      why: "First steps reading the staff, from a long-running beginner course",
    },
  ],
  "p-hands-together": [
    {
      videoId: "pMUtpwe9iec",
      title: "Play The Piano With Both Hands (A Beginner's Guide)",
      channel: "Pianote",
      why: "A beginner's method for putting the hands together slowly",
    },
    {
      videoId: "VXD0p_g_UTg",
      title: "Play with 2 Hands on Piano (Practice these 10 Easy Exercises)",
      channel: "Learn Piano with Jazer Lee",
      why: "Ten graded two-hand exercises, from held notes upwards",
    },
    {
      videoId: "wSpSXP8_mfY",
      title: "How to Play \"Ode to Joy\" Hands Together on Piano | Piano Lesson",
      channel: "Hoffman Academy",
      why: "Follow-along: combining both hands on Ode to Joy, bar by bar",
    },
  ],
  "p-c-major-scale": [
    {
      videoId: "zwJcGlW7Gy4",
      title: "How to Play a C Major One-octave Scale on Piano",
      channel: "Hoffman Academy",
      why: "One-octave C major scale in each hand, with the thumb-under fingering",
    },
    {
      videoId: "lJPqIXrbt_o",
      title: "Play The Piano FASTER! Master The Thumb Tuck",
      channel: "Pianote",
      why: "Focused practice on the thumb tuck that makes scales smooth",
    },
    {
      videoId: "jmoJMHml0pc",
      title: "The Basics of Piano Finger Crosses You Need to Know",
      channel: "Piano Lessons On The Web",
      why: "How finger crossings work, thumb under and finger over",
    },
  ],
  "p-basic-chords": [
    {
      videoId: "2mPS-2guHVo",
      title: "Piano Chords for Beginners (Play Any Chord)",
      channel: "Pianote",
      why: "Building any major or minor chord by counting half steps",
    },
    {
      videoId: "USoXc3p3ZW0",
      title: "Piano Chords: Major & Minor",
      channel: "PianoPig",
      why: "Short, clear major and minor chord formulas on the keyboard",
    },
    {
      videoId: "gmvwZRwn-j0",
      title: "Piano chords for beginners: learn four chords to play hundreds of songs",
      channel: "Bill Hilton",
      why: "The C-G-Am-F progression and how to play songs with it",
    },
  ],
  "p-chord-inversions": [
    {
      videoId: "Xuuq8DtUy_g",
      title: "Piano Chord Inversions",
      channel: "Pianote",
      why: "What root position, first and second inversion are, and how to play them",
    },
    {
      videoId: "C6epwdGlVXs",
      title: "Chord voicings and inversions explained on the piano",
      channel: "Bill Hilton",
      why: "Inversions and voicings explained with why you would choose each",
    },
    {
      videoId: "WjG9VZY-iTg",
      title: "The Secret to Beautiful Piano Chord Progressions (Chord Inversions)",
      channel: "Pianote",
      why: "Using inversions to move smoothly between chords in a progression",
    },
  ],
  "p-lh-patterns": [
    {
      videoId: "suriVc4lBTo",
      title: "Left Hand Accompaniment 101 (Beginner Piano Lesson)",
      channel: "Pianote",
      why: "Beginner left-hand accompaniment patterns from block chords upwards",
    },
    {
      videoId: "QOMh4SLH-vY",
      title: "Three Left Hand Patterns You Need To Know || Piano Questions Answered",
      channel: "Bill Hilton",
      why: "Three essential left-hand patterns including broken chords and root-fifth",
    },
    {
      videoId: "Al-T87EcLs4",
      title: "Why Alberti Bass Feels So Hard (and How to Fix It)",
      channel: "The Piano Prof | Kate Boyd",
      why: "Alberti bass: why it feels hard and how to play it relaxed",
    },
  ],
  "p-more-scales": [
    {
      videoId: "vIuzrV1dwPs",
      title: "How To Play Any Major Scale On The Piano",
      channel: "Pianote",
      why: "The whole-whole-half formula for building any major scale",
    },
    {
      videoId: "ECK4annPJjA",
      title: "G Major Piano Scale & Arpeggio",
      channel: "Hoffman Academy",
      why: "G major scale with its F sharp, hands separately, from a beginner series",
    },
    {
      videoId: "c6-Qev-fNOc",
      title: "F Major Scale on piano - Right Hand, Left Hand, Both Hands Together // 1 Octave tutorial",
      channel: "Piano From Scratch",
      why: "F major scale and its right-hand fourth-finger B flat fingering",
    },
  ],
  "p-dynamics-articulation": [
    {
      videoId: "IZH8r4tUWxI",
      title: "Dynamics in Music | Piano Lesson",
      channel: "Hoffman Academy",
      why: "Dynamic markings and how to play loud and soft",
    },
    {
      videoId: "sfty1bjShBI",
      title: "How to Play Legato & Staccato on the Piano | Technique Tuesday Tutorial",
      channel: "PianoTips",
      why: "The touch for legato and staccato, demonstrated",
    },
    {
      videoId: "9VKRnY8kZts",
      title: "The Hand Volume Problem Every Pianist Faces",
      channel: "Learn Piano with Jazer Lee",
      why: "Balancing the hands so the melody sits above the accompaniment",
    },
  ],
  "p-first-pieces": [
    {
      videoId: "1JVtPB8VJXE",
      title: "How To Play Piano for Beginners, Lesson 5 || Learning a Piece",
      channel: "Bill Hilton",
      why: "A beginner's step-by-step process for learning a whole piece",
    },
    {
      videoId: "3pdFYAGJk1o",
      title: "The BEST Way to Learn a New Piano Piece QUICKLY: This Will SAVE YOU TIME!",
      channel: "The Piano Prof | Kate Boyd",
      why: "How to scan, chunk and practise a new piece efficiently",
    },
    {
      videoId: "HxPZQK8RlR0",
      title: "3 Classical Pieces That Are Perfect For Beginners (Piano Lesson)",
      channel: "Pianote",
      why: "Three classical pieces suited to beginners, with how to approach them",
    },
  ],
  "p-pedal": [
    {
      videoId: "J2JjkRpi35Y",
      title: "Sound Instantly Better On The Piano (Sustain Pedal)",
      channel: "Pianote",
      why: "The basic sustain-pedal change for beginners",
    },
    {
      videoId: "5MqUgAkMMyY",
      title: "Using your piano's sustain pedal",
      channel: "Bill Hilton",
      why: "Legato (syncopated) pedalling and changing on each chord",
    },
    {
      videoId: "ilj5wtiZoXA",
      title: "The EASIEST Way To Master PEDALING Basics At The Piano - Josh Wright Piano TV",
      channel: "Josh Wright",
      why: "A simple drill for clean, well-timed pedal changes",
    },
  ],
  "p-lead-sheets": [
    {
      videoId: "SpcuwdG88sU",
      title: "Leadsheet 101 | The Easiest Way To Read Music",
      channel: "Pianote",
      why: "What a lead sheet is and how to read melody plus chord symbols",
    },
    {
      videoId: "Eaue7NmQUk0",
      title: "How To Sound Like A Piano Pro - Create GREAT Performances From Melody And Chords || Part 1 of 3",
      channel: "Bill Hilton",
      why: "Turning a melody and chords into a full performance, step by step",
    },
    {
      videoId: "fvned4rxkpE",
      title: "Simple Step-by-Step Guide for Learning Lead Sheets | Ultimate Roadmap to Piano Chords (7/7)",
      channel: "Piano Roadmap",
      why: "A graded method for learning songs from lead sheets",
    },
  ],
  "p-arpeggios": [
    {
      videoId: "RJ2PcjpHta4",
      title: "How to Play Arpeggios on Piano: The Basics",
      channel: "Piano Lessons On The Web",
      why: "Arpeggio fingering and thumb crossing, explained from the start",
    },
    {
      videoId: "a8A_Qwlj9TQ",
      title: "How to Play Arpeggios for Beginners (Piano Technique, 2 Octaves)",
      channel: "pianoTV",
      why: "Two-octave arpeggios for beginners, hand by hand",
    },
    {
      videoId: "9QUnl-HeZ0c",
      title: "Arpeggios Piano Lesson - Josh Wright Piano TV",
      channel: "Josh Wright",
      why: "Moving the arm and wrist so arpeggios stay relaxed and even",
    },
  ],
  "p-seventh-chords": [
    {
      videoId: "InBCuYsqnxk",
      title: "Piano Chords: Major 7ths, Minor 7ths & Dominant 7ths",
      channel: "PianoPig",
      why: "Major 7, minor 7 and dominant 7 chords built and compared",
    },
    {
      videoId: "AKSMzmjCTN8",
      title: "Understanding 7th Chords On The Piano",
      channel: "Pianote",
      why: "Short beginner explanation of 7th chords and how they sound",
    },
    {
      videoId: "2XsoAANU1AI",
      title: "Shell chords for jazz piano left hand",
      channel: "Bill Hilton",
      why: "Left-hand shell voicings (root plus 3rd or 7th)",
    },
  ],
  "p-sight-reading": [
    {
      videoId: "JuLU6T7ozBw",
      title: "Want To Master Sightreading? Use This Simple Strategy - Josh Wright Piano TV",
      channel: "Josh Wright",
      why: "A simple daily strategy for improving sight-reading",
    },
    {
      videoId: "a30fiKOJCCw",
      title: "7 Ways to Improve Your Sight-Reading",
      channel: "Nahre Sol",
      why: "Seven practical sight-reading habits: scan, keep going, read ahead",
    },
    {
      videoId: "mysy4D23RfU",
      title: "Sightreading Like a Pro: The Beginner's Roadmap",
      channel: "Learn Piano with Jazer Lee",
      why: "A beginner's roadmap: easy material, steady pulse, reading by pattern",
    },
  ],
  "p-hand-independence": [
    {
      videoId: "aUbDQEPh_5g",
      title: "Hand Independence Exercises For Beginners",
      channel: "Pianote",
      why: "Beginner exercises where each hand does something different",
    },
    {
      videoId: "QsmoO4sSSLE",
      title: "Piano Hand Independence: A New Way To Get Hands Working Together",
      channel: "Bill Hilton",
      why: "Making one hand automatic and layering the other over it",
    },
    {
      videoId: "OXZsZIEWlbA",
      title: "Try This Polyrhythm Challenge (3 Against 2 Made Easy) | Coordination Exercise",
      channel: "Learn Piano with Jazer Lee",
      why: "A step-by-step two-against-three coordination drill",
    },
  ],
  "p-ear-playing": [
    {
      videoId: "bKFRBmG0aTQ",
      title: "Play Any Song By Ear in 3 Simple Steps (Piano Lesson)",
      channel: "Pianote",
      why: "Find the key, the melody and the chords of a song by ear",
    },
    {
      videoId: "vVI2a1_1Cn0",
      title: "Piano by Ear Doesn't Require Perfect Pitch",
      channel: "Learn Piano with Jazer Lee",
      why: "Playing by ear using intervals and the I-IV-V-vi chords, no perfect pitch needed",
    },
  ],
  "p-sing-and-play": [
    {
      videoId: "otVkPdcXWm0",
      title: "How To Sing And Play The Piano At The Same Time",
      channel: "Pianote",
      why: "Practical steps for singing and playing at the same time",
    },
    {
      videoId: "YDjiwnRcxxY",
      title: "HOW TO PLAY PIANO AND SING - Accompany yourself on the Piano (for beginners)",
      channel: "Bitesize Piano",
      why: "Accompanying your own voice with simple chords, for beginners",
    },
    {
      videoId: "eCsKg8i1Ru8",
      title: "Piano For Singers (How To Accompany Yourself)",
      channel: "Pianote",
      why: "Simple accompaniment patterns that support a singer instead of doubling the tune",
    },
  ],
  "p-repertoire": [
    {
      videoId: "i1r1N3kav4g",
      title: "There are Different Levels of Memorization",
      channel: "Nahre Sol",
      why: "Memorising in several ways: aural, visual, harmonic and structural",
    },
    {
      videoId: "gWz51FW1sus",
      title: "How To Learn Pieces Once & Never Forget Them | Piano Lesson",
      channel: "Learn Piano with Jazer Lee",
      why: "Keeping pieces in your fingers long after you learn them",
    },
    {
      videoId: "uNvhb6CYx6g",
      title: "A LARGE Repertoire - How Can You Maintain and Prepare? Josh Wright Piano TV",
      channel: "Josh Wright",
      why: "Maintaining a list of pieces you can perform at any time",
    },
  ],
}

export function videosFor(skillId: string): Video[] {
  return skillVideos[skillId] ?? []
}
