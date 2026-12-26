import test from 'node:test';
import assert from 'node:assert/strict';
import { BENCH, COUNTER, ROOM, STATIONS, STORE, TABLES, doorSpot, pathTo, pickupSpot, queueSpot, slots, waitSpot } from '../src/sim/layout.js';

const lines = [0, 1, 2, 3, 4].flatMap((i) => [queueSpot(i), waitSpot(i), doorSpot(i)]);
const spots = [...Object.keys(STATIONS).flatMap(slots), ...TABLES.flatMap((t) => [...t.stands, ...t.seats]), ...lines, pickupSpot];
test('it is a small shop, with a kitchen along its whole length', () => {
  const w = ROOM.x1 - ROOM.x0, d = ROOM.z1 - ROOM.z0;
  assert.ok(w * d < 60, 'cramped');
  assert.ok((STATIONS.sink.x - STATIONS.fridge.x) / w > 0.6);
  assert.ok(STATIONS.fridge.x < STATIONS.register.x, 'fridges at the left end');
  assert.ok(STATIONS.store.x > STORE.x0, 'packaging is in the storeroom');
});
test('one long bench seat, with tables along it and a chair at each', () => {
  for (const t of TABLES) { const [chair, bench] = t.seats; assert.equal(bench.z, BENCH.z); assert.ok(chair.z < t.z && bench.z > t.z && bench.x > BENCH.x0 && bench.x < BENCH.x1); }
});
test('nobody walks through the counter, a table or a wall', () => {
  for (const a of spots) for (const b of spots) {
    let p = a;
    for (const q of pathTo(a, b)) {
      for (let k = 0; k <= 40; k++) {
        const x = p.x + (q.x - p.x) * k / 40, z = p.z + (q.z - p.z) * k / 40, w = `${a.x},${a.z} -> ${b.x},${b.z} at ${x.toFixed(2)},${z.toFixed(2)}`;
        assert.ok(!(Math.abs(z - COUNTER.z) < COUNTER.depth / 2 && COUNTER.runs.some(([l, r]) => x > l && x < r)), `counter ${w}`);
        assert.ok(!TABLES.some((t) => Math.abs(x - t.x) < 0.33 && Math.abs(z - t.z) < 0.28), `table ${w}`);
        assert.ok(!(Math.abs(x - ROOM.x0) < 0.1 && (z < -0.2 || z > 1.0)), `street wall ${w}`);
        assert.ok(!(Math.abs(x - STORE.x0) < 0.1 && (z < STORE.door[0] || z > STORE.door[1])), `storeroom wall ${w}`);
      }
      p = q;
    }
    assert.ok(p.x === b.x && p.z === b.z);
  }
});
