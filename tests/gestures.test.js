import { test } from "node:test";
import assert from "node:assert/strict";
import { createTouchLocomotionGestures } from "../src/gestures.js";

const p = (x = 100, y = 100) => ({ x, y });
const create = () => createTouchLocomotionGestures({ holdMs: 270, deadZonePx: 13, swipePx: 32, maxTapMs: 330 });

test("forward hold excludes earlier jitter, steers horizontally and never strafes", () => {
  const g = create();
  assert.equal(g.begin(1, p(), 0), true);
  g.update(1, p(105, 103));
  assert.equal(g.sample(269), 0);
  assert.equal(g.sample(270), 1);
  assert.deepEqual(g.update(1, p(145, 130)), { type: "turn", dx: 40 });
  assert.equal(g.sample(280), 1);
  assert.deepEqual(g.update(1, p(125, 150)), { type: "turn", dx: -20 });
  assert.equal(g.update(1, p(125, 180)), undefined);
  assert.equal(g.end(1, p(125, 180), 320), undefined);
  assert.equal(g.sample(1000), 0);
});

test("two-finger reverse becomes incremental look and blocks the remaining finger", () => {
  const g = create();
  g.begin(1, p(110, 100), 0); g.begin(2, p(145, 100), 15);
  assert.equal(g.sample(284), 0);
  assert.equal(g.sample(285), -1);
  assert.equal(g.update(1, p(112, 101)), undefined);
  assert.deepEqual(g.update(2, p(185, 140)), { type: "look", dx: 21, dy: 20.5 });
  assert.equal(g.sample(300), 0);
  assert.deepEqual(g.update(2, p(189, 142)), { type: "look", dx: 2, dy: 1 });
  assert.equal(g.end(2, p(), 301), undefined);
  assert.equal(g.update(1, p(120, 100)), undefined);
  assert.equal(g.sample(2000), 0);
  g.end(1, p(), 2100);
  g.begin(3, p(), 2300);
  assert.equal(g.sample(2570), 1);
});

test("tap and four neutral swipe directions respect exact thresholds", () => {
  for (const [x, y, direction] of [[0, -32, "up"], [0, 32, "down"], [-32, 0, "left"], [32, 0, "right"]]) {
    const g = create(); g.begin(1, p(), 0); g.update(1, p(100 + x, 100 + y));
    assert.equal(g.sample(400), 0);
    assert.deepEqual(g.end(1, p(100 + x, 100 + y), 401), { type: "swipe", direction });
  }
  const g = create(); g.begin(1, p(), 0);
  assert.deepEqual(g.end(1, p(112, 100), 329), { type: "tap" });
  g.begin(1, p(), 400); assert.equal(g.end(1, p(), 730), undefined);
  g.begin(1, p(), 800); g.update(1, p(113, 100));
  assert.equal(g.end(1, p(), 900), undefined); // Dragging back is not a tap.
  g.begin(1, p(), 1000); g.update(1, p(113, 100));
  assert.equal(g.sample(1500), 0);
  assert.equal(g.end(1, p(131, 100), 1501), undefined);
});

test("a second contact starts a fresh hold, cancellation and reset neutralize motion", () => {
  const g = create(); g.begin(1, p(), 0); assert.equal(g.sample(270), 1);
  g.begin(2, p(140, 100), 300); assert.equal(g.sample(301), 0);
  assert.equal(g.sample(570), -1);
  g.end(2, p(), 600, true); assert.equal(g.sample(2000), 0);
  g.reset(); g.begin(1, p(), 0); assert.equal(g.sample(270), 1);
  assert.equal(g.end(1, p(), 300, true), undefined);
  g.begin(1, p(), 400); assert.equal(g.sample(670), 1);
  g.reset(); assert.equal(g.sample(900), 0);
  assert.equal(g.update(1, p(200, 100)), undefined);
});

test("third contact blocks all gestures until release; overflow requires explicit reset", () => {
  const g = create();
  for (let id = 1; id <= 3; id++) g.begin(id, p(), id);
  assert.equal(g.sample(1000), 0);
  assert.equal(g.update(1, p(200, 200)), undefined);
  g.end(3, p(), 1100); g.end(2, p(), 1101); g.end(1, p(), 1102);
  g.begin(1, p(), 1200); assert.equal(g.sample(1470), 1);
  g.reset();
  for (let id = 1; id <= 4; id++) g.begin(id, p(), id);
  for (let id = 1; id <= 4; id++) g.end(id, p(), 10 + id);
  g.begin(5, p(), 100); assert.equal(g.sample(1000), 0);
  g.reset(); g.begin(5, p(), 0); assert.equal(g.sample(270), 1);
});

test("unknown contacts and duplicate down cannot steal or restart a hold", () => {
  const g = create(); g.begin(1, p(), 0);
  assert.equal(g.begin(1, p(500, 500), 200), false);
  assert.equal(g.update(99, p(500, 500)), undefined);
  assert.equal(g.end(99, p(), 250), undefined);
  assert.equal(g.sample(270), 1);
  assert.deepEqual(g.update(1, p(110, 100)), { type: "turn", dx: 10 });
});

test("point mutation cannot change internal anchors or manufacture steering", () => {
  const g = create(), point = p(); g.begin(1, point, 0); point.x = 900;
  g.sample(270); const next = p(110, 100);
  assert.deepEqual(g.update(1, next), { type: "turn", dx: 10 }); next.x = 800;
  assert.deepEqual(g.update(1, p(120, 100)), { type: "turn", dx: 10 });
});

test("malformed active samples stop movement; finite time cannot run backwards", () => {
  for (const bad of [null, {}, { x: NaN, y: 0 }, { x: Infinity, y: 0 }, { x: 1e6 + 1, y: 0 }, { x: "1", y: 2 }]) {
    const g = create(); g.begin(1, p(), 0); g.sample(270);
    assert.equal(g.update(1, bad), undefined); assert.equal(g.sample(300), 0);
    g.end(1, p(), 400); g.begin(2, p(), 500); assert.equal(g.sample(770), 1);
  }
  for (const bad of [-1, NaN, Infinity, "300", Number.MAX_SAFE_INTEGER + 1]) {
    const g = create(); g.begin(1, p(), 0); g.sample(270);
    assert.equal(g.sample(bad), 0); assert.equal(g.sample(400), 0);
  }
  const g = create(); g.begin(1, p(), 100); g.sample(400);
  assert.equal(g.sample(399), 0); assert.equal(g.sample(500), 0);
});

test("invalid down and up fail closed without retaining an unbounded contact set", () => {
  for (const id of [-1, NaN, Infinity, "1", Number.MAX_SAFE_INTEGER + 1]) {
    const g = create(); assert.equal(g.begin(id, p(), 0), false); assert.equal(g.sample(500), 0);
  }
  for (const [point, at] of [[null, 0], [p(), -1], [p(), NaN]]) {
    const g = create(); g.begin(1, p(), 0); g.sample(270);
    assert.equal(g.begin(2, point, at), false); assert.equal(g.sample(500), 0);
  }
  for (const [point, at] of [[null, 300], [p(), -1], [p(), NaN]]) {
    const g = create(); g.begin(1, p(), 0); g.sample(270);
    assert.equal(g.end(1, point, at), undefined); assert.equal(g.sample(1000), 0);
    g.begin(2, p(), 1100); assert.equal(g.sample(1370), 1);
  }
  const g = create(); g.begin(1, p(), 100);
  assert.equal(g.end(1, p(), 99), undefined);
  assert.equal(g.sample(1000), 0);
});

test("options are bounded, strict, copied, and independent between consumers", () => {
  for (const options of [null, [], { nope: 1 }, { holdMs: 0 }, { holdMs: NaN }, { holdMs: 10001 }, { deadZonePx: 0 }, { swipePx: 1 }, { maxTapMs: Infinity }, { holdMs: "5" }]) {
    assert.throws(() => createTouchLocomotionGestures(options), /options/u);
  }
  const options = { holdMs: 100, deadZonePx: 2, swipePx: 5, maxTapMs: 30 };
  const g = createTouchLocomotionGestures(options); options.holdMs = 1000;
  g.begin(1, p(), 0); assert.equal(g.sample(100), 1);
  const other = createTouchLocomotionGestures(); other.begin(1, p(), 0);
  assert.equal(other.sample(100), 0); assert.equal(g.sample(101), 1);
});
