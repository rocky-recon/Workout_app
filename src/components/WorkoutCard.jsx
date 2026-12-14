import { Icon } from "./Icons.jsx";
import { SOURCES } from "../data/workouts.js";
import { workoutTypes } from "../lib/tags.js";
import { LABELS } from "../lib/settings.js";
import { SCALE, canAutoScale } from "../lib/scale.js";
import { REST_DAY, blockLines, isMaxEffort, isScaled } from "../lib/wod.js";
import { warmupForDate } from "../lib/warmup.js";
import { WARMUP_TAB, cardTabs } from "../lib/tabs.js";
import Warmup from "./Warmup.jsx";
import WorkoutTabs from "./WorkoutTabs.jsx";

// Says exactly what changed, so nobody wonders why the numbers differ from a friend's.
// writtenPerLevel: the program wrote some sections for each level (CrossFit Football strength).
// autoScaled: some sections are scaled in code (see src/lib/scale.js).
// own: for SLO Drip's own workouts, the headings of the sections written per level.
function scaleNote(level, { writtenPerLevel = false, autoScaled = false, own = null } = {}) {
  if (level === "athlete") return "Athlete: done as written.";
  const name = LABELS.level[level] ?? LABELS.level.amateur;
  const percent = Math.round((SCALE[level] ?? SCALE.amateur) * 100);
  if (own?.length) return `${name}: ${own.join(" and ")} is written for ${name}; the rest is the same for everyone.`;
  if (!autoScaled) return `${name}: written for this level by the program.`;
  const what = writtenPerLevel
    ? `strength is written for ${name}; the rest is about ${percent}% of the reps and rounds`
    : `about ${percent}% of the reps and rounds`;
  return `${name}: ${what}. Times and distances stay as written. Use a weight you can move with good form.`;
}

// One main card: the day and level pickers (`controls`) on top, then the workout as tabs.
export default function WorkoutCard({ workout, level, date, controls }) {
  const top = controls ? <div className="card-controls">{controls}</div> : null;

  if (!workout) {
    return (
      <article className="workout-card empty">
        {top}
        <h2>No workouts loaded yet</h2>
        <p>Add workouts to src/data/workouts.js to get a workout of the day.</p>
      </article>
    );
  }

  const types = workoutTypes(workout);
  const autoScale = Boolean(SOURCES[workout.source]?.autoScale);
  const scaled = isScaled(workout, autoScale);
  const warmup = date ? warmupForDate(date, workout, level) : null;

  // One tab per part of the day: the warm-up (none on rest days), then each section.
  const offset = warmup ? 1 : 0;
  const sections = cardTabs(workout, Boolean(warmup)).map((label, i) => ({
    label,
    content:
      label === WARMUP_TAB ? (
        <Warmup warmup={warmup} />
      ) : (
        <ul>
          {blockLines(workout.blocks[i - offset], level, autoScale).map((line, j) => (
            <li key={j}>{line}</li>
          ))}
        </ul>
      ),
  }));

  return (
    <article className="workout-card" aria-labelledby="wod-title">
      {top}
      <header className="workout-head">
        <div className="tags">
          {types.map((type, i) => (
            <span key={type} className={i === 0 ? "tag tag-focus" : "tag"}>
              <Icon name={type} />
              {type}
            </span>
          ))}
          {workout.id !== REST_DAY.id && (
            <span className="tag">{scaled ? `Scaled: ${LABELS.level[level]}` : "All levels"}</span>
          )}
        </div>
        <h2 id="wod-title">{workout.title}</h2>
        {scaled && (
          <p className="scale-note">
            {scaleNote(level, {
              writtenPerLevel: workout.blocks.some((block) => !Array.isArray(block.lines)),
              autoScaled: autoScale && canAutoScale(workout),
              own:
                workout.source === "slo-drip"
                  ? workout.blocks.filter((b) => !Array.isArray(b.lines)).map((b) => b.heading.toLowerCase())
                  : null,
            })}
          </p>
        )}
        {level === "amateur" && isMaxEffort(workout, level) && (
          <p className="scale-note">
            Max-effort day: work up to a heavy single you can lift with clean form, then stop.
            No need to chase an all-time max.
          </p>
        )}
      </header>

      <WorkoutTabs sections={sections} />

      {workout.run && (
        <aside className="run-callout" aria-label="Run">
          <Icon name="Run" />
          <span>
            <strong>Run:</strong> {workout.run.description}
          </span>
          <span className="coming-soon">Route map coming soon</span>
        </aside>
      )}

      {workout.notes && <p className="workout-notes">{workout.notes}</p>}
    </article>
  );
}
