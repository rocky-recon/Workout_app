import { LABELS, OPTIONS } from "../lib/settings.js";

const HINTS = {
  amateur: "New or returning",
  bro: "Training regularly",
  athlete: "Competitive volume",
};

// A real radio group: arrow keys move between levels, and screen readers announce "1 of 3".
export default function LevelToggle({ level, onChange }) {
  return (
    <fieldset className="levels">
      <legend>Training level</legend>
      <div className="levels-row">
        {OPTIONS.level.map((value) => (
          <label key={value} className="level">
            <input
              type="radio"
              name="level"
              value={value}
              checked={level === value}
              onChange={() => onChange(value)}
            />
            <span className="level-name">{LABELS.level[value]}</span>
            <span className="level-hint">{HINTS[value]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
