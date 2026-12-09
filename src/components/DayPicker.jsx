import { addDays, isSameDay, toDateKey } from "../lib/wod.js";

const formatDay = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

export default function DayPicker({ date, today, onChange }) {
  const viewingToday = isSameDay(date, today);

  return (
    <nav className="day-picker" aria-label="Choose a day">
      <button
        type="button"
        className="icon-btn"
        onClick={() => onChange(addDays(date, -1))}
        aria-label="Previous day"
      >
        ‹
      </button>

      <div className="day-label">
        <span className="day-eyebrow">{viewingToday ? "Today" : "Viewing"}</span>
        <time dateTime={toDateKey(date)}>{formatDay.format(date)}</time>
      </div>

      <button
        type="button"
        className="icon-btn"
        onClick={() => onChange(addDays(date, 1))}
        aria-label="Next day"
      >
        ›
      </button>

      {!viewingToday && (
        <button type="button" className="today-btn" onClick={() => onChange(today)}>
          Back to today
        </button>
      )}
    </nav>
  );
}
