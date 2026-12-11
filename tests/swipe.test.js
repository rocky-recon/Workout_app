import { test } from "node:test";
import assert from "node:assert/strict";
import { swipeDirection } from "../src/lib/swipe.js";

const W = 375;
const at = (x, y, t = 0) => ({ x, y, t });

test("swipe left goes to the next day, swipe right to the previous day", () => {
  assert.equal(swipeDirection(at(250, 300), at(150, 310, 200), W), "next");
  assert.equal(swipeDirection(at(120, 300), at(220, 290, 200), W), "previous");
});

test("scrolling the workout is never a day change", () => {
  assert.equal(swipeDirection(at(200, 500), at(170, 200, 200), W), null);
  // Diagonal: not clearly sideways.
  assert.equal(swipeDirection(at(250, 300), at(170, 360, 200), W), null);
});

test("short, slow or edge swipes are ignored", () => {
  assert.equal(swipeDirection(at(200, 300), at(160, 300, 100), W), null); // too short
  assert.equal(swipeDirection(at(250, 300), at(100, 300, 1200), W), null); // too slow
  assert.equal(swipeDirection(at(10, 300), at(200, 300, 100), W), null); // left edge (back)
  assert.equal(swipeDirection(at(370, 300), at(200, 300, 100), W), null); // right edge
});

test("missing points are safe", () => {
  assert.equal(swipeDirection(null, at(0, 0), W), null);
  assert.equal(swipeDirection(at(0, 0), undefined, W), null);
});
