import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BALL_ROUTINE } from "../src/data/ballRoutine.js";
import { WORKOUTS } from "../src/data/workouts.js";
import { blockLines } from "../src/lib/wod.js";
import { buildEntry } from "../src/lib/journal.js";
import { cardTabs, tabSlug } from "../src/lib/tabs.js";

const core = (level) => blockLines(BALL_ROUTINE.blocks.find((b) => b.heading === "Core"), level);

test("ball routine is in the workout list once", () => {
  assert.equal(WORKOUTS.filter((w) => w.id === BALL_ROUTINE.id).length, 1);
});

test("Amateur core skips the moves that need the most balance", () => {
  assert.ok(core("amateur").every((l) => !/knee tuck|ball twist/i.test(l)));
  assert.ok(core("bro").some((l) => /^Knee tuck/.test(l)));
  assert.ok(core("athlete").some((l) => /^Rotating knee tuck/.test(l)));
});

test("credit, safety note and a no-ball option are on the card", () => {
  assert.match(BALL_ROUTINE.notes, /Marinovich & Heus/);
  assert.match(BALL_ROUTINE.notes, /stop if anything pinches/);
  assert.match(BALL_ROUTINE.notes, /No ball\?/);
  assert.doesNotMatch(readFileSync("src/data/ballRoutine.js", "utf8"), /https?:\/\/|youtube|youtu\.be/i);
});

test("the journal can log it", () => {
  const { row, error } = buildEntry({
    userId: "00000000-0000-0000-0000-000000000000",
    date: new Date(2026, 11, 20),
    workoutId: BALL_ROUTINE.id,
    level: "bro",
    completed: true,
    effort: 3,
    notes: "",
  });
  assert.equal(error, undefined);
  assert.equal(row.workout_id, "slo-ball-1");
});

test("its tabs are unique and id-safe", () => {
  const ids = cardTabs(BALL_ROUTINE, true).map(tabSlug);
  assert.deepEqual(ids, ["warm-up", "upper-body", "core", "cool-down"]);
});
