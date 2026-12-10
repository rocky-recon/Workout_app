// Workout library. The main page picks one per day from this list (see src/lib/wod.js).
//
// workouts.generated.json is produced by a private converter (data-src/, gitignored) from
// historic CrossFit Football programming and the Horseman program. The converter gives every
// Horseman workout a neutral "<Category> <n>" title, removes inappropriate wording, and refuses
// to write output that contains blocked words. Where each workout came from is kept privately.
//
// Shape of each workout:
// {
//   id:     unique string, e.g. "cfb-01-w1-d1" or "hm-circuit-3"
//   source: "crossfit-football" | "horseman"  (key into SOURCES below)
//   title:  short name shown as the heading
//   focus:  "Strength" | "Conditioning" | "Run" | "Recovery"  (picks the icon)
//   blocks: [{ heading: "Strength", lines: [...] }, ...]
//           `lines` is one list for every level, or scaled per level:
//           { amateur: [...], bro: [...], athlete: [...] }
//   notes:  optional string
//   run:    optional { description: "5 km easy" }  (will connect to route mapping later)
// }

import generated from "./workouts.generated.json" with { type: "json" };

// autoScale: the program is written once for everyone, so rep and round counts are
// scaled to the chosen level in code (src/lib/scale.js). CrossFit Football is already
// written per level.
export const SOURCES = {
  "crossfit-football": { label: "CrossFit Football", autoScale: false },
  horseman: { label: "Horseman", autoScale: true },
};

export const WORKOUTS = generated;

export const CREDIT =
  "Workouts adapted from historic CrossFit Football programming and the Horseman military " +
  "fitness program, which itself draws on Gym Jones, Mountain Athlete, CrossFit and Dan John. " +
  "SLO Drip is a portfolio project and is not affiliated with or endorsed by any of them.";
