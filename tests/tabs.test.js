import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as tabs from "../src/lib/tabs.js";
import { WORKOUTS } from "../src/data/workouts.js";

const workout = { blocks: [{ heading: "Strength" }, { heading: "Conditioning" }] };

test("warm-up first, then each section", () => {
  assert.deepEqual(tabs.cardTabs(workout, true), ["Warm-up", "Strength", "Conditioning"]);
  assert.deepEqual(tabs.cardTabs(workout, false), ["Strength", "Conditioning"]);
  assert.deepEqual(tabs.cardTabs(null, true), ["Warm-up"]);
});

test("picked tab is kept only if this workout has it", () => {
  const list = tabs.cardTabs(workout, true);
  assert.equal(tabs.activeTab(list, "Conditioning"), "Conditioning");
  assert.equal(tabs.activeTab(list, "Part 3"), "Warm-up");
  assert.equal(tabs.activeTab(list, null), "Warm-up");
});

test("keyboard: arrows wrap, Home and End jump, other keys ignored", () => {
  assert.equal(tabs.tabKeyMove("ArrowRight", 2, 3), 0);
  assert.equal(tabs.tabKeyMove("ArrowLeft", 0, 3), 2);
  assert.equal(tabs.tabKeyMove("Home", 2, 3), 0);
  assert.equal(tabs.tabKeyMove("End", 0, 3), 2);
  assert.equal(tabs.tabKeyMove("Enter", 0, 3), null);
  assert.equal(tabs.tabKeyMove("ArrowRight", 0, 0), null);
});

test("every workout gets unique, id-safe tabs", () => {
  for (const w of WORKOUTS) {
    const ids = tabs.cardTabs(w, true).map(tabs.tabSlug);
    assert.equal(new Set(ids).size, ids.length, w.id);
    for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, w.id);
  }
});

test("the card builds its tabs with cardTabs, and each panel has a heading", () => {
  assert.match(readFileSync("src/components/WorkoutCard.jsx", "utf8"), /cardTabs\(workout/);
  assert.match(readFileSync("src/components/WorkoutTabs.jsx", "utf8"), /<h3 className="sr-only">/);
});
