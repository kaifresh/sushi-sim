import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, newStory } from '../src/sim/sim.js';
import { EVENTS } from '../src/sim/scenarios.js';

const GOOD = ['broomPost', 'grandmaRecipe', 'violinist', 'birthdayTable', 'fisherman', 'flowers', 'tidyTables', 'inSync', 'schoolChoir', 'oldPhoto'];
const BAD = ['seagull', 'sinkBurst', 'coffeeSoy', 'smokeAlarm', 'dineDash', 'docketsBlown', 'wobblyTable', 'doubleBooked', 'rivalShop', 'onions'];
const run = (s, to) => { while (s.t < to && !s.over) { s.step(1 / 20); s.fx.length = 0; } };

test('ids are unique, and the new cards are ten good and ten bad', () => {
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
  for (const id of GOOD) assert.equal(EVENTS.find((e) => e.id === id)?.v, 1, id);
  for (const id of BAD) assert.equal(EVENTS.find((e) => e.id === id)?.v, -1, id);
});
// Unlike the general test, this one waits until the card CAN be played.
for (const id of [...GOOD, ...BAD]) test(`${id} plays out, and the day still finishes`, () => {
  const e = EVENTS.find((x) => x.id === id), s = new Sim(newStory(31)); s.slots = [];
  run(s, 200); while (e.if && !e.if(s) && s.t < 560) run(s, s.t + 1);
  assert.ok(!e.if || e.if(s), 'its moment comes up in a normal day');
  e.run(s); run(s, 725);
  assert.ok(s.over && s.next && s.critters.length === 0);
  for (const a of s.staff) assert.ok(Number.isFinite(a.pos.x + a.pos.z + a.mood + a.stress));
  assert.ok(Number.isFinite(s.next.money) && s.next.rating >= 1 && s.next.rating <= 5);
});
test('they change the shop', () => {
  const at = (id, t = 200) => { const e = EVENTS.find((x) => x.id === id), s = new Sim(newStory(31)); s.slots = []; run(s, t); while (e.if && !e.if(s)) run(s, s.t + 1); return [s, () => e.run(s)]; };
  let [s, go] = at('sinkBurst'); go(); assert.ok(s.broken.sink && s.hasTask('fix')); run(s, s.t + 90); assert.ok(!s.broken.sink, 'someone fixes it');
  [s, go] = at('flowers'); go(); run(s, s.t + 15); assert.ok(s.decor.flowers);
  [s, go] = at('docketsBlown'); go(); assert.ok(s.groups.some((g) => g.order?.lost));
  [s, go] = at('dineDash'); { const m = s.money; go(); assert.ok(s.money < m); }
});
