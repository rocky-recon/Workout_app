import { test } from "node:test";
import assert from "node:assert/strict";
import * as wod from "../src/lib/wod.js";
import { CREDIT, SOURCES, WORKOUTS } from "../src/data/workouts.js";
import { OPTIONS } from "../src/lib/settings.js";

test("week starts Monday", () => {
  const days = wod.weekDates(new Date(2026, 11, 10));
  assert.equal(wod.toDateKey(days[0]), "2026-12-07");
  assert.equal(wod.toDateKey(days[6]), "2026-12-13");
  assert.equal(days[0].getDay(), 1);
});

test("Sunday belongs to the week before it", () => {
  assert.equal(wod.toDateKey(wod.startOfWeek(new Date(2026, 11, 13))), "2026-12-07");
});

test("week across a month and year boundary", () => {
  const days = wod.weekDates(new Date(2027, 0, 1));
  assert.equal(wod.toDateKey(days[0]), "2026-12-28");
  assert.equal(new Set(days.map(wod.toDateKey)).size, 7);
});

test("week across a daylight saving change", () => {
  const days = wod.weekDates(new Date(2026, 10, 1));
  assert.deepEqual(days.map((d) => d.getDate()), [26, 27, 28, 29, 30, 31, 1]);
});

test("linesForLevel: shared list", () => {
  assert.equal(wod.linesForLevel({ lines: ["a"] }, "athlete")[0], "a");
});

test("linesForLevel: per level, fallback and junk", () => {
  const block = { lines: { amateur: ["A"], bro: ["B"] } };
  assert.deepEqual(wod.linesForLevel(block, "bro"), ["B"]);
  assert.deepEqual(wod.linesForLevel(block, "athlete"), ["A"]);
  assert.deepEqual(wod.linesForLevel(block, "__proto__"), ["A"]);
  assert.deepEqual(wod.linesForLevel({ lines: null }, "bro"), []);
  assert.deepEqual(wod.linesForLevel({ lines: { amateur: "x" } }, "amateur"), []);
});

test("plan: 3 lifting days, 2 cardio days, a rest day and a recovery day, no lifts back to back", () => {
  const kinds = wod.WEEK_PLAN.map((p) => p.kind);
  assert.equal(kinds.filter((k) => k === "Lift").length, 3);
  assert.equal(kinds.filter((k) => k === "Cardio").length, 2);
  assert.deepEqual(kinds.filter((k) => k === "Rest" || k === "Recovery"), ["Rest", "Recovery"]);
  for (let i = 0; i < 7; i++) {
    assert.ok(!(kinds[i] === "Lift" && kinds[(i + 1) % 7] === "Lift"), `lifts back to back on day ${i}`);
  }
});

test("plan: every workout belongs to exactly one group, and no group is empty", () => {
  for (const w of WORKOUTS) {
    const groups = Object.entries(wod.POOLS).filter(([, inGroup]) => inGroup(w));
    assert.equal(groups.length, 1, `${w.id}: ${groups.map(([name]) => name)}`);
  }
  for (const [name, inGroup] of Object.entries(wod.POOLS)) assert.ok(WORKOUTS.some(inGroup), name);
});

test("plan: each day draws from its group; Wednesday is rest", () => {
  const monday = new Date(2026, 11, 7);
  for (let week = 0; week < 20; week++) {
    for (let i = 0; i < 7; i++) {
      const date = wod.addDays(monday, week * 7 + i);
      const plan = wod.planForDate(date);
      const w = wod.workoutForDate(WORKOUTS, date);
      if (plan.pool === null) assert.equal(w, wod.REST_DAY);
      else assert.ok(wod.POOLS[plan.pool](w), `${wod.toDateKey(date)} ${plan.kind}: ${w.id}`);
    }
  }
  assert.equal(wod.planForDate(new Date(2026, 11, 9)).kind, "Rest");
  assert.equal(wod.planForDate(new Date(2026, 11, 13)).day, "Sun");
});

test("plan: same date, same workout; a group never repeats until it is used up", () => {
  const a = wod.workoutForDate(WORKOUTS, new Date(2026, 11, 10, 6));
  const b = wod.workoutForDate(WORKOUTS, new Date(2026, 11, 10, 23));
  assert.equal(a, b);

  // Lifting Mondays and Thursdays share one group of 208, used twice a week, so a full
  // cycle is 104 weeks with no repeats. Cycles start every 104 weeks from Monday 1969-12-29.
  const seen = new Set();
  const groupSize = WORKOUTS.filter(wod.POOLS["cfb-lift"]).length;
  assert.equal(groupSize, 208);
  let date = wod.addDays(new Date(1969, 11, 29), 7 * 104 * 29);
  assert.equal(date.getDay(), 1);
  while (seen.size < groupSize) {
    for (const offset of [0, 3]) {
      const w = wod.workoutForDate(WORKOUTS, wod.addDays(date, offset));
      if (seen.size < groupSize) {
        assert.ok(!seen.has(w.id), `repeat ${w.id} after ${seen.size}`);
        seen.add(w.id);
      }
    }
    date = wod.addDays(date, 7);
  }
});

test("plan: the same workout never comes up twice in a row for a kind of day (20 years)", () => {
  const last = {};
  let date = new Date(2026, 11, 7);
  for (let i = 0; i < 7 * 52 * 20; i++, date = wod.addDays(date, 1)) {
    const plan = wod.planForDate(date);
    if (!plan.pool) continue;
    const w = wod.workoutForDate(WORKOUTS, date);
    assert.notEqual(w.id, last[plan.pool], `${plan.pool} ${wod.toDateKey(date)}`);
    last[plan.pool] = w.id;
  }
});

test("plan: Sunday recovery rotates the two Horseman sessions and the ball routine", () => {
  const sundays = Array.from({ length: 12 }, (_, i) => wod.workoutForDate(WORKOUTS, new Date(2026, 11, 13 + 7 * i)).id);
  assert.deepEqual(new Set(sundays), new Set(["hm-recovery-1", "hm-recovery-2", "slo-ball-1"]));
  for (let i = 1; i < sundays.length; i++) assert.notEqual(sundays[i], sundays[i - 1], `week ${i}`);
});

test("plan: the schedule does not depend on the order of the data file", () => {
  const reversed = [...WORKOUTS].reverse();
  for (let i = 0; i < 60; i++) {
    const date = new Date(2026, 11, 7 + i);
    assert.equal(wod.workoutForDate(reversed, date).id, wod.workoutForDate(WORKOUTS, date).id);
  }
});

test("plan: the order is shuffled, not the file order", () => {
  const order = wod.shuffledOrder(50, "conditioning:0");
  assert.deepEqual([...order].sort((x, y) => x - y), Array.from({ length: 50 }, (_, i) => i));
  assert.notDeepEqual(order, Array.from({ length: 50 }, (_, i) => i));
  assert.deepEqual(order, wod.shuffledOrder(50, "conditioning:0"));
  assert.notDeepEqual(order, wod.shuffledOrder(50, "conditioning:1"));
});

test("max effort: a true 1RM counts, a percentage of one does not, and levels are respected", () => {
  const one = (lines) => ({ blocks: [{ heading: "Strength", lines }] });
  assert.equal(wod.isMaxEffort(one(["Work up to 1RM DL"]), "amateur"), true);
  assert.equal(wod.isMaxEffort(one(["Squat 1 RM"]), "amateur"), true);
  assert.equal(wod.isMaxEffort(one(["3x Press @ 75-80% 1RM"]), "amateur"), false);
  const perLevel = one({ amateur: ["Press 3×5"], bro: ["Press 1 RM"], athlete: ["Press 1 RM"] });
  assert.equal(wod.isMaxEffort(perLevel, "amateur"), false);
  assert.equal(wod.isMaxEffort(perLevel, "bro"), true);
  assert.equal(wod.isMaxEffort(wod.REST_DAY, "amateur"), false);
  assert.equal(wod.isMaxEffort(null, "amateur"), false);
});

test("data: 394 workouts (393 converted + 1 SLO Drip), unique ids, valid source and focus", () => {
  const FOCI = new Set(["Strength", "Conditioning", "Run", "Recovery"]);
  assert.equal(WORKOUTS.length, 394);
  assert.equal(new Set(WORKOUTS.map((w) => w.id)).size, WORKOUTS.length);
  for (const w of WORKOUTS) {
    assert.ok(SOURCES[w.source], w.id);
    assert.ok(FOCI.has(w.focus), w.id);
  }
});

test("data: every block has string lines at every level", () => {
  for (const w of WORKOUTS) {
    for (const b of w.blocks) {
      for (const level of OPTIONS.level) {
        const lines = wod.linesForLevel(b, level);
        assert.ok(lines.length > 0, `${w.id}/${b.heading}/${level}`);
        for (const l of lines) assert.equal(typeof l, "string");
      }
    }
  }
});

test("data: no invisible placeholder characters", () => {
  assert.equal(/[￼​-‍﻿]/.test(JSON.stringify(WORKOUTS)), false);
});

test("data: no leftovers from the original blog (session dates, 'post to comments')", () => {
  const text = JSON.stringify(WORKOUTS);
  assert.equal(/\b20\d\d-\d\d-\d\d\b/.test(text), false);
  assert.equal(/to comments/i.test(text), false);
});

test("data: Horseman titles are neutral '<Category> <n>' names", () => {
  for (const w of WORKOUTS.filter((x) => x.source === "horseman")) {
    assert.match(w.title, /^[A-Z][A-Za-z ]+( \d+)?$/, w.id);
  }
});

test("credit names both programs and says not affiliated", () => {
  assert.match(CREDIT, /CrossFit Football/);
  assert.match(CREDIT, /Horseman/);
  assert.match(CREDIT, /not affiliated/);
});
