import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

test('public ESM and CJS gesture subpaths execute the same independent runtime', async () => {
  const esm = await import('@plasius/gpu-camera-controls/gestures');
  const cjs = createRequire(import.meta.url)('@plasius/gpu-camera-controls/gestures');
  for (const mod of [esm, cjs]) {
    const directed=mod.createDirectedGestures();
    directed.begin(0,{x:0,y:0},0,"secondary");
    assert.equal(directed.end(0,{x:0,y:0},100).type,"context");
    assert.equal(typeof mod.createTouchLocomotionGestures, 'function');
    const steer = mod.createSteeringGestures();
    steer.begin(1, {x:100,y:100}, 0, "mouse");
    steer.update(1, {x:153,y:100}, 300);
    assert.deepEqual(steer.sample(350), {forward:1,turn:0.5});
    const c = mod.createCardinalGestures();
    c.begin(1, { x: 100, y: 100 }, 0, "secondary");
    assert.equal(c.end(1, { x: 145, y: 100 }, 90).type, "turn-right");
    const g = mod.createTouchLocomotionGestures();
    g.begin(1, { x: 100, y: 100 }, 0);
    assert.equal(g.sample(270), 1);
    assert.deepEqual(g.update(1, { x: 130, y: 100 }), { type: 'turn', dx: 30 });
    g.reset(); assert.equal(g.sample(500), 0);
  }
});
