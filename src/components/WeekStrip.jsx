import { Icon } from "./Icons.jsx";
import { addDays, isSameDay, planForDate, toDateKey, weekDates } from "../lib/wod.js";

// Each kind of day in the weekly plan and its icon.
const KIND_ICON = { Lift: "Strength", Cardio: "Conditioning", Rest: "Recovery", Recovery: "Recovery" };

// Slim week: one line for the chosen date, one short row for the 7 days.
// Screen readers hear the full date on every day button, so the visible text can stay short.
const fullDay = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const headDay = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const letter = new Intl.DateTimeFormat("en-US", { weekday: "narrow" });

export default function WeekStrip({ date, today, onChange }) {
  const days = weekDates(date);
  const viewingToday = isSameDay(date, today);

  return (
    <nav className="week" aria-label="Choose a day">
      <div className="week-head">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(addDays(date, -1))}
          aria-label="Previous day"
        >
          <Icon name="ChevronLeft" />
        </button>

        <p className="selected-day" aria-live="polite">
          <time dateTime={toDateKey(date)}>
            <span aria-hidden="true">{headDay.format(date)}</span>
            <span className="sr-only">{fullDay.format(date)}</span>
          </time>
          {viewingToday && <span className="pill">Today</span>}
        </p>

        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(addDays(date, 1))}
          aria-label="Next day"
        >
          <Icon name="ChevronRight" />
        </button>
      </div>

      <ol className="week-days">
        {days.map((day) => {
          const { kind } = planForDate(day);
          const icon = KIND_ICON[kind] ?? "Recovery";
          const selected = isSameDay(day, date);
          const isToday = isSameDay(day, today);
          return (
            <li key={toDateKey(day)}>
              <button
                type="button"
                className="day"
                aria-pressed={selected}
                aria-current={isToday ? "date" : undefined}
                aria-label={`${fullDay.format(day)}${isToday ? ", today" : ""}: ${kind}`}
                onClick={() => onChange(day)}
              >
                <span className="day-name" aria-hidden="true">
                  {letter.format(day)}
                </span>
                <span className="day-num" aria-hidden="true">
                  {day.getDate()}
                </span>
                <Icon name={icon} />
              </button>
            </li>
          );
        })}
      </ol>

      {!viewingToday && (
        <div className="week-foot">
          <button type="button" className="text-btn" onClick={() => onChange(today)}>
            Back to today
          </button>
        </div>
      )}
    </nav>
  );
}
