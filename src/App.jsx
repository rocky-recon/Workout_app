import { useMemo, useRef, useState } from "react";
import LevelToggle from "./components/LevelToggle.jsx";
import SettingsPanel from "./components/SettingsPanel.jsx";
import WeekStrip from "./components/WeekStrip.jsx";
import WorkoutCard from "./components/WorkoutCard.jsx";
import { DemosComingSoon } from "./components/ComingSoon.jsx";
import Journal from "./components/Journal.jsx";
import { useSettings } from "./hooks/useSettings.js";
import { useToday } from "./hooks/useToday.js";
import { CREDIT, WORKOUTS } from "./data/workouts.js";
import { BALL_CREDIT } from "./data/warmups.js";
import { addDays, isSameDay, workoutForDate } from "./lib/wod.js";
import { swipeDirection } from "./lib/swipe.js";

export default function App() {
  const today = useToday();
  // null means "follow today", so the view moves to the new day at midnight.
  const [picked, setPicked] = useState(null);
  const date = picked ?? today;
  const setDate = (day) => setPicked(isSameDay(day, today) ? null : day);
  const [settings, updateSetting] = useSettings();

  // Swipe the workout card left/right to change day (touch and pen only; the ‹ › buttons
  // do the same for everyone). Rules are in src/lib/swipe.js.
  const swipeStart = useRef(null);
  const onPointerDown = (e) => {
    swipeStart.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const onPointerUp = (e) => {
    const direction = swipeDirection(swipeStart.current, { x: e.clientX, y: e.clientY, t: e.timeStamp }, window.innerWidth);
    swipeStart.current = null;
    if (!direction) return;
    setDate(addDays(date, direction === "next" ? 1 : -1));
    // Swiped while scrolled down the card: start the new day's workout at its top
    // (instant, no animation).
    const card = e.currentTarget;
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start" });
  };
  const onPointerCancel = () => {
    swipeStart.current = null;
  };

  const workout = useMemo(() => workoutForDate(WORKOUTS, date), [date]);

  return (
    <div className="app">
      <a className="skip-link" href="#wod">
        Skip to the workout
      </a>

      <header className="app-header">
        <div>
          <p className="eyebrow">
            <span className="brand">SLO Drip</span>
            <span className="eyebrow-rest"> · Workout of the Day</span>
          </p>
          <h1>Sweat. Sweat. Sweat.</h1>
        </div>
        <SettingsPanel settings={settings} onChange={updateSetting} />
      </header>

      <main className="app-main">
        <div
          id="wod"
          tabIndex={-1}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <WorkoutCard
            workout={workout}
            level={settings.level}
            date={date}
            controls={
              <>
                <WeekStrip date={date} today={today} onChange={setDate} />
                <LevelToggle level={settings.level} onChange={(v) => updateSetting("level", v)} />
              </>
            }
          />
        </div>
        <DemosComingSoon />
        <Journal date={date} workout={workout} level={settings.level} />
      </main>

      <footer className="app-footer">
        <p>{CREDIT}</p>
        <p>{BALL_CREDIT} Not affiliated with or endorsed by them.</p>
        <p>Scale every workout to your own ability and stop if something hurts. This is not medical advice.</p>
      </footer>
    </div>
  );
}
