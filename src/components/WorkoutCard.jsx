import { SOURCES } from "../data/workouts.js";

export default function WorkoutCard({ workout }) {
  if (!workout) {
    return (
      <article className="workout-card empty">
        <h2>No workouts loaded yet</h2>
        <p>Add workouts to src/data/workouts.js to get a workout of the day.</p>
      </article>
    );
  }

  const source = SOURCES[workout.source]?.label ?? workout.source;

  return (
    <article className="workout-card" aria-labelledby="wod-title">
      <header className="workout-head">
        <div className="tags">
          <span className="tag tag-source">{source}</span>
          {workout.focus && <span className="tag">{workout.focus}</span>}
        </div>
        <h2 id="wod-title">{workout.title}</h2>
      </header>

      {workout.blocks.map((block) => (
        <section className="workout-block" key={block.heading}>
          <h3>{block.heading}</h3>
          <ul>
            {block.lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      ))}

      {workout.run && (
        <aside className="run-callout">
          <strong>Run:</strong> {workout.run.description}
          <span className="coming-soon">Route mapping coming soon</span>
        </aside>
      )}

      {workout.notes && <p className="workout-notes">{workout.notes}</p>}
    </article>
  );
}
