import { BALL_CREDIT, BALL_TIP } from "../data/warmups.js";
import { warmupForDate } from "../lib/warmup.js";

// The day's warm-up, collapsed at the top of the workout card. It changes every day like
// the workout; the picking rules are in src/lib/warmup.js. Nothing shows on rest days.
export default function Warmup({ date, workout, level }) {
  const warmup = warmupForDate(date, workout, level);
  if (!warmup) return null;

  return (
    <details className="warmup">
      <summary>
        <span>
          Warm-up <span className="warmup-time">· about {warmup.recovery ? 6 : 10} min</span>
        </span>
      </summary>
      {warmup.note && <p className="warmup-label">{warmup.note}</p>}
      <ol>
        {warmup.steps.map((step, i) => (
          <li key={step.label}>
            <p className="warmup-label">
              {i + 1}. {step.label}
            </p>
            <ul>
              {step.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {warmup.ball.length > 0 && (
        <details className="warmup-ball">
          <summary>Have a stability ball? Swap step 3 for these</summary>
          <ul>
            {warmup.ball.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p>{BALL_TIP}</p>
          <p>{BALL_CREDIT}</p>
        </details>
      )}
    </details>
  );
}
