import { practiceCalendar, type PracticeDays } from './progress'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** The last five weeks, one square per day, filled in on days with practice. */
export function PracticeCalendar({ days, today }: { days: PracticeDays; today: string }) {
  const weeks = practiceCalendar(days, today)
  return (
    <div className="learn-calendar" role="img" aria-label="Practice in the last five weeks">
      {WEEKDAYS.map((weekday, index) => (
        <span key={index} className="learn-calendar__weekday">
          {weekday}
        </span>
      ))}
      {weeks.flat().map((cell) => (
        <span
          key={cell.day}
          title={`${cell.day}: ${cell.minutes} min`}
          className={[
            'learn-calendar__day',
            cell.practised && 'learn-calendar__day--practised',
            cell.isToday && 'learn-calendar__day--today',
            cell.isFuture && 'learn-calendar__day--future',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      ))}
    </div>
  )
}
