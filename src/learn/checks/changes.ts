import { heardChords } from './hearing'
import { unheard, type CheckKind } from './types'

export const changes: CheckKind<'changes'> = {
  kind: 'changes',
  brief: ({ chords: [first, second], perMinute }) => ({
    title: `One-minute changes: ${first} and ${second}`,
    how: `Strum ${first} once, change, strum ${second} once, change back, and keep going for one minute, as fast as you can while every strum is still a real chord.`,
    target: `${perMinute} changes in a minute`,
    seconds: 60,
  }),
  judge(signal, check) {
    const heard = heardChords(signal, check.chords)
    if (heard.length < 2) return unheard(`of ${check.chords[0]} and ${check.chords[1]}`)
    const count = heard.length - 1
    const passed = count >= check.perMinute
    return {
      passed,
      results: [{ label: 'Changes in a minute', value: String(count), target: `${check.perMinute} or more`, ok: passed }],
      advice: passed
        ? count >= check.perMinute * 2
          ? 'That change is fluent. It will hold up at full speed in a song.'
          : 'That change is ready for songs. Sixty a minute is where it stops needing thought.'
        : `${check.perMinute - count} short. Do this as a one-minute drill every day and write the number down; it climbs faster than you expect.`,
    }
  },
}
