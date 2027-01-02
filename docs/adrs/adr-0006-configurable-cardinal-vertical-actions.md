# ADR 0006: Explicit secondary vertical gesture mapping

## Status

Proposed (source-only).

## Context

The existing embodied input task [gpu-camera-controls #5](https://github.com/Plasius-LTD/gpu-camera-controls/issues/5)
covers normalized actions and cancellation under
`world.immersive-views.enabled` with prerequisite
`world.persistent-atlas.enabled`. The 0.3.0 directed profile recognizes up
as a backwards jump and down as an about-face. The 0.4.0 cardinal and 0.5.0
forward-steering profiles reverse those two actions. The host must be able
to select the user-required vertical assignment while retaining the 0.5.0
held-forward steering and sideways flick behavior, without a breaking
default change or duplicate site recognizer.

## Decision

Accept the additive optional `secondaryVertical` option on
`createCardinalGestures(options?)` and `createSteeringGestures(options?)`.
Declared alternatives:

- `"down-jump-back"` (default; existing 0.4/0.5 mapping): up about-face,
  down jump-back.
- `"up-jump-back"`: up jump-back, down about-face.

Validate an ordinary, data-property-only options object at construction;
unknown or invalid options fail with TypeError. Copy the selected setting so
changes to a caller's object cannot affect an active gesture. A two-finger
touch and right-mouse contact use the same configuration and event path.
Short sideways strokes, contextual taps, single primary tap/hold steering,
primary rise/crouch, sustained secondary look, ownership and cancellation
semantics remain unchanged. Directed and original touch-locomotion factories
remain unchanged. No dependencies, DOM/UI, camera calculations, game
permissions, physics or action execution move into this package.

## Integration and rollback

When adopting the new released version through the existing host policy,
Hearthward can make its selected orientation explicit:

```ts
const gestures = createSteeringGestures({
  secondaryVertical: "up-jump-back",
});
```

Use the existing host mapping of `jump-back` and `about-face`, canonical
input authority and simulated locomotion. No site change or rollout control
is included in this source proposal. To keep the released 0.5.0 behavior,
omit the option; rollback by retaining the prior package pin. On blur,
capture loss, UI ownership/view change reset gestures; adapter must not
re-submit stale pointer events as new contacts. Keep existing keyboard,
gamepad and XR normalized embodied/transition input unaffected.

## Verification

Tests-first reproduces the missing orientation choice. Both cardinal and
steering factories cover touch, mouse, explicit legacy mapping, matching
two-finger strokes, opposite/ambiguous/cancelled inputs, panel interaction and
look, primary hold/steer, primary swipes and reset. Verify strict declarations
and public ESM/CJS gesture subpaths, existing controller/browser tests,
coverage, lint, build and package checks without altered gates. This does
not prove physical handset or hosted UI behavior.
