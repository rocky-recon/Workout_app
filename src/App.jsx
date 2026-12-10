import { useMemo, useState } from "react";
import LevelToggle from "./components/LevelToggle.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import WeekStrip from "./components/WeekStrip.jsx";
import WorkoutCard from "./components/WorkoutCard.jsx";
import { useSettings } from "./hooks/useSettings.js";
import { CREDIT, WORKOUTS } from "./data/workouts.js";
import { workoutForDate } from "./lib/wod.js";

export default function App() {
  const [today] = useState(() => new Date());
  const [date, setDate] = useState(today);
  const [settings, updateSetting] = useSettings();

  const workout = useMemo(() => workoutForDate(WORKOUTS, date), [date]);

  return (
    <div className="app">
      <a className="skip-link" href="#wod">
        Skip to today’s workout
      </a>

      <header className="app-header">
        <div>
          <p className="eyebrow">SLO Drip · Workout of the Day</p>
          <h1>Show up. Do the work.</h1>
        </div>
        <SettingsPanel settings={settings} onChange={updateSetting} />
      </header>

      <main className="app-main">
        <WeekStrip date={date} today={today} workouts={WORKOUTS} onChange={setDate} />
        <LevelToggle level={settings.level} onChange={(v) => updateSetting("level", v)} />
        <div id="wod" tabIndex={-1}>
          <WorkoutCard workout={workout} level={settings.level} />
        </div>
      </main>

      <footer className="app-footer">
        <p>{CREDIT}</p>
        <p>Scale every workout to your own ability and stop if something hurts. This is not medical advice.</p>
      </footer>
    </div>
  );
}
