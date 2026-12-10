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

test("rotation alternates programs day to day", () => {
  let previous = null;
  for (let i = 0; i < 60; i++) {
    const w = wod.workoutForDate(WORKOUTS, new Date(2026, 11, 1 + i));
    assert.notEqual(w.source, previous);
    previous = w.source;
  }
});

test("data: 393 workouts, unique ids, valid source and focus", () => {
  const FOCI = new Set(["Strength", "Conditioning", "Run", "Recovery"]);
  assert.equal(WORKOUTS.length, 393);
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
