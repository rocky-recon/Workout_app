import { Icon } from "./Icons.jsx";
import { SOURCES } from "../data/workouts.js";
import { LABELS } from "../lib/settings.js";
import { isScaled, linesForLevel } from "../lib/wod.js";

export default function WorkoutCard({ workout, level }) {
  if (!workout) {
    return (
      <article className="workout-card empty">
        <h2>No workouts loaded yet</h2>
        <p>Add workouts to src/data/workouts.js to get a workout of the day.</p>
      </article>
    );
  }

  const source = SOURCES[workout.source]?.label ?? "Unknown source";
  const isSample = workout.source === "sample";
  const scaled = isScaled(workout);

  return (
    <article className="workout-card" aria-labelledby="wod-title">
      <header className="workout-head">
        <div className="tags">
          <span className="tag tag-focus">
            <Icon name={workout.focus} />
            {workout.focus}
          </span>
          <span className="tag">{source}</span>
          <span className="tag">{scaled ? `Scaled: ${LABELS.level[level]}` : "All levels"}</span>
        </div>
        <h2 id="wod-title">{workout.title}</h2>
      </header>

      {isSample && (
        <p className="sample-note" role="note">
          <strong>Preview data.</strong> This is a sample workout. The full program is added in a
          later update.
        </p>
      )}

      {workout.blocks.map((block) => (
        <section className="workout-block" key={block.heading}>
          <h3>{block.heading}</h3>
          <ul>
            {linesForLevel(block, level).map((line, i) => (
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
