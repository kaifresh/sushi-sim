import test from 'node:test';
import assert from 'node:assert/strict';
import { runStory } from './story-report.js';

// One seed per file-level case keeps this quick; the report script covers more.
for (const press of [-1, 0, 1]) test(`a 20-day story holds together, press ${press}`, () => {
  const { save, finale } = runStory(4242, press);
  assert.equal(save.history.length, 20);
  assert.ok([2, 3].includes(save.flags.garyLeft), 'Gary leaves on day 2 or 3');
  assert.ok(finale.title);
  assert.ok(Number.isFinite(save.money) && save.rating >= 1 && save.rating <= 5);
  for (const h of save.history) { // nobody gets stuck: orders keep coming even when nearly all of them go wrong
    assert.ok(h.stats.orders > 8, `day ${h.day} took ${h.stats.orders} orders`);
    assert.ok(h.served > (press < 0 ? 0 : 3), `day ${h.day} served ${h.served}`);
  }
  for (const v of Object.values(save.relations)) assert.ok(v >= -1 && v <= 1);
});
