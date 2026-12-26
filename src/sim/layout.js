// Floor plan, in metres. x runs along the shop (street door at the left), z
// runs towards the viewer. A cramped little place: one galley kitchen the whole
// length of the back wall with one prep board, one stove and one sink; fridges
// at its left end, a storeroom off its right end; and one long bench seat
// against the opposite wall, with small tables along it and a chair at each.
export const ROOM = { x0: -4.6, x1: 4.6, z0: -3.0, z1: 2.9 };
export const STORE = { x0: 4.6, x1: 6.3, z0: -3.0, z1: -0.9, door: [-2.55, -1.55] };
export const COUNTER = { z: -0.85, depth: 0.7, top: 1.0, runs: [[-3.35, 2.95]] };
export const GAPS = [-3.97, 3.72];        // where you can walk round the counter
export const AISLE = 0.42;                // dining room lane, between the counter and the chairs
export const GALLEY = -2.05;              // kitchen lane, behind whoever is at the counter
export const DOOR = { x: -4.6, z: AISLE };
export const STREET = { x: -10, z: AISLE };
export const SPACE = 0.68;                // elbow room: how far apart two people stand
export const inKitchen = (p) => p.z < COUNTER.z && p.x > ROOM.x0;

const D = 0, U = Math.PI, L = -Math.PI / 2; // facing camera, away, left
export const BENCH = { x0: -2.7, x1: 4.55, z: 2.6 };
export const TABLES = [-2.0, -0.7, 0.6, 1.9, 3.2].map((x) => {
  const z = 2.0, by = (s) => ({ x: x + s * 0.56, z: 1.3, rot: Math.atan2(-s * 0.56, 0.7) });
  return { x, z, stands: [by(1), by(-1), { x, z: 0.78, rot: D }], seats: [{ x, z: 1.42, rot: D }, { x, z: BENCH.z, rot: U }] }; // the chair, then the bench
});
const COLUMNS = [-2.65, ...TABLES.map((t) => t.x + 0.65)]; // squeezing through to the bench

const LINE = -1.43, BACK = -2.15; // standing at the counter; standing at the back wall
const LINE_X = [-3.1, 2.75];
export const STATIONS = {
  shelf: { x: -3.0, z: LINE, rot: D },
  register: { x: -2.3, z: LINE, rot: D, step: -1 },
  tablet: { x: -1.65, z: LINE, rot: D, step: -1 },
  sushi: { x: -0.95, z: LINE, rot: D },
  pass: { x: 0.42, z: LINE, rot: D },
  hot: { x: 1.15, z: LINE, rot: D },
  sink: { x: 2.4, z: LINE, rot: D, step: -1 },
  rice: { x: -1.6, z: BACK, rot: U },
  fridge: { x: -3.2, z: BACK, rot: U, step: -1 },
  store: { x: 5.45, z: BACK, rot: U },
  door: { x: -2.9, z: 0.85, rot: L },
};
// Everywhere you could stand to use a station, best first: at it, then at the
// elbow of whoever is already there.
export function slots(id) {
  const st = STATIONS[id], k = SPACE * (st.step ?? 1), z = st.z;
  if (id === 'door') return [st, { ...st, z: 0.15 }, { ...st, x: st.x + SPACE }];
  const [l, r] = id === 'store' ? [5.0, 6.0] : id === 'fridge' ? [-4.2, -1.8] : LINE_X;
  return [0, 1, -1, 2, -2, 3, -3, 4, -4].map((i) => ({ x: st.x + i * k, z, rot: st.rot })).filter((p) => p.x >= l && p.x <= r);
}
// Anywhere near p, spreading outwards.
export const around = (p) => [[0, 0], [1, 0], [-1, 0], [0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75], [2, 0], [-2, 0]]
  .map(([a, b]) => ({ ...p, x: p.x + a * SPACE, z: p.z + b * SPACE })).filter((q, i) => !i || walkable(q.x, q.z));

export const CAT = { x: -1.95, z: -0.66 }; // the lucky cat, on the counter
const FRONT = -0.17;
const pick = (list, more) => (i) => { const [x, z] = list[i] ?? more(i - list.length); return { x, z }; };
export const queueSpot = pick([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-2.3 + i * SPACE, FRONT]), (i) => [-5.3 - i * 0.7, 2.75]);
export const pickupSpot = { x: -3.0, z: FRONT };
// Two or three fit inside the door. Everybody else waits on the footpath.
export const doorSpot = pick([[-3.5, 1.2], [-4.2, 1.2]], (i) => [-5.3 - Math.floor(i / 2) * 0.7, 1.35 + (i % 2) * 0.7]);
export const waitSpot = pick([[-3.5, 1.92], [-4.2, 1.92], [-3.5, 2.62], [-4.2, 2.62]], (i) => [-5.3 - i * 0.7, -0.5]);

// Where the middle of a body fits. Used when people step aside for each other.
const FLOOR = [
  [-4.35, 3.0, -2.3, -1.4], [-4.3, -3.62, -2.3, 0.9], [3.2, 4.3, -2.3, 1.0], [3.0, 6.0, -2.3, -1.75], [4.9, 6.0, -2.3, -1.2], // kitchen, both ends, storeroom
  [-4.35, 4.3, -0.22, 1.02], [-4.35, -3.0, -0.22, 2.7], [-5.3, -4.2, 0.0, 0.84], [-12, -4.95, -0.8, 3.1], // aisle, by the door, doorway, street
];
export const walkable = (x, z) => FLOOR.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
export function onFloor(x, z, from) { // the nearest place that is; `from` keeps you on your own side of the counter
  let best = null, m = Infinity;
  for (const [a, b, c, d] of FLOOR) { if (from && !(from.x >= a && from.x <= b && from.z >= c && from.z <= d)) continue; const u = Math.min(b, Math.max(a, x)), v = Math.min(d, Math.max(c, z)), k = (u - x) ** 2 + (v - z) ** 2; if (k < m) { m = k; best = { x: u, z: v }; if (!k) break; } }
  return best;
}

// Turn-offs from the lane to a point, ending at the point itself.
function leg(p, lane) {
  if (!inKitchen(p) && p.x > BENCH.x0 && p.z > 2.3) { // the bench: down between two tables, then shuffle along
    const c = COLUMNS.reduce((a, b) => (Math.abs(b - p.x) < Math.abs(a - p.x) - 0.01 ? b : a));
    return [{ x: c, z: lane }, { x: c, z: p.z - 0.1 }, { x: p.x, z: p.z }];
  }
  const t = !inKitchen(p) && TABLES.find((q) => Math.abs(q.x - p.x) < 0.1);
  if (t && p.z > 1.2) return [{ x: p.x - 0.46, z: lane }, { x: p.x - 0.46, z: p.z }, { x: p.x, z: p.z }]; // a chair, from its side
  return [{ x: p.x, z: lane }, { x: p.x, z: p.z }];
}
export function pathTo(from, to) {
  const a = inKitchen(from), b = inKitchen(to), dx = Math.abs(from.x - to.x), dz = Math.abs(from.z - to.z);
  const walled = (from.x < ROOM.x0) !== (to.x < ROOM.x0), seated = Math.max(from.z, to.z) > 1.1 && to.x > BENCH.x0;
  if (a === b && !walled && (dx < 0.25 && !seated || dx + dz < 0.3 || (dz < 0.25 && dx < 1.6 && !seated))) return [{ x: to.x, z: to.z }];
  const side = to.x > from.x ? 0.1 : -0.1; // keep left, so people pass each other
  const lane = (k) => (k ? GALLEY : AISLE) + side;
  const out = leg(from, lane(a)).reverse().slice(1);
  if (a !== b) {
    const g = GAPS.reduce((m, x) => { const c = Math.abs(from.x - x) + Math.abs(to.x - x); return c < m.c ? { c, x } : m; }, { c: Infinity }).x;
    out.push({ x: g + side, z: lane(a) }, { x: g + side, z: lane(b) });
  }
  out.push(...leg(to, lane(b)));
  return out;
}
