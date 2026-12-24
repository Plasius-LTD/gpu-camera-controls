import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTouchLocomotionGestures } from '../src/gestures.js';
import { createCameraControls } from '../src/index.js';

test('independent exhibition viewer consumes hold/turn without game actions or renderer', () => {
  const touches = createTouchLocomotionGestures({ holdMs: 400 });
  const camera = createCameraControls({ viewMode: 'first-person', smoothTime: 0, draggingSmoothTime: 0 });
  const before = camera.getFrame().camera;
  touches.begin(0, { x: 0, y: 0 }, 0);
  const forward = touches.sample(400);
  const gesture = touches.update(0, { x: 80, y: 0 });
  assert.equal(gesture.type, 'turn');
  camera.applyInputFrame({ move: { x: 0, y: forward }, look: { x: gesture.dx / 100, y: 0 } });
  const frame = camera.update(0.1);
  assert.notDeepEqual(frame.camera, before);
  touches.reset();
  camera.cancelInputSources({ reason: 'viewer-hidden' });
  assert.equal(touches.sample(500), 0);
  assert.equal(camera.update(0.1).activePointerCount, 0);
});
