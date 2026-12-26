import test from 'node:test';
import assert from 'node:assert/strict';
import { bodies, body } from '../src/sim/crowd.js';
import { inKitchen } from '../src/sim/layout.js';
import { Sim, newStory } from '../src/sim/sim.js';
import { EVENTS, CONDITIONS } from '../src/sim/scenarios.js';
import { MILESTONES } from '../src/sim/story.js';

const run = (s, to) => { while (s.t < to && !s.over) { s.step(1 / 20); s.fx.length = 0; } };
test('every scenario can be played without breaking the day', () => {
  for (const e of EVENTS) { const s = new Sim(newStory(9)); s.slots = []; run(s, 230); if (!e.if || e.if(s)) e.run(s); run(s, 320); assert.ok(s.staff.every((a) => Number.isFinite(a.pos.x) && Number.isFinite(a.mood)), e.id); }
});
test('every condition starts and every milestone runs', () => {
  for (const c of CONDITIONS) c.start(new Sim(newStory(2)));
  for (const [day, m] of Object.entries(MILESTONES)) { const s = new Sim({ ...newStory(5), day: +day, flags: +day > 3 ? { garyLeft: 3 } : {} }); run(s, Math.max(m.at + 45, 240)); assert.ok(!m.if || s.didMilestone); }
});
test('visitors do what they came for: the landlord takes the rent', () => {
  const day = () => { const s = new Sim({ ...newStory(5), day: 7, flags: { garyLeft: 3 } }); s.slots = []; run(s, 149); const m = s.money; run(s, 175); return m - s.money; };
  assert.ok(day() > 300, 'about 600 leaves the till');
});
test('same seed, same day', () => {
  const go = () => { const s = new Sim(newStory(77)); run(s, 721); return JSON.stringify([s.next.money, s.next.relations, s.stats]); };
  assert.equal(go(), go());
});
test('the day ends with the shop empty and the family sitting down', () => {
  const s = new Sim(newStory(3)); run(s, 700);
  assert.equal(s.groups.length, 0); assert.ok(s.staff.every((a) => a.scripted && !a.path.length));
});
test('people stand side by side, staff and customers alike', () => {
  let close = 0, n = 0, brush = 0, m = 0;
  for (const seed of [3, 11, 29]) {
    const s = new Sim(newStory(seed));
    while (s.t < 600) {
      s.step(1 / 30); s.fx.length = 0; if (Math.round(s.t * 30) % 4) continue;
      const up = bodies(s).filter((p) => !p.sitting && !p.fly);
      up.forEach((p, i) => up.slice(i + 1).forEach((q) => {
        const a = body(p), b = body(q), d = Math.hypot(a.x - b.x, a.z - b.z);
        if (!p.path.length && !q.path.length) { n++; if (d < 0.5) close++; } else { m++; if (d < 0.4) brush++; }
      }));
    }
  }
  assert.ok(close / n < 0.001, `${(100 * close / n).toFixed(3)}% of the time standing`);
  assert.ok(brush / m < 0.005, `${(100 * brush / m).toFixed(3)}% of the time passing`);
});
test('stepping aside never puts anyone on the wrong side of the counter', () => {
  const s = new Sim({ ...newStory(3), day: 3 });
  while (s.t < 400) { s.step(1 / 30); s.fx.length = 0; for (const p of s.staff) if (!p.path.length) assert.equal(inKitchen(body(p)), inKitchen(p.pos), p.id); }
});
