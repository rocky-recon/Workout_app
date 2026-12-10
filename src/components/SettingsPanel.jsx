import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import { LABELS, OPTIONS } from "../lib/settings.js";

// Display settings behind a disclosure button. Escape closes it and returns focus.
export default function SettingsPanel({ settings, onChange }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="settings">
      <button
        ref={buttonRef}
        type="button"
        className="settings-btn"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="Settings" />
        <span>Display</span>
      </button>

      <section id={panelId} className="settings-panel" hidden={!open} aria-label="Display settings">
        <Choice
          legend="Colors"
          name="theme"
          options={OPTIONS.theme}
          labels={LABELS.theme}
          value={settings.theme}
          onChange={(v) => onChange("theme", v)}
        />
        <Choice
          legend="Text size"
          name="textSize"
          options={OPTIONS.textSize}
          labels={LABELS.textSize}
          value={settings.textSize}
          onChange={(v) => onChange("textSize", v)}
        />
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.readable}
            onChange={(e) => onChange("readable", e.target.checked)}
          />
          <span>
            Easier-to-read text
            <small>Wider spacing, no all-caps headings</small>
          </span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.reduceMotion}
            onChange={(e) => onChange("reduceMotion", e.target.checked)}
          />
          <span>
            Reduce motion
            <small>Turns off animations (your device setting is always respected)</small>
          </span>
        </label>
        <p className="settings-note">Saved in this browser only. Nothing is sent anywhere.</p>
      </section>
    </div>
  );
}

function Choice({ legend, name, options, labels, value, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className="choice-row">
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
