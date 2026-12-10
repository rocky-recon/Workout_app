// Workout library. The main page picks one per day from this list (see src/lib/wod.js).
//
// Shape of each workout:
// {
//   id:     unique string, e.g. "cff-2011-03-14"
//   source: "crossfit-football" | "horseman" | "sample"  (key into SOURCES below)
//   title:  short name shown as the heading
//   focus:  "Strength" | "Conditioning" | "Run" | "Recovery"  (picks the icon)
//   blocks: [{ heading: "Strength", lines: [...] }, ...]
//           `lines` is one list for every level, or scaled per level:
//           { amateur: [...], bro: [...], athlete: [...] }
//   notes:  optional string
//   run:    optional { description: "5 km easy" }  (will connect to route mapping later)
// }
//
// TODO: replace the two SAMPLE workouts with the real CrossFit Football and Horseman workouts.
// The real data is loaded in a separate, reviewed change (titles cleaned, sources credited).

export const SOURCES = {
  "crossfit-football": { label: "CrossFit Football" },
  horseman: { label: "Horseman" },
  sample: { label: "Sample" },
};

export const WORKOUTS = [
  {
    id: "sample-1",
    source: "sample",
    title: "Strength + Sprints",
    focus: "Strength",
    blocks: [
      {
        heading: "Strength",
        lines: {
          amateur: ["Goblet squat: 4 sets of 8", "Rest 90 sec between sets"],
          bro: ["Back squat: 5 sets of 5", "Rest 2–3 min between sets"],
          athlete: ["Back squat: 5 sets of 3, building heavy", "Rest 3 min between sets"],
        },
      },
      {
        heading: "Conditioning",
        lines: {
          amateur: ["4 × 100 m stride", "Walk back to start as rest"],
          bro: ["6 × 200 m sprint", "Walk back to start as rest"],
          athlete: ["8 × 200 m sprint", "60 sec rest between sprints"],
        },
      },
    ],
    notes: "Placeholder workout to preview the layout. Real program data comes next.",
    run: { description: "Short sprints on a flat surface" },
  },
  {
    id: "sample-2",
    source: "sample",
    title: "Conditioning Circuit",
    focus: "Conditioning",
    blocks: [
      {
        heading: "4 rounds for time",
        lines: ["10 push-ups", "15 kettlebell swings", "20 air squats", "200 m run"],
      },
    ],
    notes: "Placeholder workout to preview the layout. Real program data comes next.",
  },
];
