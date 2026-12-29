import { DATE_FORMAT, fromKey } from '../utils/date';
import { scoreForDay } from '../utils/productivity';

const toneOf = (score) => (score == null ? '' : score >= 70 ? ' is-good' : score >= 40 ? ' is-fair' : ' is-low');

/** Three days either side of today; tapping one shows that day's tasks. */
export default function WeekStrip({ data, today, value, onChange }) {
  const days = Array.from({ length: 7 }, (_, i) => fromKey(today).add(i - 3, 'day'));
  return (
    <div className="myday-week" role="group" aria-label="Choose a day">
      {days.map((d) => {
        const key = d.format(DATE_FORMAT);
        const planned = data.tasks.filter((t) => t.date === key).length;
        const score = key > today ? null : scoreForDay(data.tasks, data.reports, key);
        return (
          <button
            key={key}
            type="button"
            className={`myday-week-day${key === value ? ' is-selected' : ''}${key === today ? ' is-today' : ''}`}
            aria-pressed={key === value}
            aria-label={`${d.format('dddd D MMMM')}, ${planned} tasks`}
            onClick={() => onChange(key)}
          >
            <small>{key === today ? 'Today' : d.format('ddd')}</small>
            <b>{d.format('D')}</b>
            <i className={`myday-week-dot${toneOf(score)}${planned && score == null ? ' is-planned' : ''}`} />
          </button>
        );
      })}
    </div>
  );
}
