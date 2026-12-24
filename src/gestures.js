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
