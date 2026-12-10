// Small inline icons. Always shown next to a text label (never alone), so they are
// decorative: aria-hidden, and color comes from the surrounding text (currentColor).

const base = {
  width: "1.25em",
  height: "1.25em",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: "false",
};

const PATHS = {
  // Dumbbell
  Strength: <path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />,
  // Heartbeat line
  Conditioning: <path d="M3 12h4l2-5 4 10 2-5h6" />,
  // Route: two points joined by a path
  Run: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h5a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h5" />
    </>
  ),
  // Crescent moon
  Recovery: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  Settings: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
  ChevronLeft: <path d="M15 5l-7 7 7 7" />,
  ChevronRight: <path d="M9 5l7 7-7 7" />,
};

export function Icon({ name }) {
  return <svg {...base}>{PATHS[name] ?? PATHS.Strength}</svg>;
}
