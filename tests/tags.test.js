import { test } from "node:test";
import assert from "node:assert/strict";
import { HORSEMAN_TYPES, TYPES, horsemanCategory, workoutTypes } from "../src/lib/tags.js";
import { WORKOUTS } from "../src/data/workouts.js";

const byId = (id) => WORKOUTS.find((w) => w.id === id);

test("Job Specific shows Conditioning, then Strength", () => {
  assert.deepEqual(workoutTypes(byId("hm-job-specific-1")), ["Conditioning", "Strength"]);
});

test("CrossFit Football takes its types from its sections", () => {
  assert.deepEqual(workoutTypes(byId("cfb-01-w1-d1")), ["Strength", "Conditioning"]);
  const conditioningOnly = WORKOUTS.find(
    (w) => w.source === "crossfit-football" && w.blocks.length === 1
  );
  assert.deepEqual(workoutTypes(conditioningOnly), ["Conditioning"]);
});

test("horsemanCategory reads the id and rejects anything else", () => {
  assert.equal(horsemanCategory("hm-power-endurance-12"), "power-endurance");
  assert.equal(horsemanCategory("cfb-01-w1-d1"), null);
  assert.equal(horsemanCategory(undefined), null);
  assert.equal(horsemanCategory("hm-__proto__-1"), null);
});

test("every workout gets 1-2 known types, main focus first", () => {
  for (const w of WORKOUTS) {
    const types = workoutTypes(w);
    assert.ok(types.length >= 1 && types.length <= 2, `${w.id}: ${types}`);
    assert.equal(types[0], w.focus, w.id);
    for (const t of types) assert.ok(TYPES.includes(t), `${w.id}: ${t}`);
  }
});

test("every Horseman category has a mapping", () => {
  for (const w of WORKOUTS.filter((x) => x.source === "horseman")) {
    const category = horsemanCategory(w.id);
    assert.ok(Object.hasOwn(HORSEMAN_TYPES, category), `${w.id}: no mapping for ${category}`);
  }
});

test("bad input is safe", () => {
  assert.deepEqual(workoutTypes(null), []);
  assert.deepEqual(workoutTypes({ focus: "<script>", blocks: [{ heading: "Strength" }] }), ["Strength"]);
});
