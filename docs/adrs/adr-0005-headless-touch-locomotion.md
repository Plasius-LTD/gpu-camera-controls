# ADR 0005: Optional headless touch locomotion gestures

Status: Accepted, 2026-12-24.

Touch hold/turn and multi-contact reverse/look recognition is reusable input
behavior, rather than authored game content. Add an optional `./gestures` entry
point with executable runtime and matching declarations, without changing the
default camera controller. Do not add DOM/React/renderer coupling or game actions.
The host samples held movement and maps neutral swipes to its own actions.

Use bounded contact state, copied points, strict options, explicit cancellation
and fail-closed malformed active input. No hidden timers or global resources.
Camera math continues to belong to `gpu-camera`. Host lifecycle and focus
remain the responsibility of `game-runtime/browser` or equivalent integration.

This permits independent clients to share the actual gesture algorithm, removes
private copies after approved release, and avoids bringing camera/XR code into
headless consumers that need only this subpath. Existing interactions stay
backwards compatible. See [design](../design/touch-locomotion-gestures.md).

### Directed profile, 2027-01-01

A second exported factory uses the same coordinate space and lifecycle. A
secondary gesture is two touch contacts or a secondary mouse pointer. Retain
the original factory unchanged because reverse walking and tap semantics
are incompatible. Travel is normalized, not a multiplier for diagonal speed.
Capture is sticky until release. A captured secondary drag can change gaze
but can never commit a world action. Cancel on ownership loss. The package
does not choose a combat target or grant an ability.

### Cardinal profile

An opt-in profile keeps the original directed action union source-compatible.
Delay free horizontal look until the hold boundary so a short stroke cannot
produce both a continuous pan and a turn. Keep the panel look-away exception
and suppress world actions over captured surfaces. The game chooses the angle.
