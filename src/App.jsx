import { useMemo, useState } from "react";
import DayPicker from "./components/DayPicker.jsx";
import WorkoutCard from "./components/WorkoutCard.jsx";
import { WORKOUTS } from "./data/workouts.js";
import { workoutForDate } from "./lib/wod.js";

export default function App() {
  const [today] = useState(() => new Date());
  const [date, setDate] = useState(today);

  const workout = useMemo(() => workoutForDate(WORKOUTS, date), [date]);

  return (
    <div className="app">
      <header className="app-header">
        <p className="eyebrow">SLO Drip · Workout of the Day</p>
        <h1>Show up. Do the work.</h1>
      </header>

      <main className="app-main">
        <DayPicker date={date} today={today} onChange={setDate} />
        <WorkoutCard workout={workout} />
      </main>

      <footer className="app-footer">
        Programming drawn from historic CrossFit Football and Horseman workouts.
      </footer>
    </div>
  );
}
