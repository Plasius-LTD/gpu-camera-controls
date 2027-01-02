import { createTouchLocomotionGestures } from '@plasius/gpu-camera-controls/gestures';
import type { TouchLocomotionGesture, TouchLocomotionGestures } from '@plasius/gpu-camera-controls/gestures';

const controls: TouchLocomotionGestures = createTouchLocomotionGestures({ holdMs: 400 });
const accepted: boolean = controls.begin(0, { x: 1, y: 2 }, 0);
const movement: -1 | 0 | 1 = controls.sample(400);
const gesture: TouchLocomotionGesture | undefined = controls.update(0, { x: 2, y: 2 });
if (gesture?.type === 'swipe') {
  const direction: 'left' | 'right' | 'up' | 'down' = gesture.direction;
  void direction;
}
// @ts-expect-error Unknown option must not be accepted.
createTouchLocomotionGestures({ run: true });
// @ts-expect-error Coordinates require both axes.
controls.update(0, { x: 1 });
void accepted; void movement;
controls.end(0, { x: 2, y: 2 }, 500, true);
controls.reset();
import {createDirectedGestures, type DirectedAction} from '@plasius/gpu-camera-controls/gestures';
const directed = createDirectedGestures();
directed.begin(1, {x:1,y:1}, 0, 'secondary');
const released:DirectedAction|undefined=directed.end(1,{x:1,y:1},50);
void released;
import {createCardinalGestures,type CardinalAction} from '@plasius/gpu-camera-controls/gestures';
const cardinal=createCardinalGestures();
cardinal.begin(1,{x:0,y:0},0,'secondary');
const stroke:CardinalAction|undefined=cardinal.end(1,{x:50,y:0},100);
if(stroke?.type==='turn-right')void stroke.x;
import {createSteeringGestures} from '@plasius/gpu-camera-controls/gestures';
const steering=createSteeringGestures();
const rate: number|undefined=steering.sample(300)?.turn;
void rate;
// @ts-expect-error steering gestures cannot strafe
steering.sample(310)?.right;

import type { CardinalGestureOptions } from '@plasius/gpu-camera-controls/gestures';
const orientation: CardinalGestureOptions = { secondaryVertical: 'up-jump-back' };
const configurableCardinal = createCardinalGestures(orientation);
const configurableSteering = createSteeringGestures({ secondaryVertical: 'down-jump-back' });
configurableCardinal.begin(1, {x:100,y:100}, 0, 'secondary');
const verticalAction: CardinalAction|undefined = configurableCardinal.end(1, {x:100,y:40}, 100);
const configurableTurn: number|undefined = configurableSteering.sample(300)?.turn;
void verticalAction; void configurableTurn;
// @ts-expect-error unknown orientation must not be accepted.
createCardinalGestures({ secondaryVertical: 'flip' });
// @ts-expect-error unknown option must not be accepted.
createSteeringGestures({ invert: true });
