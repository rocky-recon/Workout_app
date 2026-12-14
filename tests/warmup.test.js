import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as wu from "../src/lib/warmup.js";
import * as data from "../src/data/warmups.js";
import { WORKOUTS } from "../src/data/workouts.js";
import { addDays, workoutForDate } from "../src/lib/wod.js";

const MONDAY = new Date(2026, 11, 14);
const forDate = (date, level = "bro") => wu.warmupForDate(date, workoutForDate(WORKOUTS, date), level);
const days = (n) => Array.from({ length: n }, (_, i) => addDays(MONDAY, i));

test("same date gives the same warm-up", () => {
  assert.deepEqual(forDate(MONDAY), forDate(new Date(2026, 11, 14, 23, 59)));
});

test("warm-up changes every training day", () => {
  let previous = null;
  for (const date of days(120)) {
    const w = forDate(date);
    if (!w) {
      previous = null;
      continue;
    }
    if (previous) {
      assert.notEqual(w.steps[0].lines[0], previous.steps[0].lines[0], "raise repeats");
      assert.notDeepEqual(w.steps[1].lines, previous.steps[1].lines, "mobility repeats");
    }
    previous = w;
  }
});

test("rest day (Wednesday) has no warm-up", () => {
  assert.equal(forDate(new Date(2026, 11, 16)), null);
  assert.equal(wu.warmupForDate(MONDAY, null, "bro"), null);
});

test("lift day: four steps, ramp-up primer, no repeated moves", () => {
  const w = forDate(MONDAY);
  assert.deepEqual(w.steps.map((s) => s.label), ["Raise", "Mobilize", "Activate", "Prime"]);
  assert.equal(w.steps[1].lines.length, wu.COUNTS.mobilize);
  assert.equal(new Set(w.steps[1].lines).size, wu.COUNTS.mobilize);
  assert.equal(new Set(w.steps[2].lines).size, wu.COUNTS.activate);
  assert.deepEqual(w.steps[3].lines, data.PRIME.Lift);
  assert.equal(w.ball.length, wu.COUNTS.ball);
  assert.ok(w.ball.every((m) => data.ballMovesFor("bro").includes(m)));
});

test("athlete gets the extra primer", () => {
  const w = forDate(MONDAY, "athlete");
  assert.equal(w.steps[3].lines.at(-1), data.ATHLETE_PRIME.Lift);
  assert.ok(!forDate(MONDAY, "amateur").steps[3].lines.includes(data.ATHLETE_PRIME.Lift));
});

test("recovery day: easy steps only, no ball swap", () => {
  const w = forDate(new Date(2026, 11, 20));
  assert.equal(w.recovery, true);
  assert.deepEqual(w.steps.map((s) => s.label), ["Raise", "Mobilize"]);
  assert.equal(w.ball.length, 0);
});

test("primer follows the workout type", () => {
  assert.equal(wu.primeKind({ id: "hm-endurance-1", focus: "Run", blocks: [] }, "Cardio"), "Run");
  assert.equal(wu.primeKind({ id: "x", focus: "Strength", blocks: [] }, "Lift"), "Lift");
  assert.equal(wu.primeKind({ id: "x", focus: "Conditioning", blocks: [] }, "Cardio"), "Cardio");
});

test("ball moves are credited, and nothing links out", () => {
  assert.match(data.BALL_CREDIT, /Dynamic Workout System/);
  assert.match(data.BALL_CREDIT, /Marinovich & Heus/);
  assert.match(readFileSync("src/App.jsx", "utf8"), /BALL_CREDIT/);
  assert.match(readFileSync("src/components/Warmup.jsx", "utf8"), /BALL_CREDIT/);
  const text = readFileSync("src/data/warmups.js", "utf8");
  assert.doesNotMatch(text, /https?:\/\/|youtube|youtu\.be/i);
});

test("step 1 doesn't lock to a weekday: Mondays vary week to week", () => {
  const mondays = Array.from({ length: 26 }, (_, i) => forDate(addDays(MONDAY, 7 * i)).steps[0].lines[0]);
  assert.ok(new Set(mondays).size >= 4, `only ${new Set(mondays).size} different Monday raises`);
});

test("step 1 uses every option once per cycle, never twice in a row", () => {
  const n = data.RAISE.length;
  for (let cycle = 0; cycle < 50; cycle++) {
    const start = (Math.ceil(20000 / n) + cycle) * n; // cycles start on multiples of n
    const used = Array.from({ length: n }, (_, i) => wu.raiseFor(start + i));
    assert.equal(new Set(used).size, n, `cycle ${cycle}`);
  }
  for (let day = 20000; day < 21000; day++) assert.notEqual(wu.raiseFor(day), wu.raiseFor(day + 1), `day ${day}`);
});

test("Amateur only gets the easier ball moves", () => {
  const easy = data.BALL.filter((m) => m.easy).map((m) => m.text);
  assert.ok(easy.length >= wu.COUNTS.ball);
  assert.deepEqual(data.ballMovesFor("amateur"), easy);
  assert.equal(data.ballMovesFor("athlete").length, data.BALL.length);
  for (const date of days(60)) {
    const w = forDate(date, "amateur");
    if (w) assert.ok(w.ball.every((m) => easy.includes(m)), date.toDateString());
  }
});

test("machine options say what to do without the machine", () => {
  for (const line of data.RAISE.filter((l) => /^(Row|Bike)/.test(l))) assert.match(line, /any easy cardio/, line);
});
