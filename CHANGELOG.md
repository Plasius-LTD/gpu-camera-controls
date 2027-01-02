# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.0] - 2027-01-02

### Added

- Explicit opt-in secondary vertical assignment for cardinal and forward-steering gestures; preserve the existing default, primary steering, contextual taps and cancellation semantics (#5).

## [0.5.0] - 2027-01-01

### Added

- Forward hold steering with a normalized, dead-zoned turn rate, preserving secondary cardinal gestures (#5).

## [0.4.0] - 2027-01-01

### Added

- Opt-in cardinal swipes for two fingers and the right mouse button. Hold to look, flick sideways to turn, down to jump back and up to turn around (#5).

## [0.3.0] - 2027-01-01

### Added

- Add directed walking, primary and secondary contact actions and explicit surface capture to the optional gestures entry.

## [0.2.0] - 2026-12-24

- Add an optional headless `./gestures` runtime and types for hold-to-walk with horizontal turning, two-contact reverse/look, neutral taps/swipes, bounded validation and explicit cancellation.
- Patch the development matcher dependency to minimatch 11.0.22 and its compatible brace-expansion 5.1.6 dependency, removing the existing cache-key advisory without changing runtime dependencies.

## [0.1.4] - 2026-12-01

- Patch only the compatible development process-launcher lock entries and retain installed argument-parser/child-process regressions (#21).


- Align the tokenless publication client, final main check and isolated npm configuration with the Schema release contract (#21).

## [0.1.3] - 2026-11-22

- Refresh security tooling and the published GPU camera dependency; validate clean installation, public artifacts, and existing camera-control behavior.

## [0.1.2] - 2026-11-17

### Fixed

- Restore automatic schema-template npm publication and validate renewed trusted publishing with a sealed package inventory.

- **Added**
  - Added `CameraControlEmbodiedActionsV1` with edge-aware jump/crouch,
    normalized vertical swim intent, and runtime schema version `1`.
  - Added explicit begin, commit, and cancel view-mode transition APIs with
    selected-world-position preservation.
  - Added browser action-pad setters for jump, crouch, and swim input.

- **Changed**
  - Routed reviewed CI through the organisation's quarantined public runner group while retaining explicit platform labels.
  - Updated the lockfile to the surviving `@plasius/gpu-shared` 1.0.14 line and the fixed esbuild resolution.
  - Bound npm publication to the exact prepared `main` commit after successful push-triggered CI.
  - Enabled exact-head manual CI dispatch for reviewed release validation.
  - Cancel obsolete keyboard, pointer, analog, gamepad, XR, playback, and haptic
    input when a coordinated view transition begins.
  - Suppress held device input until it returns to neutral after cancellation.
  - Route maintenance and release-preparation automation through self-hosted
    Linux runners.

- **Fixed**
  - Disabled package-manager caching on self-hosted CI to prevent cache-save
    cleanup stalls from blocking the validation queue.
  - Clear browser action state on detach without retaining unobservable
    held-key suppression latches.
  - Use the pinned Codecov action with GitHub OIDC on self-hosted CI instead of
    requiring a runner-global Python `pip` installation or repository token.

- **Security**
  - Pinned patched transitive npm dependencies to clear the current audit baseline.
  - Added fail-closed source and npm-package admission for the administrative contributor registry and pinned the CI/CD runtime to Node.js 24.18.0 LTS.
  - Removed the npm write-token path, added a fail-closed npm 11.5.1-or-newer OIDC guard, and denied fork PR code access to self-hosted CI.

## [0.1.1] - 2026-07-11

- **Added**
  - Added multimodal control contracts for action frames, bindings, diagnostics,
    haptic effects, and deterministic recording/replay.
  - Added browser and XR subpath exports for DOM bindings, analog pads, XR hand
    gesture recognition, and XR-frame bridging.

- **Changed**
  - Expanded the controller from a touch-focused input layer into the shared
    browser/XR/gamepad/external camera interaction platform for Plasius
    surfaces.

- **Fixed**

- **Security**

## [0.1.0] - 2026-07-10

- **Added**
  - Created `@plasius/gpu-camera-controls` as the touch, pointer, keyboard,
    analog, and damping layer for `@plasius/gpu-camera`.
  - Added CameraControls-style one-finger rotate/look, two-finger dolly/truck,
    three-finger truck, keyboard, wheel, analog input, and terrain-floor
    clamping support without depending on Three.js or `camera-controls`.

- **Changed**

- **Fixed**

- **Security**


[0.1.0]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.1.0
[0.1.1]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.1.1

[Unreleased]: https://github.com/Plasius-LTD/gpu-camera-controls/compare/v0.6.0...HEAD
[0.1.2]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.1.2
[0.1.3]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.1.3
[0.1.4]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.1.4
[0.2.0]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.2.0
[0.3.0]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.3.0
[0.4.0]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.4.0
[0.5.0]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.5.0
[0.6.0]: https://github.com/Plasius-LTD/gpu-camera-controls/releases/tag/v0.6.0
