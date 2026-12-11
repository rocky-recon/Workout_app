import { useEffect, useState } from "react";
import { isSameDay } from "../lib/wod.js";

// Today's date, kept current: it moves forward at local midnight and whenever the page
// comes back into view (phones pause timers in background tabs), so an app left open
// overnight shows the new day's workout instead of yesterday's.
export function useToday() {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    let timer;
    const refresh = () => {
      const now = new Date();
      setToday((previous) => (isSameDay(previous, now) ? previous : now));
    };
    const scheduleMidnight = () => {
      const now = new Date();
      // A few seconds past midnight, so the clock is safely on the new day.
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
      timer = setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, next - now);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };

    scheduleMidnight();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return today;
}
