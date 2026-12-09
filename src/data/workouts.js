// Workout library. The main page picks one per day from this list (see src/lib/wod.js).
//
// Shape of each workout:
// {
//   id:     unique string, e.g. "cff-2011-03-14"
//   source: "crossfit-football" | "horseman" | "sample"  (key into SOURCES below)
//   title:  short name shown as the heading
//   focus:  one word, e.g. "Strength", "Conditioning", "Run"
//   blocks: [{ heading: "Strength", lines: ["Back squat 5x5", ...] }, ...]
//   notes:  optional string
//   run:    optional { description: "5 km easy" }  (will connect to route mapping later)
// }
//
// TODO: replace the two SAMPLE workouts with the real CrossFit Football and Horseman workouts.

export const SOURCES = {
  "crossfit-football": { label: "CrossFit Football" },
  horseman: { label: "Horseman" },
  sample: { label: "Sample" },
};

export const WORKOUTS = [
  {
    id: "sample-1",
    source: "sample",
    title: "Sample: Strength + Sprints",
    focus: "Strength",
    blocks: [
      { heading: "Strength", lines: ["Back squat: 5 sets of 5", "Rest 2–3 min between sets"] },
      { heading: "Conditioning", lines: ["6 × 200 m sprint", "Walk back to start as rest"] },
    ],
    notes: "Placeholder workout. Replace with real program data.",
    run: { description: "6 × 200 m sprints" },
  },
  {
    id: "sample-2",
    source: "sample",
    title: "Sample: Conditioning Circuit",
    focus: "Conditioning",
    blocks: [
      {
        heading: "4 rounds for time",
        lines: ["10 push-ups", "15 kettlebell swings", "20 air squats", "200 m run"],
      },
    ],
    notes: "Placeholder workout. Replace with real program data.",
  },
];
