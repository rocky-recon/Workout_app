import { Icon } from "./Icons.jsx";
import { addDays, isSameDay, toDateKey, weekDates, workoutForDate } from "../lib/wod.js";

const fullDay = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const shortDay = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const range = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export default function WeekStrip({ date, today, workouts, onChange }) {
  const days = weekDates(date);
  const viewingToday = isSameDay(date, today);

  return (
    <nav className="week" aria-label="Choose a day">
      <div className="week-head">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(addDays(date, -7))}
          aria-label="Previous week"
        >
          <Icon name="ChevronLeft" />
        </button>

        <p className="week-range">
          <span className="sr-only">Week of </span>
          {range.format(days[0])} – {range.format(days[6])}
        </p>

        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(addDays(date, 7))}
          aria-label="Next week"
        >
          <Icon name="ChevronRight" />
        </button>
      </div>

      <ol className="week-days">
        {days.map((day) => {
          const workout = workoutForDate(workouts, day);
          const focus = workout?.focus ?? "Recovery";
          const selected = isSameDay(day, date);
          const isToday = isSameDay(day, today);
          return (
            <li key={toDateKey(day)}>
              <button
                type="button"
                className="day"
                aria-pressed={selected}
                aria-current={isToday ? "date" : undefined}
                aria-label={`${fullDay.format(day)}${isToday ? ", today" : ""}: ${focus}`}
                onClick={() => onChange(day)}
              >
                <span className="day-name">{shortDay.format(day)}</span>
                <span className="day-num">{day.getDate()}</span>
                <Icon name={focus} />
                {isToday && <span className="day-today">Today</span>}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="week-foot">
        <p className="selected-day" aria-live="polite">
          <time dateTime={toDateKey(date)}>{fullDay.format(date)}</time>
          {viewingToday && <span className="pill">Today</span>}
        </p>
        {!viewingToday && (
          <button type="button" className="text-btn" onClick={() => onChange(today)}>
            Back to today
          </button>
        )}
      </div>
    </nav>
  );
}
