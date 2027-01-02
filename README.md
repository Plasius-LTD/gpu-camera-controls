# @plasius/gpu-camera-controls

## Optional headless touch locomotion

Import the small `./gestures` entry point to share hold-to-walk and horizontal
turning without DOM, React, a renderer or camera math. Existing controller
defaults are unchanged. The host owns permission, focus, rollout and action
mapping, and supplies CSS pixels plus a monotonic millisecond clock.

```js
import { createTouchLocomotionGestures } from '@plasius/gpu-camera-controls/gestures';

const gestures = createTouchLocomotionGestures({ holdMs: 270 });
gestures.begin(1, { x: 100, y: 100 }, 0);
gestures.sample(270); // 1: forward; -1: two-finger reverse; 0: neutral
gestures.update(1, { x: 140, y: 100 }); // { type: 'turn', dx: 40 }
gestures.end(1, { x: 140, y: 100 }, 400);
gestures.reset(); // Required on blur, hidden, detach or input ownership loss.
```

Two-contact centroid dragging emits relative `look` and stops reverse. Release
emits a neutral `tap` or directional `swipe`; map those to your product's actions.
After a partial release the remaining contacts are blocked. Three contacts
block input; a fourth requires `reset()` before another gesture. Invalid active
positions/sample times stop held movement. Duplicate/unknown contacts cannot
steal a hold. Retain keyboard/gamepad and assistive alternatives; apply touch
suppression only to the aiming surface, preserving page zoom elsewhere.

Options default to 270ms hold, 13px dead zone, 32px swipe and an exclusive 330ms
tap duration. Values must be positive finite <=10,000 and swipe >= dead zone.
Contact IDs are non-negative safe integers; coordinates finite within
±1,000,000; times finite non-negative <=Number.MAX_SAFE_INTEGER. Samples must
not go backwards. No timers, listeners, logging or additional dependencies.
See the [design](docs/design/touch-locomotion-gestures.md) and
[ADR 0005](docs/adrs/adr-0005-headless-touch-locomotion.md).

[![npm version](https://img.shields.io/npm/v/@plasius/gpu-camera-controls.svg)](https://www.npmjs.com/package/@plasius/gpu-camera-controls)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Plasius-LTD/gpu-camera-controls/ci.yml?branch=main&label=build&style=flat)](https://github.com/Plasius-LTD/gpu-camera-controls/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/Plasius-LTD/gpu-camera-controls)](./LICENSE)
[![Changelog](https://img.shields.io/badge/changelog-md-blue.svg)](./CHANGELOG.md)

Framework-agnostic multimodal camera controls for Plasius GPU renderers.

`@plasius/gpu-camera-controls` is the input and gesture layer for
`@plasius/gpu-camera`. It implements CameraControls-style interaction semantics
without depending on Three.js or importing `camera-controls` source, then
extends them across browser, gamepad, XR controller, XR hand, and external
device inputs.

## Install

```sh
npm install @plasius/gpu-camera-controls @plasius/gpu-camera
```

## Features

- one-finger orbit for editor, third-person, top-down, and inspect views,
- one-finger look for spectator, first-person, and XR views,
- two-finger pinch dolly plus centroid truck/pan,
- three-finger truck/pan alias,
- normalized analog movement and look vectors,
- keyboard, mouse, and standard gamepad fallback inputs,
- versioned jump, crouch, and bounded vertical swim actions,
- cancellable begin/commit/cancel view-mode transitions that preserve a world
  position,
- XR frame ingestion, hand-gesture recognition, and haptic effect queues,
- browser and XR subpath adapters,
- deterministic recording/replay and device diagnostics,
- smooth camera damping,
- terrain-floor clamping plus collision-provider integration.

## Usage

```js
import { createCameraControls } from "@plasius/gpu-camera-controls";
import { createBrowserCameraControlsBindings } from "@plasius/gpu-camera-controls/browser";

const controls = createCameraControls({
  viewMode: "third-person",
  camera: {
    id: "main",
    transform: {
      position: [0, 4, 12],
      target: [0, 1, 0],
      up: [0, 1, 0],
    },
    projection: {
      kind: "perspective",
      fovY: 62,
      near: 0.1,
      far: 1000,
      aspect: 16 / 9,
    },
  },
  terrainFloorProvider: (x, z) => sampleTerrainHeight(x, z),
});

const bindings = createBrowserCameraControlsBindings({
  controller: controls,
  element: canvas,
  pointerTarget: canvas,
  wheelTarget: canvas,
  keyTarget: window,
});
bindings.attach();

function frame(deltaSeconds) {
  bindings.update();
  const cameraFrame = controls.update(deltaSeconds);
  queueCharacterPhysicsInput(cameraFrame.actions);
  render(cameraFrame.camera);
}
```

Character collision, gravity, slopes, buoyancy, and swimming state belong to
`@plasius/gpu-physics`. This package emits normalized intent only.

## Embodied Actions

Every returned frame contains `actions: CameraControlEmbodiedActionsV1`:

```js
const frame = controls.update(deltaSeconds);

queueCharacterPhysicsInput({
  jumpPressed: frame.actions.jump.pressed,
  jumpHeld: frame.actions.jump.active,
  crouch: frame.actions.crouch.active,
  swimVertical: frame.actions.swim.vertical,
});
```

Jump and crouch include `active`, `pressed`, and `released` values so a
fixed-step physics loop can distinguish edges from held input. Swim vertical is
always clamped to `[-1, 1]`; horizontal swim intent continues to use `move`.

Keyboard defaults are Space for jump/swim-up and Control for
crouch/swim-down. Browser action pads use `setJump()`, `setCrouch()`, and
`setSwimVertical()`. Standard gamepad button 0 maps to jump/swim-up and button 1
maps to crouch/swim-down. Existing configurable movement, look, sprint, and
precision bindings remain supported.

## View Transitions

Use the explicit lifecycle when streaming or physics must be coordinated with a
view change:

```js
const transition = controls.beginViewModeTransition({
  id: "overview-to-player",
  to: "first-person",
  preserveWorldPosition: true,
});

try {
  await prepareDetailedWorldView({ signal, transition });
  controls.commitViewModeTransition(transition.id);
} catch (error) {
  controls.cancelViewModeTransition(transition.id, "streaming-aborted");
  throw error;
}
```

Beginning a transition cancels obsolete input by default. Held keyboard,
gamepad, and XR controls must return to neutral before they can become active
again. Pass `cancelObsoleteInputs: false` only when the caller has another
bounded cancellation policy. The immediate `setViewMode()` API remains
available for existing consumers.

## API

- `createCameraControls(options)`
- `controller.setViewMode(mode)`
- `controller.beginViewModeTransition(request)`
- `controller.commitViewModeTransition(id)`
- `controller.cancelViewModeTransition(id, reason)`
- `controller.getViewModeTransition()`
- `controller.cancelInputSources(options)`
- `controller.setCamera(camera)`
- `controller.setTerrainFloorProvider(provider)`
- `controller.handlePointerDown/Move/Up/Cancel(event)`
- `controller.handleWheel(event)`
- `controller.handleKeyDown/Up(event)`
- `controller.setAnalogInput(input)`
- `controller.applyInputFrame(input)`
- `controller.ingestGamepads(gamepads)`
- `controller.ingestXrFrame(snapshot)`
- `controller.queueHapticEffect(effect)`
- `controller.consumeHapticEffects()`
- `controller.beginRecording(label) / stopRecording() / playRecording(recording)`
- `controller.getDiagnostics()`
- `controller.update(deltaSeconds)`
- `controller.getFrame()`

Subpath exports:

- `@plasius/gpu-camera-controls/browser`
  - `createBrowserCameraControlsBindings(...)`
  - `createAnalogPadController(...)`
  - embodied action setters and `cancelObsoleteInputs(...)`
  - DOM event normalizers
- `@plasius/gpu-camera-controls/xr`
  - `createXrCameraControlsBridge(...)`
  - `recognizeXrHandGesture(...)`

The package accepts normalized event objects. Browser `PointerEvent`,
`WheelEvent`, and `KeyboardEvent` instances can be passed directly because the
controller reads only portable fields.

## Touch Defaults

| View mode | One finger | Two fingers | Three fingers |
| --- | --- | --- | --- |
| `editor` | Orbit | Dolly + truck | Truck |
| `third-person` | Orbit | Dolly + truck | Truck |
| `spectator` | Look | Dolly + truck | Truck |
| `first-person` | Look | Dolly + truck | Truck |
| `inspect` | Orbit | Dolly + truck | Truck |
| `xr-vr` | Look | Dolly + truck | Truck |
| `xr-ar` | Look | Dolly + truck | Truck |

Analog pads are supplied through `setAnalogInput(...)`, which lets each UI
render its own controls while keeping movement semantics deterministic.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run test:coverage
npm run build
npm run pack:check
```

<!-- BEGIN PLASIUS RELEASE INTEGRITY -->
## Release integrity

CI keeps the administrative contributor registry outside Git and npm package
artifacts using exact, case-normalised path checks. CI runs on approved
self-hosted runners for same-repository pull requests and `main`; fork PR code
is denied. Publication uses the GitHub-hosted `production` job with Node 24 and
npm 11.5.1 or newer. It is token-free and proceeds only while the prepared SHA
is the exact `main` head after successful push-triggered CI. Do not dispatch CD
until the npm trusted-publisher binding is verified.
<!-- END PLASIUS RELEASE INTEGRITY -->

## Automatic npm releases

Run `.github/workflows/cd.yml` on `main` with `phase=prepare` and the intended
version bump. The schema-template pipeline prepares release metadata through a
pull request, waits for CI on that exact main commit, then publishes the sealed
package through npm trusted publishing in the `production` environment.
Normal privacy, audit, tests, coverage and artifact checks run automatically.
No separate release-owner or dependency-coordination admission is required.

`npm run privacy:check` checks repository path metadata. `npm run test:privacy`
tests the policy and release contract. `npm run pack:check` checks the package
against the reviewed inventory in `scripts/package-artifacts.json`; update that
inventory deliberately when public package files change. Add real notes under
`Unreleased`; only the release pipeline promotes them to a versioned section.

## Tokenless release guards

Publication uses the owning repository main `cd.yml` and protected production
environment with GitHub OIDC. The pinned client, final main check and isolated npm
configuration are covered by executable release-boundary tests. See
[the release design](docs/design/tokenless-release-guards.md) (Task #21).

### Directed input profile

Use `createDirectedGestures()` from `@plasius/gpu-camera-controls/gestures`
for pointer-directed movement. Pass a monotonic timestamp to begin, update,
sample and end. Pass touch, mouse or secondary at begin, then whether a
surface owns the contact. A hold returns forward/right travel in local space,
and dragging the held finger steers. Short upward/downward primary strokes
report rise/crouch. Two fingers or secondary mouse report context on a tap,
jump-back or about-face on a short vertical stroke and look on a drag.
Surface taps have a separate result. Reset on blur, cancellation or capture
loss. The host validates targets and abilities before executing any action.

### Cardinal secondary swipes

Use `createCardinalGestures()` from the same gestures entry point for four-way
secondary strokes. Primary tap, walking, steering, rise and crouch are unchanged.
A two-finger or right mouse tap requests context. Release before 270 ms with
at least 32 CSS pixels of travel on the same dominant axis for each contact.
Left and right return `turn-left` and `turn-right`. Down returns `jump-back`,
up returns `about-face` by default. Both cardinal and forward-steering factories
accept the optional `secondaryVertical` setting, either `"down-jump-back"`
(default, preserving prior consumers) or `"up-jump-back"` (up jumps backwards,
down turns around). It is validated and copied at construction. The host
chooses the turn angle and checks abilities; all other gestures are unchanged.
Holding for 270 ms switches to look. An owned panel allows immediate horizontal
look-away and suppresses world actions through release. A cancellation, split
direction or equal-axis diagonal does not fire a discrete action.

### Forward hold steering

Use `createSteeringGestures()` from `@plasius/gpu-camera-controls/gestures` with
the same begin/update/end and panel ownership as cardinal gestures. After the
270 ms hold, sample returns forward 1 and a signed turn rate. The first 13 CSS
pixels on either side of the press go straight. Rate rises smoothly to full
left (−1) or right (+1) over the next 80 pixels. Integrate the rate with the
simulation time step and angular speed, then move along the resulting heading.
Moving back to centre holds the new heading. Releasing stops the walk.

For the opposite secondary vertical assignment with the same forward
hold-steering profile, for example:

```ts
const gestures = createSteeringGestures({ secondaryVertical: "up-jump-back" });
```

Use the identical normalized action routing for two-finger touch and right
mouse. Short sideways strokes, context taps, primary swipes, look, held
walking and panel ownership are independent of this setting. Reset on loss
of pointer capture, visibility/focus ownership or a view transition; do not
re-submit stale contacts as new input. Existing embodied jump/crouch/swim
and keyboard/gamepad/XR adapters remain unchanged. See
[ADR 0006](docs/adrs/adr-0006-configurable-cardinal-vertical-actions.md).
