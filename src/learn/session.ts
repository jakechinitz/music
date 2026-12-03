import { learningOrder, type Curriculum, type Drill, type Instrument, type Skill } from './curriculum'
import { type SkillStatuses } from './progress'

/**
 * Builds a long practice day (3 hours, 10 hours, or any length) as an ordered
 * list of timed blocks. Two steps: `workItems` produces an endless stream of
 * things worth doing, in order; `buildSession` lays them on the clock and
 * inserts breaks, meals and time off the instrument.
 */

export type BlockKind =
  | 'warmup'
  | 'learn'
  | 'drill'
  | 'consolidate'
  | 'review'
  | 'play'
  | 'hands-off'
  | 'break'
  | 'meal'
  | 'wrap-up'

export interface SessionBlock {
  kind: BlockKind
  title: string
  minutes: number
  detail: string
  /** The skill this block teaches or drills, when there is one. */
  skillId?: string
  /** Whether the block is played on the instrument (and so tires hands and fingertips). */
  handsOn: boolean
}

export interface SessionPlan {
  instrument: Instrument
  totalMinutes: number
  blocks: SessionBlock[]
  /** Skills the session introduces or continues, in the order they come up. */
  skillIds: string[]
}

export const SESSION_PRESETS = [
  { minutes: 180, label: '3 hours' },
  { minutes: 600, label: '10 hours' },
] as const

export const MIN_SESSION_MINUTES = 30
export const MAX_SESSION_MINUTES = 12 * 60

/** Longest stretch of work before a break. Attention and accuracy drop off beyond this. */
const FOCUS_MINUTES = 30
const SHORT_BREAK = 5
const LONG_BREAK = 15
const MEAL_BREAK = 45
const LONG_BREAK_AFTER = 110
const MEAL_AFTER = 210
const HANDS_OFF_MINUTES = 10
/** A new skill is only started if at least this much drilling can follow its lesson. */
const MIN_DRILL_TIME = 10
/** Reviews that are due take the start of a session, but not so many that nothing new gets learned. */
const MOST_DUE_REVIEWS = 4

/**
 * Minutes of playing before a block away from the instrument is scheduled.
 * Steel strings hurt untrained fingertips; pushing on causes blisters that
 * cost days. Piano is gentler, but forearms still need the change.
 */
const HANDS_ON_LIMIT: Record<Instrument, number> = { guitar: 40, piano: 80 }

/** `due` are mastered skills whose review has come round; they are revisited before anything new is started. */
export function buildSession(
  curriculum: Curriculum,
  statuses: SkillStatuses,
  requestedMinutes: number,
  due: Skill[] = [],
): SessionPlan {
  const totalMinutes = Math.round(Math.min(MAX_SESSION_MINUTES, Math.max(MIN_SESSION_MINUTES, requestedMinutes)))
  const { instrument } = curriculum
  const blocks: SessionBlock[] = []
  let work = workItems(curriculum, statuses, due)
  const handsOff = handsOffBlocks(instrument)

  let wrapUpMinutes = totalMinutes >= 90 ? 10 : 5
  const budget = totalMinutes - wrapUpMinutes
  let elapsed = 0
  let sinceBreak = 0
  let sinceLongBreak = 0
  let sinceMeal = 0
  let handsOnRun = 0
  let pending = work.next().value
  /** Skills whose lesson has been placed so far. */
  const taught: Skill[] = []

  const place = (block: SessionBlock) => {
    blocks.push(block)
    const skill = block.kind === 'learn' && curriculum.skills.find((candidate) => candidate.id === block.skillId)
    if (skill) taught.push(skill)
    elapsed += block.minutes
    sinceLongBreak += block.minutes
    sinceMeal += block.minutes
  }

  while (elapsed < budget) {
    const remaining = budget - elapsed
    if (remaining < 4) {
      // Too short for a block of its own: give it to the wrap-up.
      wrapUpMinutes += remaining
      break
    }

    if (pending.kind === 'learn' && remaining < pending.minutes + MIN_DRILL_TIME) {
      // Too late to open a new skill and get any drilling in: finish on review instead.
      work = reviewItems(taught.length > 0 ? taught : curriculum.skills, instrument)
      pending = work.next().value
    }

    const needsHandsOff =
      pending.handsOn && handsOnRun > 0 && handsOnRun + pending.minutes > HANDS_ON_LIMIT[instrument]
    const next = needsHandsOff ? handsOff.next().value : pending

    if (sinceBreak > 0 && sinceBreak + Math.min(next.minutes, remaining) > FOCUS_MINUTES) {
      const rest = chooseBreak({ sinceLongBreak, sinceMeal, remaining })
      if (!rest) {
        // No room for a break and more work after it: end on a longer wrap-up instead.
        wrapUpMinutes += remaining
        break
      }
      place(rest)
      sinceBreak = 0
      if (rest.kind === 'meal') sinceMeal = 0
      if (rest.minutes > SHORT_BREAK) {
        sinceLongBreak = 0
        handsOnRun = 0
      }
      continue
    }

    const block = next.minutes <= remaining ? next : fitToEnd(next, remaining, instrument)
    if (block === pending) pending = work.next().value
    place(block)
    sinceBreak += block.minutes
    handsOnRun = block.handsOn ? handsOnRun + block.minutes : 0
  }

  blocks.push(wrapUp(wrapUpMinutes))

  return { instrument, totalMinutes, blocks, skillIds: taught.map((skill) => skill.id) }
}

export function isRest(block: SessionBlock): boolean {
  return block.kind === 'break' || block.kind === 'meal'
}

/** Minutes of the plan spent working, as opposed to resting. */
export function workMinutes(plan: SessionPlan): number {
  return plan.blocks.filter((block) => !isRest(block)).reduce((sum, block) => sum + block.minutes, 0)
}

function chooseBreak(clock: { sinceLongBreak: number; sinceMeal: number; remaining: number }): SessionBlock | null {
  const { sinceLongBreak, sinceMeal, remaining } = clock
  if (sinceMeal >= MEAL_AFTER && remaining > MEAL_BREAK + 30) {
    return rest('meal', 'Meal break', MEAL_BREAK, 'Eat properly and leave the room. Your hands and your head both come back better.')
  }
  if (sinceLongBreak >= LONG_BREAK_AFTER && remaining > LONG_BREAK + 20) {
    return rest('break', 'Long break', LONG_BREAK, 'Walk around, drink water, stretch wrists, shoulders and neck. No screens with music on them.')
  }
  if (remaining > SHORT_BREAK + 5) {
    return rest('break', 'Short break', SHORT_BREAK, 'Stand up, shake out your hands, look at something far away.')
  }
  return null
}

/** The last block before the wrap-up rarely fits exactly; shorten it or swap in something that works at any length. */
function fitToEnd(block: SessionBlock, minutes: number, instrument: Instrument): SessionBlock {
  return block.handsOn ? freePlay(minutes, instrument) : { ...block, minutes }
}

function rest(kind: 'break' | 'meal', title: string, minutes: number, detail: string): SessionBlock {
  return { kind, title, minutes, detail, handsOn: false }
}

/**
 * Everything worth doing, in order, without regard to the clock: warm up, then
 * for each skill in prerequisite order a lesson followed by its drills, with a
 * consolidation pass after every second skill and time to simply play after
 * every third. When the curriculum runs out it carries on with review.
 */
function* workItems(curriculum: Curriculum, statuses: SkillStatuses, due: Skill[]): Generator<SessionBlock, never> {
  const { instrument } = curriculum
  const order = learningOrder(curriculum)
  const known = order.filter((skill) => statuses[skill.id] === 'mastered')
  const inProgress = order.filter((skill) => statuses[skill.id] === 'learning')
  const notStarted = order.filter((skill) => !statuses[skill.id])

  yield warmUp(instrument, known)

  // Old skills that are due come first, while attention is fresh; they also make a second warm-up.
  for (const skill of due.slice(0, MOST_DUE_REVIEWS)) yield reviewBlock(skill, skill.drills[0])

  const covered: Skill[] = []
  for (const skill of [...inProgress, ...notStarted]) {
    yield {
      kind: 'learn',
      title: skill.title,
      minutes: skill.learnMinutes,
      detail: `Watch or read one lesson for this skill, then work through its steps slowly. ${skill.summary}`,
      skillId: skill.id,
      handsOn: true,
    }
    for (const drill of skill.drills) {
      yield {
        kind: 'drill',
        title: drill.title,
        minutes: sessionDrillMinutes(drill.minutes),
        detail: drill.how,
        skillId: skill.id,
        handsOn: true,
      }
    }

    covered.push(skill)
    if (covered.length % 2 === 0) yield consolidate(covered.slice(-2))
    if (covered.length % 3 === 0) yield freePlay(12, instrument)
  }

  const notDue = known.filter((skill) => !due.includes(skill))
  return yield* reviewItems([...due.slice(MOST_DUE_REVIEWS), ...notDue, ...covered], instrument)
}

/** An endless cycle through the drills of the given skills, with time to simply play mixed in. */
function* reviewItems(skills: Skill[], instrument: Instrument): Generator<SessionBlock, never> {
  for (let round = 0; ; round++) {
    const skill = skills[round % skills.length]
    const drill = skill.drills[Math.floor(round / skills.length) % skill.drills.length]
    yield reviewBlock(skill, drill)
    if (round % 3 === 2) yield freePlay(12, instrument)
  }
}

function reviewBlock(skill: Skill, drill: Drill): SessionBlock {
  return {
    kind: 'review',
    title: drill.title,
    minutes: sessionDrillMinutes(drill.minutes),
    detail: drill.how,
    skillId: skill.id,
    handsOn: true,
  }
}

/** Daily drills are 1–4 minutes; in a long session each gets several times that. */
function sessionDrillMinutes(dailyMinutes: number): number {
  return Math.min(10, Math.max(5, dailyMinutes * 4))
}

function warmUp(instrument: Instrument, known: Skill[]): SessionBlock {
  const familiar = known.slice(-2).map((skill) => skill.drills[0].title)
  const start =
    instrument === 'guitar'
      ? 'Tune up, then loosen your wrists and fingers.'
      : 'Check your bench height and distance, then loosen your wrists and shoulders.'
  const play =
    familiar.length > 0
      ? `Play slowly through something you already know: ${familiar.join(', then ')}.`
      : 'Play a few slow, easy notes just to get the feel of the instrument.'
  return { kind: 'warmup', title: 'Warm up', minutes: 6, detail: `${start} ${play} Nothing fast yet.`, handsOn: true }
}

function consolidate(skills: Skill[]): SessionBlock {
  const names = skills.map((skill) => skill.title).join(' and ')
  return {
    kind: 'consolidate',
    title: 'Consolidate',
    minutes: 8,
    detail: `Without looking anything up, go back over ${names}. Play the main drill of each from memory, then check each skill's "you've got it when" test. Coming back to something after a gap is what makes it stick.`,
    handsOn: true,
  }
}

function freePlay(minutes: number, instrument: Instrument): SessionBlock {
  const what =
    instrument === 'guitar'
      ? 'Play a song, strum a progression you like, or make something up.'
      : 'Play a piece, a song from a chord chart, or make something up.'
  return {
    kind: 'play',
    title: 'Just play',
    minutes,
    detail: `${what} Use what you learned today, do not stop for mistakes, and enjoy it — this is the point of all the drills.`,
    handsOn: true,
  }
}

function wrapUp(minutes: number): SessionBlock {
  return {
    kind: 'wrap-up',
    title: 'Wrap up',
    minutes,
    detail:
      'Play each new thing once more from memory. Mark the skills that now pass their checkpoint as mastered, write down your best scores and tempos, and note what to pick up next time. Tomorrow\'s 5-minute practice will keep today\'s work alive.',
    handsOn: false,
  }
}

/** An endless rotation of useful things to do away from the instrument. */
function* handsOffBlocks(instrument: Instrument): Generator<SessionBlock, never> {
  const why =
    instrument === 'guitar'
      ? 'Your fingertips need time off the strings — pushing through soreness causes blisters that cost days. You keep learning while they recover.'
      : 'Your hands and forearms need a change — tension builds unnoticed in long sessions. You keep learning while they rest.'
  const activities = HANDS_OFF_ACTIVITIES[instrument]

  for (let index = 0; ; index++) {
    const { title, detail } = activities[index % activities.length]
    yield { kind: 'hands-off', title, minutes: HANDS_OFF_MINUTES, detail: `${detail} ${why}`, handsOn: false }
  }
}

const SHARED_HANDS_OFF = [
  {
    title: 'Hands off: clap rhythms',
    detail:
      'Metronome at 70 bpm. Clap quarter notes, then eighths, then sixteenths, counting out loud. Then clap the rhythm of a song you are learning while tapping your foot on the beat.',
  },
  {
    title: 'Hands off: listen closely',
    detail:
      'Put on a song you want to play. Tap the beat, count the bars in each section, and note where the chords change. Hum the lowest note you can hear under each chord.',
  },
  {
    title: 'Hands off: ear training',
    detail:
      'Hum a tune you know and decide for each note whether it goes up, down or repeats, and by a step or a jump. Then sing "do re mi fa so la ti do" up and down from any note.',
  },
  {
    title: 'Hands off: watch ahead',
    detail:
      'Watch or read the lesson for the next skill in your tree without the instrument. Write down three things to try when you pick it back up.',
  },
]

const HANDS_OFF_ACTIVITIES: Record<Instrument, { title: string; detail: string }[]> = {
  guitar: [
    SHARED_HANDS_OFF[0],
    {
      title: 'Hands off: picture the chords',
      detail:
        'Eyes closed, picture every chord you know: which finger, which string, which fret. Say each one out loud, then form the shapes in the air. Mental practice measurably speeds up chord changes.',
    },
    SHARED_HANDS_OFF[1],
    {
      title: 'Hands off: fretboard theory',
      detail:
        'Recite the open strings, then the notes along the 6th and 5th strings up to fret 12. Write out the I, IV, V and vi chords in the keys of G, C, D and A.',
    },
    SHARED_HANDS_OFF[2],
    SHARED_HANDS_OFF[3],
  ],
  piano: [
    SHARED_HANDS_OFF[0],
    {
      title: 'Hands off: read ahead',
      detail:
        'Take the score of your current piece away from the piano. Name the notes of the hardest line, tap its rhythm with both hands on your knees, and mark the fingering.',
    },
    SHARED_HANDS_OFF[1],
    {
      title: 'Hands off: chord theory',
      detail:
        'Spell out loud the major and minor triads on every white key, then the I, IV, V and vi chords in C, G, F and D. Write down the key signatures you know.',
    },
    SHARED_HANDS_OFF[2],
    SHARED_HANDS_OFF[3],
  ],
}
