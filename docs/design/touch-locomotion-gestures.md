# Headless touch locomotion gestures

`@plasius/gpu-camera-controls/gestures` is an optional input recognizer. It owns
contact tracking and gesture interpretation; `game-runtime/browser` owns host
lifecycle/semantic input, and `gpu-camera` owns camera math. It returns neutral
tap/swipe/look/turn events and a forward/reverse scalar. It applies no position,
strafe, camera matrix, collision, jump or gameplay effect.

Each host creates one instance for its aiming surface. Pass CSS pixel points,
non-negative safe integer contact IDs and milliseconds from one monotonic clock.
Forward hold requires a stationary first contact; steering starts from its
position when the hold is sampled, excluding earlier jitter. Horizontal motion
then turns while forward remains held. A second contact restarts the threshold
for reverse. Centroid drag switches to look and cancels reverse. Any release
blocks remaining contacts until all lift. Three contacts block input; more than
three require explicit reset because untracked fingers cannot safely restore a
hold. Hosts reset on blur, hidden, teardown or ownership loss. Invalid known
contact positions or backwards/invalid sample times stop held motion. Invalid
known releases still release the contact. Duplicate down and unknown moves/up
cannot steal the active sequence. Options/points are copied, not caller-owned.

Thresholds are positive finite numbers <=10,000, swipe >= dead zone. Defaults
270ms hold, 13px dead zone, 32px swipe and exclusive 330ms tap limit. Coordinates
are bounded to +/-1,000,000; timestamps to the finite non-negative safe-number
range. At most three point records are retained. No timers, callbacks, global
input state, I/O, retries, logging, world identifiers or additional dependencies.
Algorithms are O(1) per event; storage is constant. No personal data is retained.

The optional entry point leaves all previous camera-control behavior unchanged.
Hosts retain keyboard/gamepad/assistive alternatives and limit `touch-action`
suppression to the intended game surface. The SDK does not request permissions
or prevent page zoom. The consuming product owns remote rollout admission and
its gameplay flag/capability; disabling it tears down and resets the instance.

Qualification: threshold boundaries, all gesture transitions, cancellation,
overflow, malformed input, caller mutation, instance isolation, a neutral second
consumer, ESM/CJS packed exports, declaration checking, actual client regression
vectors, >=80% LCOV for each changed runtime source, full prior suite, lint,
build, dependency/privacy checks, CI and approved production package CD.

## Directed profile

The additive directed profile separates one-contact walking from secondary
look. The host captures its pointers on the surface. For mouse input use
primary or secondary at pointer down and suppress the browser context menu
on that surface. Read up as negative CSS y. Hold travel begins forward and
then follows the normalized displacement. A short vertical stroke resolves
on release. Secondary horizontal drag or a sustained secondary press becomes
look, never travel. Both real contacts must agree before a secondary stroke
or tap can commit. Picking and authority belong to the host. Mark a contact
as panel-owned at down to block action and walking for that whole sequence,
even if turning changes focus. Reset on interruption or lost capture.

### Cardinal secondary swipes

Use `createCardinalGestures()` from the same gestures entry point for four-way
secondary strokes. Primary tap, walking, steering, rise and crouch are unchanged.
A two-finger or right mouse tap requests context. Release before 270 ms with
at least 32 CSS pixels of travel on the same dominant axis for each contact.
Left and right return `turn-left` and `turn-right`. Down returns `jump-back`,
up returns `about-face`. The host chooses the turn angle and checks abilities.
Holding for 270 ms switches to look. An owned panel allows immediate horizontal
look-away and suppresses world actions through release. A cancellation, split
direction or equal-axis diagonal does not fire a discrete action.

The cardinal and forward-steering factories accept the same optional
`secondaryVertical` setting. It defaults to `"down-jump-back"`. For a host
that needs the opposite assignment, configure `"up-jump-back"`, making a
short secondary up stroke `jump-back` and down `about-face`. Horizontal
turns, contextual taps, primary actions, held movement, look-away and
cancellation are independent of this choice. The factory validates and
copies the setting once; existing consumers need not change. See
[ADR 0006](../adrs/adr-0006-configurable-cardinal-vertical-actions.md).
