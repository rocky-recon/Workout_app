// Warm-up moves. src/lib/warmup.js picks a set for each date, so the warm-up changes every
// day like the workout does, and everyone sees the same one on the same date.
//
// Order follows the usual coaching pattern: raise the heart rate, move the joints through
// their range, wake up the muscles that hold good positions, then prime today's workout.
// Every description is written for SLO Drip in our own words.

/** Step 1: easy cardio to warm up. One a day. */
export const RAISE = Object.freeze([
  "Easy jog – 3 minutes, at a pace where you can talk",
  "Jump rope – 2 minutes of easy bounces",
  "Row – 3 minutes, easy pace (no rower: any easy cardio)",
  "Bike – 3 minutes, easy pace (no bike: any easy cardio)",
  "Jumping jacks then high knees – 1 minute each",
  "Brisk walk with big arm swings – 3 minutes",
  "Shadow boxing in place – 2 minutes, light and loose",
]);

/** Step 2: move the joints through their full range. Five a day. */
export const MOBILIZE = Object.freeze([
  "Leg swings, front to back – 10 each leg",
  "Leg swings, side to side – 10 each leg",
  "Walking knee hugs – 8 each leg",
  "Reverse lunge with an overhead reach – 6 each leg",
  "World's greatest stretch (lunge, elbow to instep, rotate open) – 5 each side",
  "Inchworm walk-outs – 6",
  "Hip circles – 8 each way",
  "Arm circles, small to big – 10 each way",
  "Cat-cow – 8 slow reps",
  "Open-book rotation, lying on your side – 8 each side",
  "Bodyweight squat with a 2-second pause at the bottom – 10",
  "Side lunge – 6 each side",
  "Ankle rocks, knee over toes – 10 each ankle",
]);

/** Step 3: wake up the muscles that hold good positions. Three a day. */
export const ACTIVATE = Object.freeze([
  "Glute bridge – 10, squeeze at the top",
  "Band pull-aparts – 15 (no band: lying face down, Y-raises ×10)",
  "Plank – 30 seconds",
  "Side plank – 20 seconds each side",
  "Bird dog – 8 each side, slow",
  "Side steps with a band above the knees – 10 each way (no band: side shuffle)",
  "Dead bug – 8 each side",
  "Scapular push-ups – 10",
]);

/**
 * Stability-ball swap for step 3, for anyone who has a ball. Three a day.
 * Inspired by the Dynamic Workout System (ProBodX) by Marinovich & Heus; see BALL_CREDIT.
 * `easy: true` moves keep you supported on the ball or the floor; the Amateur level only
 * gets those. The others need more balance and control (or a weight overhead).
 */
export const BALL = Object.freeze([
  { easy: true, text: "Straight-arm lift – lie face down over the ball, arms straight, and raise them overhead by drawing your shoulder blades down and back – 10" },
  { easy: true, text: "Swimmer – face down over the ball, reach one arm and the opposite leg long, then switch – 10 each side" },
  { easy: false, text: "Pullover – upper back on the ball, hips up, lower a light weight behind your head with straight arms and bring it back – 10" },
  { easy: false, text: "Knee tuck – push-up position with your shins on the ball, roll your knees to your chest – 10" },
  { easy: true, text: "Hip twist – on your back with your legs on the ball, rock your knees side to side, shoulders flat – 10 each side" },
  { easy: true, text: "Kickback – face down over the ball, hands on the floor, raise one straight leg by squeezing the glute – 10 each side" },
]);

/** The ball moves offered at a level: Amateur gets only the easy ones. */
export function ballMovesFor(level) {
  return BALL.filter((move) => level !== "amateur" || move.easy).map((move) => move.text);
}

export const BALL_TIP =
  "Pick a ball that puts your hips and knees at about 90° when you sit on it, and keep it away from furniture.";

export const BALL_CREDIT =
  "Stability-ball moves inspired by the Dynamic Workout System (ProBodX) by Marinovich & Heus.";

/** Step 4: prime the movement today's workout uses. */
export const PRIME = Object.freeze({
  Lift: [
    "Ramp up on today's first lift: empty bar ×10, then about 40% ×5, 60% ×3, 75% ×2 and 85% ×1",
    "Then start your working sets",
  ],
  Cardio: [
    "One easy round of today's workout at about half pace",
    "2–3 bursts of 10 seconds on the main movement, with an easy walk between",
  ],
  Run: [
    "A-skips, B-skips, butt kicks and carioca – 2 × 20 m each",
    "3 strides of about 80 m, building to about 85% of top speed",
  ],
});

/** Extra priming for the Athlete level before heavy or fast work. */
export const ATHLETE_PRIME = Object.freeze({
  Lift: "Athlete: 3 box jumps or 3 broad jumps before your first heavy set",
  Cardio: "Athlete: 2 sprints of 10 m, building to fast",
  Run: "Athlete: 2 more strides at about 95%",
});

export const RECOVERY_NOTE =
  "Recovery day: take steps 1 and 2 slowly and skip the rest. That is most of today's work.";
