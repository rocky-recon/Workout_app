import { useRef, useState } from "react";
import { activeTab, tabKeyMove, tabSlug } from "../lib/tabs.js";

// The workout card's sections as tabs (Warm-up, Strength, Conditioning, ...), following
// the WAI-ARIA tabs pattern: one tab in the Tab order, arrow keys / Home / End move
// between tabs, and each panel is labelled by its tab. A single section shows no tabs.
// The picked tab is kept when the day changes, if the new workout has it.
export default function WorkoutTabs({ sections }) {
  const [picked, setPicked] = useState(null);
  const tabRefs = useRef([]);
  const labels = sections.map((s) => s.label);
  const current = activeTab(labels, picked);

  if (sections.length === 1) {
    const [only] = sections;
    return (
      <section className="workout-block">
        <h3>{only.label}</h3>
        {only.content}
      </section>
    );
  }

  const onKeyDown = (e, index) => {
    const next = tabKeyMove(e.key, index, sections.length);
    if (next === null) return;
    e.preventDefault();
    setPicked(labels[next]);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="workout-tabs">
      <div role="tablist" aria-label="Workout sections" className="tablist">
        {sections.map((s, i) => {
          const selected = s.label === current;
          const id = tabSlug(s.label);
          return (
            <button
              key={s.label}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={selected}
              aria-controls={`panel-${id}`}
              tabIndex={selected ? 0 : -1}
              className="tab"
              onClick={() => setPicked(s.label)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {s.label}
            </button>
          );
        })}
      </div>
      {sections.map((s) => {
        const id = tabSlug(s.label);
        return (
          <div
            key={s.label}
            role="tabpanel"
            id={`panel-${id}`}
            aria-labelledby={`tab-${id}`}
            tabIndex={0}
            hidden={s.label !== current}
            className="workout-block tabpanel"
          >
            {s.label === current && (
              <>
                <h3 className="sr-only">{s.label}</h3>
                {s.content}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
