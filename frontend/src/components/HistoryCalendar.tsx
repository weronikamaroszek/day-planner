import { dateKey } from '../planner/dates'
import { prettyDate } from '../planner/dates'

export function HistoryCalendar({
  month,
  planDates,
  selectedDate,
  todayKey,
  onMonthChange,
  onSelect,
}: {
  month: string
  planDates: string[]
  selectedDate?: string
  todayKey: string
  onMonthChange: (month: string) => void
  onSelect: (date: string) => void
}) {
  const [year, monthNumber] = month.split('-').map(Number)
  const firstDay = new Date(year, monthNumber - 1, 1)
  const offset = (firstDay.getDay() + 6) % 7
  const dayCount = new Date(year, monthNumber, 0).getDate()
  const savedDates = new Set(planDates)
  const changeMonth = (step: number) =>
    onMonthChange(dateKey(new Date(year, monthNumber - 1 + step, 1)).slice(0, 7))
  return (
    <div className="history-list history-calendar" aria-label="Saved plans calendar">
      <div className="calendar-toolbar">
        <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}>
          &lsaquo;
        </button>
        <input
          type="month"
          aria-label="Choose history month"
          value={month}
          onInput={(event) => {
            if (/^\d{4}-\d{2}$/.test(event.currentTarget.value))
              onMonthChange(event.currentTarget.value)
          }}
        />
        <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}>
          &rsaquo;
        </button>
      </div>
      <div className="calendar-grid">
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => (
          <span className="calendar-weekday" key={day}>
            {day}
          </span>
        ))}
        {Array.from({ length: offset }, (_, index) => (
          <span key={'blank-' + index} aria-hidden="true" />
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const key = dateKey(new Date(year, monthNumber - 1, index + 1))
          const saved = savedDates.has(key)
          return (
            <button
              type="button"
              key={key}
              className={
                'calendar-day' +
                (saved ? ' has-plan' : '') +
                (selectedDate === key ? ' selected' : '')
              }
              disabled={!saved}
              aria-pressed={selectedDate === key}
              aria-current={key === todayKey ? 'date' : undefined}
              aria-label={
                prettyDate(new Date(year, monthNumber - 1, index + 1), {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                }) + (saved ? ', saved plan' : ', no saved plan')
              }
              onClick={() => onSelect(key)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
      <p className="calendar-legend">
        <span aria-hidden="true" />
        Days with a saved plan
      </p>
    </div>
  )
}
