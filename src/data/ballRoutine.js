// SLO Drip's own workouts, written for this app (not converted from a program).
// They follow the same shape as the converted workouts (see src/data/workouts.js).
//
// The stability-ball routine is a Recovery-day session: slow, controlled work for the
// shoulders, core and hips, then a stretch. It is inspired by the Dynamic Workout System
// (ProBodX) by Marinovich & Heus and written in our own words under plain exercise names;
// moves we couldn't describe accurately from their names alone are left out.

import { BALL_CREDIT, BALL_TIP } from "./warmups.js";

const SWIMMER = "Swimmer – face down over the ball, reach one arm and the opposite leg long, then switch";
const KICKBACK = "Kickback – face down over the ball, hands on the floor, lift one straight leg by squeezing the glute";
const HIP_TWIST = "Hip twist – on your back with your calves on the ball, rock your knees side to side, shoulders flat";
const BRIDGE = "Bridge – on your back with your heels on the ball, lift your hips into a straight line";

export const BALL_ROUTINE = Object.freeze({
  id: "slo-ball-1",
  source: "slo-drip",
  title: "Stability Ball",
  focus: "Recovery",
  blocks: [
    {
      heading: "Upper body",
      lines: [
        "Light dumbbells (1–2 kg / 2–5 lb), or none",
        "Seated curls – sit tall on the ball, lift one foot a few inches and curl – 10, then switch feet for 10 more",
        "Straight-arm lift – face down over the ball, raise straight arms overhead by drawing your shoulder blades down – 10",
        "Single-arm circles – face down over the ball, one arm straight out to the side, small slow circles – 8 each way, each arm",
        "Chest fly – upper back on the ball, hips level, open the weights out wide with soft elbows, then bring them together – 10",
        "Serratus reach – same position, arms straight up, reach the weights toward the ceiling by lifting your shoulder blades, then lower an inch – 10",
        "Pullover – upper back on the ball, lower one weight behind your head with straight arms, then bring it back over your chest – 10",
      ],
    },
    {
      heading: "Core",
      lines: {
        amateur: [
          `${SWIMMER} – 8 each side`,
          "Dead bug – on your back, hold the ball between your hands and knees, lower the opposite arm and leg, then switch – 6 each side",
          "Seated twist – sit tall on the ball, arms crossed on your chest, turn slowly side to side – 8 each side",
          `${HIP_TWIST} – 8 each side`,
          `${KICKBACK} – 10 each side`,
          `${BRIDGE} – 10`,
        ],
        bro: [
          `${SWIMMER} – 10 each side`,
          "Knee tuck – push-up position with your shins on the ball, roll your knees to your chest – 10",
          "Ball twist – shoulders on the ball, hips up, arms straight up, roll toward one side and back – 8 each side",
          `${HIP_TWIST} – 10 each side`,
          `${KICKBACK} – 10 each side`,
          `${BRIDGE} – 12`,
        ],
        athlete: [
          `${SWIMMER} – 10 each side`,
          "Knee tuck – push-up position with your shins on the ball, roll your knees to your chest – 12",
          "Rotating knee tuck – same position, tuck your knees toward one shoulder, then the other – 8 each side",
          "Ball twist – shoulders on the ball, hips up, arms straight up, roll toward one side and back – 10 each side",
          `${HIP_TWIST} – 10 each side`,
          `${KICKBACK} – 12 each side`,
          `${BRIDGE} – 15`,
        ],
      },
    },
    {
      heading: "Cool-down",
      lines: [
        "Slow straight-arm lift – face down over the ball, 6 reps with a 3-second hold at the top",
        "Back stretch – sit on the ball, walk your feet out and lie back over it, arms overhead – 30 seconds, breathing slowly",
        "Side stretch – kneel beside the ball, drape your side over it and reach the top arm overhead – 30 seconds each side",
        "Child's pose – kneel with your hands on the ball and roll it forward – 30 seconds",
      ],
    },
  ],
  notes:
    "Move slowly and stop if anything pinches. No ball? Do 30–45 minutes of easy walking, " +
    `cycling or swimming instead. ${BALL_TIP} ${BALL_CREDIT}`,
});

export const SLO_WORKOUTS = Object.freeze([BALL_ROUTINE]);
