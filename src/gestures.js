const DEFAULTS = Object.freeze({ holdMs: 270, deadZonePx: 13, swipePx: 32, maxTapMs: 330 });
const validTime = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
const validId = (value) => Number.isSafeInteger(value) && value >= 0;
const validPoint = (point) => point !== null && typeof point === "object"
  && typeof point.x === "number" && Number.isFinite(point.x) && Math.abs(point.x) <= 1e6
  && typeof point.y === "number" && Number.isFinite(point.y) && Math.abs(point.y) <= 1e6;
const copyPoint = (point) => ({ x: point.x, y: point.y });

/** Headless, per-surface hold/turn and two-contact reverse/look recognizer.
 * The host supplies CSS pixel coordinates and one monotonic millisecond clock.
 * Reset on blur, visibility loss, surface removal or input ownership changes.
 */
export function createTouchLocomotionGestures(options = {}) {
  if (options === null || typeof options !== "object" || Array.isArray(options)
    || Object.keys(options).some((key) => !Object.hasOwn(DEFAULTS, key))) {
    throw new TypeError("Invalid touch gesture options.");
  }
  const settings = { ...DEFAULTS, ...options };
  if (Object.values(settings).some((value) => typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > 10000)
    || settings.swipePx < settings.deadZonePx) {
    throw new TypeError("Invalid touch gesture options.");
  }

  const points = new Map();
  let mode = "idle", beganAt = 0, sampledAt = 0;
  let anchor = { x: 0, y: 0 }, last = anchor, furthest = 0, overflow = false;
  const block = () => { mode = "blocked"; };
  const center = () => {
    let x = 0, y = 0;
    for (const point of points.values()) { x += point.x; y += point.y; }
    return { x: x / points.size, y: y / points.size };
  };

  return {
    begin(id, point, at) {
      if (!validId(id) || !validPoint(point) || !validTime(at)) { block(); return false; }
      if (points.has(id)) return false;
      // At most three contacts are retained. An overflow is an explicit reset
      // boundary: untracked contacts must never allow another walking hold.
      if (points.size >= 3) { overflow = true; block(); return false; }
      points.set(id, copyPoint(point));
      if (mode !== "blocked") {
        mode = points.size === 1 ? "one" : points.size === 2 ? "two" : "blocked";
        beganAt = sampledAt = at; anchor = last = center(); furthest = 0;
      }
      return true;
    },
    update(id, point) {
      if (!points.has(id)) return;
      if (!validPoint(point)) { block(); return; }
      points.set(id, copyPoint(point));
      if (points.size === 1 && mode === "one-hold") {
        const dx = point.x - last.x; last = copyPoint(point);
        return dx ? { type: "turn", dx } : undefined;
      }
      if (points.size === 1 && (mode === "one" || mode === "one-drag")) {
        furthest = Math.max(furthest, Math.hypot(point.x - anchor.x, point.y - anchor.y));
        if (furthest >= settings.deadZonePx) mode = "one-drag";
      }
      if (points.size === 2 && (mode === "two" || mode === "two-hold" || mode === "look")) {
        const c = center();
        if (mode !== "look" && Math.hypot(c.x - anchor.x, c.y - anchor.y) >= settings.deadZonePx) {
          mode = "look"; last = anchor;
        }
        if (mode === "look") {
          const gesture = { type: "look", dx: c.x - last.x, dy: c.y - last.y }; last = c;
          return gesture;
        }
      }
    },
    sample(at) {
      if (points.size === 0) return 0;
      if (!validTime(at) || at < sampledAt) { block(); return 0; }
      sampledAt = at;
      if (mode === "one" && at - beganAt >= settings.holdMs) { mode = "one-hold"; last = center(); }
      if (mode === "two" && at - beganAt >= settings.holdMs) mode = "two-hold";
      return mode === "one-hold" ? 1 : mode === "two-hold" ? -1 : 0;
    },
    end(id, point, at, cancelled = false) {
      if (!points.has(id)) return;
      let gesture;
      if (points.size === 1 && cancelled === false && validPoint(point) && validTime(at) && at >= beganAt
        && (mode === "one" || mode === "one-drag")) {
        const dx = point.x - anchor.x, dy = point.y - anchor.y, distance = Math.hypot(dx, dy);
        if (distance >= settings.swipePx) {
          gesture = { type: "swipe", direction: Math.abs(dx) > Math.abs(dy)
            ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down") };
        } else if (distance < settings.deadZonePx && furthest < settings.deadZonePx && at - beganAt < settings.maxTapMs) {
          gesture = { type: "tap" };
        }
      }
      points.delete(id);
      mode = points.size === 0 && !overflow ? "idle" : "blocked";
      return gesture;
    },
    reset() {
      points.clear(); mode = "idle"; overflow = false; beganAt = sampledAt = furthest = 0;
      anchor = last = { x: 0, y: 0 };
    },
  };
}

/** Directed walking with a release-only short stroke and secondary look. */
export function createDirectedGestures() {
  return directed(false);
}

// Resolve the optional orientation once, before any gesture begins. Do not
// read accessors or retain the options object during input processing.
function secondaryUpJumpsBack(options) {
  if (options === undefined) return false;
  const invalid = () => new TypeError("Invalid cardinal gesture options.");
  if (options === null || typeof options !== "object"
    || ![Object.prototype, null].includes(Object.getPrototypeOf(options)))
    throw invalid();
  const keys = Reflect.ownKeys(options);
  if (!keys.length) return false;
  if (keys.length !== 1 || keys[0] !== "secondaryVertical") throw invalid();
  const descriptor = Object.getOwnPropertyDescriptor(options, "secondaryVertical");
  if (!descriptor?.enumerable || !Object.hasOwn(descriptor, "value")) throw invalid();
  const value = descriptor.value;
  if (value === undefined || value === "down-jump-back") return false;
  if (value === "up-jump-back") return true;
  throw invalid();
}

/** Horizontal flicks resolve once, on release. Hold to look around. */
export function createCardinalGestures(options) {
  return directed(true, false, secondaryUpJumpsBack(options));
}

/** Forward-only walking with horizontal drag controlling a normalized yaw rate. */
export function createSteeringGestures(options) {
  return directed(true, true, secondaryUpJumpsBack(options));
}

function directed(cardinal, steer = false, upJumpsBack = false) {
  const fingers = new Map();
  const down = new Set();
  const { holdMs, deadZonePx, swipePx } = DEFAULTS;
  let mode, start, clock, last, source, captured, secondary, first;
  function reset() {
    fingers.clear();
    down.clear();
    mode = "idle";
    clock = start = 0;
    captured = secondary = false;
    last = first = source = undefined;
  }
  reset();
  const block = () => { mode = "blocked"; return false; };
  function tick(at) {
    if (mode === "blocked" || !validTime(at) || at < clock) return block();
    clock = at;
    if (mode === "pending" && at - start >= holdMs) {
      if (secondary) mode = "look";
      else if (!captured && first.travel < deadZonePx) mode = "walk";
      else mode = "spent";
    }
    return true;
  }
  function center() {
    const p = { x: 0, y: 0 };
    for (const f of fingers.values()) { p.x += f.x; p.y += f.y; }
    return { x: p.x / fingers.size, y: p.y / fingers.size };
  }
  function update(id, point, at) {
    const f = fingers.get(id);
    if (!f || f.up || !tick(at)) return;
    if (!validPoint(point)) { block(); return; }
    f.x = point.x; f.y = point.y;
    f.travel = Math.max(f.travel, Math.hypot(f.x - f.origin.x, f.y - f.origin.y));
    if (!secondary || mode === "ending") return;
    const c = center();
    const dx = c.x - last.x, dy = c.y - last.y;
    if ((!cardinal || captured) && mode === "pending" && Math.abs(dx) >= deadZonePx && Math.abs(dx) >= Math.abs(dy)) mode = "look";
    if (mode === "look") {
      last = c;
      if (dx || dy) return { type: "look", dx, dy };
    }
  }
  return {
    begin(id, point, at, kind = "touch", panel = false) {
      if (validId(id)) down.add(id);
      if (!validId(id) || !validPoint(point) || !tick(at) || !["touch","mouse","secondary"].includes(kind)
        || fingers.has(id) || fingers.size >= 2) return block();
      if (first && (source !== "touch" || kind !== source || first.up)) return block();
      const transfer = first && (mode !== "pending" || first.travel >= deadZonePx);
      const f = { ...copyPoint(point), origin: copyPoint(point), travel: 0, up: false };
      if (!first) { first = f; start = at; source = kind; }
      fingers.set(id, f);
      captured ||= Boolean(panel);
      secondary = kind === "secondary" || fingers.size === 2;
      last = center();
      mode = transfer ? "look" : "pending";
      return true;
    },
    update,
    sample(at) {
      if (!first || !tick(at) || mode !== "walk") return;
      const dx = first.x - first.origin.x, dy = first.y - first.origin.y;
      if (steer) {
        // Hold the requested rate between input events. Integrate on the simulation clock.
        const t = Math.min(1, (Math.abs(dx) - deadZonePx) / 80);
        return { forward: 1, turn: t <= 0 ? 0 : Math.sign(dx) * t * t * (3 - 2 * t) };
      }
      const size = Math.hypot(dx, dy);
      return size < deadZonePx ? {forward:1,right:0} : {forward:-dy/size,right:dx/size};
    },
    end(id, point, at, cancelled = false) {
      if (!down.delete(id)) return;
      if (mode === "blocked") {
        if (!down.size) reset();
        return;
      }
      const f = fingers.get(id);
      if (!f || f.up) return;
      if (cancelled) block();
      update(id, point, at);
      f.up = true;
      const stroke = !captured && (mode === "pending" || mode === "ending") && at - start < holdMs;
      const all = [...fingers.values()];
      if (!all.every(item => item.up)) {
        mode = stroke ? "ending" : "blocked";
        return;
      }
      const location = center();
      let type;
      if (stroke) {
        const vertical = sign => all.every(item => sign*(item.y-item.origin.y) >= swipePx &&
          Math.abs(item.x-item.origin.x) < Math.abs(item.y-item.origin.y));
        if (all.every(item => item.travel < deadZonePx)) type = secondary ? "context" : "interact";
        else if (secondary && cardinal) {
          const horizontal = sign => all.every(item => sign*(item.x-item.origin.x) >= swipePx &&
            Math.abs(item.y-item.origin.y) < Math.abs(item.x-item.origin.x));
          if (horizontal(-1)) type = "turn-left";
          else if (horizontal(1)) type = "turn-right";
          else if (vertical(-1)) type = upJumpsBack ? "jump-back" : "about-face";
          else if (vertical(1)) type = upJumpsBack ? "about-face" : "jump-back";
        } else if (vertical(-1)) type = secondary ? "jump-back" : "rise";
        else if (vertical(1)) type = secondary ? "about-face" : "crouch";
      }
      if (captured && !secondary && mode === "pending" && first.travel < deadZonePx) type = "surface";
      reset();
      return type ? { type, ...location } : undefined;
    },
    reset,
  };
}
