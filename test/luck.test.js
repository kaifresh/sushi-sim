import test from 'node:test';
import assert from 'node:assert/strict';
import { Luck } from '../src/sim/luck.js';
import { Sim, newStory } from '../src/sim/sim.js';

test('presses add up in 0.1 steps and stop at 1 and -1', () => {
  const l = new Luck(); for (let i = 0; i < 3; i++) l.press(1); assert.equal(l.value, 0.3);
  for (let i = 0; i < 20; i++) l.press(1); assert.equal(l.value, 1);
  for (let i = 0; i < 40; i++) l.press(-1); assert.equal(l.value, -1);
});
test('each event moves the counter 0.1 back to zero, and never past it', () => {
  const l = new Luck(-0.2); l.settle(); assert.equal(l.value, -0.1); l.settle(); l.settle(); assert.equal(l.value, 0);
  const s = new Sim({ ...newStory(1), luck: 0.5 }); s.happen(1, 'x'); assert.equal(s.luck.value, 0.4); s.happen(-1, 'x'); assert.equal(s.luck.value, 0.3);
});
test('luck tilts the odds; neutral leaves them alone', () => {
  assert.ok(Math.abs(new Luck(0).good(0.5) - 0.5) < 1e-9);
  assert.ok(new Luck(1).good(0.5) > 0.85); assert.ok(new Luck(-1).good(0.5) < 0.15); assert.ok(new Luck(1).bad(0.3) < 0.1);
});
