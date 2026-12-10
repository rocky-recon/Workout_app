import { Icon } from "./Icons.jsx";
import { SOURCES } from "../data/workouts.js";
import { workoutTypes } from "../lib/tags.js";
import { LABELS } from "../lib/settings.js";
import { SCALE } from "../lib/scale.js";
import { blockLines, isScaled } from "../lib/wod.js";

// Says exactly what changed, so nobody wonders why the numbers differ from a friend's.
function scaleNote(level) {
  if (level === "athlete") return "Athlete: done as written.";
  const percent = Math.round((SCALE[level] ?? SCALE.amateur) * 100);
  return `${LABELS.level[level]}: about ${percent}% of the reps and rounds. Times, distances and weights stay as written.`;
}

export default function WorkoutCard({ workout, level }) {
  if (!workout) {
    return (
      <article className="workout-card empty">
        <h2>No workouts loaded yet</h2>
        <p>Add workouts to src/data/workouts.js to get a workout of the day.</p>
      </article>
    );
  }

  const types = workoutTypes(workout);
  const autoScale = Boolean(SOURCES[workout.source]?.autoScale);
  const scaled = isScaled(workout, autoScale);

  return (
    <article className="workout-card" aria-labelledby="wod-title">
      <header className="workout-head">
        <div className="tags">
          {types.map((type, i) => (
            <span key={type} className={i === 0 ? "tag tag-focus" : "tag"}>
              <Icon name={type} />
              {type}
            </span>
          ))}
          <span className="tag">{scaled ? `Scaled: ${LABELS.level[level]}` : "All levels"}</span>
        </div>
        <h2 id="wod-title">{workout.title}</h2>
        {autoScale && scaled && <p className="scale-note">{scaleNote(level)}</p>}
      </header>

      {workout.blocks.map((block) => (
        <section className="workout-block" key={block.heading}>
          <h3>{block.heading}</h3>
          <ul>
            {blockLines(block, level, autoScale).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      ))}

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
