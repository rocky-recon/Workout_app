import { test } from "node:test";
import assert from "node:assert/strict";
import { SCALE, canAutoScale, factorFor, scaleLine, scaleLines } from "../src/lib/scale.js";
import { blockLines, isScaled } from "../src/lib/wod.js";
import { SOURCES, WORKOUTS } from "../src/data/workouts.js";

const amateur = (line) => scaleLine(line, SCALE.amateur);
const bro = (line) => scaleLine(line, SCALE.bro);

test("rounds and reps scale: Amateur 60%, Bro 80%", () => {
  assert.equal(amateur("10 rounds"), "6 rounds");
  assert.equal(bro("10 rounds"), "8 rounds");
  assert.equal(amateur("3 Rounds for time"), "2 Rounds for time");
  assert.equal(amateur("15x Burpees"), "9x Burpees");
  assert.equal(bro("15x Burpees"), "12x Burpees");
  assert.equal(amateur("30 reps for time"), "18 reps for time");
  assert.equal(amateur("3-6x Clapping pull up chaser"), "2-4x Clapping pull up chaser");
  assert.equal(amateur("7. 15-20 Goblet Squats @ 71# KB every min for 5 min"), "7. 9-12 Goblet Squats @ 71# KB every min for 5 min");
});

test("athlete is as written, and counts never drop below 1", () => {
  assert.equal(scaleLine("10x Burpees", SCALE.athlete), "10x Burpees");
  assert.equal(amateur("1x Rope Climb or 10x pull ups"), "1x Rope Climb or 6x pull ups");
});

test("time, distance and weight never change", () => {
  for (const line of [
    "12 min of Turkish get ups @ 35# KB",
    "10 sec rest",
    "45-60 Minutes",
    "50m Farmers @ 2x 44#",
    "DL @ 1.5x BW",
    "ANY CARDIOVASCULAR ACTIVITY PERFORMED FOR 30-90 MINUTES",
  ]) {
    assert.equal(amateur(line), line);
  }
  assert.equal(amateur("10x Goblet squat @ 71# KB + 100m sprint"), "6x Goblet squat @ 71# KB + 100m sprint");
  assert.equal(amateur("20x Lunge Steps @ 2x 24# KB"), "12x Lunge Steps @ 2x 24# KB");
  assert.equal(amateur("4x KB Pull @ 2x KB"), "2x KB Pull @ 2x KB");
});

test("list markers are kept", () => {
  assert.equal(amateur("13. 70x Push Press @ 65-75#"), "13. 42x Push Press @ 65-75#");
});

test("percentage work, totals and ladder explanations are left alone", () => {
  for (const line of [
    "3x Front Squat @ 85% 1RM",
    "3. Jerk from Rack 80% 3r, 85% 2r, 90% 1r, 85% 2r",
    "3 rounds (24 minutes total)",
    "10x Cauldron (10x each side, 20x total @ 30#)",
    "1-10 repeats add one rep at each successive rung of the ladder up to 10",
  ]) {
    assert.equal(amateur(line), line);
  }
});

test("rep schemes scale but keep their shape", () => {
  assert.equal(amateur("50-40-30-20-10"), "30-24-18-12-6");
  assert.equal(bro("21-15-9"), "17-12-7");
  // A countdown ladder would get repeated steps, so it stays as written.
  assert.equal(amateur("10-9-8-7-6-5-4-3-2-1"), "10-9-8-7-6-5-4-3-2-1");
});

test("'each' counts stay in step with the main count", () => {
  assert.equal(amateur("5x DB Snatch (5 each hand)"), "3x DB Snatch (3 each hand)");
  assert.equal(amateur("10x Jumping lunges (5x each leg)"), "6x Jumping lunges (3x each leg)");
});

test("bad input is safe", () => {
  assert.equal(scaleLine(undefined, 0.6), undefined);
  assert.deepEqual(scaleLines(null, "bro"), []);
  assert.equal(factorFor("__proto__"), SCALE.amateur);
  assert.equal(factorFor("athlete"), 1);
});

test("Horseman auto-scales; CrossFit Football keeps its own levels", () => {
  assert.equal(SOURCES.horseman.autoScale, true);
  assert.equal(SOURCES["crossfit-football"].autoScale, false);
  const jobSpecific = WORKOUTS.find((w) => w.id === "hm-job-specific-1");
  assert.ok(canAutoScale(jobSpecific));
  assert.ok(isScaled(jobSpecific, true));
  assert.equal(isScaled(jobSpecific, false), false);
  assert.deepEqual(blockLines(jobSpecific.blocks[0], "amateur", true).slice(0, 2), [
    "6 rounds",
    "1 Min step up @ 20” box with weight",
  ]);
  assert.equal(blockLines(jobSpecific.blocks[0], "athlete", true)[0], "10 rounds");
});

test("every Horseman line scales without throwing and never gets longer by more than a digit", () => {
  for (const w of WORKOUTS.filter((x) => x.source === "horseman")) {
    for (const block of w.blocks) {
      for (const level of ["amateur", "bro", "athlete"]) {
        const before = block.lines;
        const after = blockLines(block, level, true);
        assert.equal(after.length, before.length, w.id);
        after.forEach((line, i) => assert.ok(line.length <= before[i].length + 1, `${w.id}: ${line}`));
      }
    }
  }
});
