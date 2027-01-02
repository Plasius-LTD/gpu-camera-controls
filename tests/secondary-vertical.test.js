import { test } from "node:test";
import assert from "node:assert/strict";
import { createCardinalGestures, createSteeringGestures, createDirectedGestures } from "../src/gestures.js";

const alternate = { secondaryVertical: "up-jump-back" };
const legacy = { secondaryVertical: "down-jump-back" };
const factories = [createCardinalGestures, createSteeringGestures];

function begin(factory, options, kind, panel = false) {
  const gestures = factory(options);
  assert.equal(gestures.begin(1, { x: 20, y: 80 }, 10, kind, panel), true);
  if (kind === "touch")
    assert.equal(gestures.begin(2, { x: 60, y: 80 }, 20, kind, panel), true);
  return gestures;
}
function finish(gestures, kind, dx, dy, at = 110, secondDy = dy) {
  const first = gestures.end(1, { x: 20 + dx, y: 80 + dy }, at);
  if (kind === "secondary") return first;
  assert.equal(first, undefined);
  return gestures.end(2, { x: 60 + dx, y: 80 + secondDy }, at + 10);
}

for (const factory of factories) {
  for (const kind of ["touch", "secondary"]) {
    test(factory.name + " " + kind + " explicitly chooses vertical orientation without changing legacy or horizontal/tap", () => {
      for (const options of [undefined, {}, legacy]) {
        assert.equal(finish(begin(factory, options, kind), kind, 0, -50)?.type, "about-face");
        assert.equal(finish(begin(factory, options, kind), kind, 0, 50)?.type, "jump-back");
      }
      for (const [dx, dy, expected] of [
        [0, -50, "jump-back"], [0, 50, "about-face"],
        [-50, 0, "turn-left"], [50, 0, "turn-right"], [0, 0, "context"],
      ]) {
        const gestures = begin(factory, alternate, kind);
        // Release only: no premature gesture before every contact is up.
        assert.equal(gestures.update(1, { x: 20 + dx, y: 80 + dy }, 60), undefined);
        if (kind === "touch")
          assert.equal(gestures.update(2, { x: 60 + dx, y: 80 + dy }, 70), undefined);
        const result = finish(gestures, kind, dx, dy);
        assert.deepEqual(result, { type: expected, x: (kind === "touch" ? 40 : 20) + dx, y: 80 + dy });
        assert.equal(gestures.end(1, { x: 20 + dx, y: 80 + dy }, 145), undefined);
        assert.equal(gestures.sample(400), undefined);
      }
    });

    test(factory.name + " " + kind + " alternate orientation preserves owner/cancel/look/ambiguous semantics", () => {
      assert.equal(finish(begin(factory, alternate, kind), kind, 55, 55), undefined);
      assert.equal(finish(begin(factory, alternate, kind), kind, 0, -31), undefined);
      assert.equal(finish(begin(factory, alternate, kind, true), kind, 0, -80), undefined);
      const held = begin(factory, alternate, kind);
      assert.equal(held.sample(300), undefined);
      assert.equal(held.update(1, { x: 90, y: 80 }, 310)?.type, "look");
      assert.equal(finish(held, kind, 70, -50, 330), undefined);
      const cancelled = begin(factory, alternate, kind);
      assert.equal(cancelled.end(1, { x: 20, y: 30 }, 90, true), undefined);
      assert.equal(finish(cancelled, kind, 0, -50), undefined);
      assert.equal(cancelled.sample(400), undefined);
      const reset = begin(factory, alternate, kind);
      reset.reset();
      assert.equal(finish(reset, kind, 0, -50), undefined);
      assert.equal(reset.sample(400), undefined);
      if (kind === "touch") {
        assert.equal(finish(begin(factory, alternate, kind), kind, 0, -50, 110, 50), undefined);
      }
    });
  }

  for (const primaryKind of ["mouse", "touch"]) {
    test(factory.name + " " + primaryKind + " primary world input remains the same with alternate orientation", () => {
      for (const [dx, dy, action] of [[0, 0, "interact"], [0, -50, "rise"], [0, 50, "crouch"]]) {
        const g = factory(alternate);
        g.begin(0, { x: 100, y: 100 }, 0, primaryKind);
        assert.equal(g.end(0, { x: 100 + dx, y: 100 + dy }, 100)?.type, action);
      }
      const g = factory(alternate);
      g.begin(0, { x: 100, y: 100 }, 0, primaryKind);
      const defaultGesture = factory();
      defaultGesture.begin(0, { x: 100, y: 100 }, 0, primaryKind);
      assert.deepEqual(g.sample(270), defaultGesture.sample(270));
      g.update(0, { x: 153, y: 110 }, 300);
      defaultGesture.update(0, { x: 153, y: 110 }, 300);
      assert.deepEqual(g.sample(300), defaultGesture.sample(300));
      assert.equal(g.end(0, { x: 153, y: 110 }, 400), undefined);
      assert.equal(g.sample(401), undefined);
      const panel = factory(alternate);
      panel.begin(9, { x: 0, y: 0 }, 0, primaryKind, true);
      assert.equal(panel.end(9, { x: 0, y: 0 }, 70)?.type, "surface");
    });
  }

  test(factory.name + " validates orientation once; changed options cannot reinterpret active input", () => {
    for (const invalid of [
      null, 1, "up-jump-back", [], { invalid: true },
      { secondaryVertical: "inverted" }, { secondaryVertical: null },
      { secondaryVertical: false }, { [Symbol("unknown")]: true },
      Object.create({ secondaryVertical: "up-jump-back" }),
    ]) assert.throws(() => factory(invalid), TypeError);
    const accessor = Object.defineProperty({}, "secondaryVertical", {
      enumerable: true, get() { throw new Error("must not invoke accessor"); },
    });
    assert.throws(() => factory(accessor), TypeError);
    const hidden = Object.defineProperty({}, "secondaryVertical", {
      enumerable: false, value: "up-jump-back",
    });
    assert.throws(() => factory(hidden), TypeError);
    const plainRecord = Object.assign(Object.create(null), alternate);
    assert.equal(finish(begin(factory, plainRecord, "secondary"), "secondary", 0, -60)?.type, "jump-back");
    const config = { secondaryVertical: "up-jump-back" };
    const gesture = begin(factory, config, "secondary");
    config.secondaryVertical = "down-jump-back";
    assert.equal(finish(gesture, "secondary", 0, -60)?.type, "jump-back");
    assert.equal(finish(begin(factory, { secondaryVertical: undefined }, "secondary"), "secondary", 0, -60)?.type, "about-face");
  });
}

test("unchanged directed profile still maps secondary up to backwards and down about-face", () => {
  assert.equal(finish(begin(createDirectedGestures, undefined, "secondary"), "secondary", 0, -50)?.type, "jump-back");
  assert.equal(finish(begin(createDirectedGestures, undefined, "secondary"), "secondary", 0, 50)?.type, "about-face");
});
