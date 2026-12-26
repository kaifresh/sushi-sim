import { SPACE, onFloor, walkable } from './layout.js';

/* Elbow room. Two rules keep people out of each other:
   1. Nobody sets off for a spot that somebody else has, or is heading to.
   2. On the way, walkers step around whoever is in front of them.
   `pos` is where someone is on their route; `off` is how far they have stepped
   aside from it. `pos + off` is where their body is.                         */
const SMALL = ['cat', 'dog', 'ibis', 'roach', 'seagull'];
const width = (p) => (SMALL.includes(p.look.type) ? 0.24 : 0.31);
export const bodies = (s) => [...s.staff, ...s.extras, ...s.critters, ...s.groups.flatMap((g) => g.people)].filter((p) => !p.hidden && p.look.type !== 'roach');
export const body = (p) => ({ x: p.pos.x + (p.off?.x ?? 0), z: p.pos.z + (p.off?.z ?? 0) });
const goal = (p) => p.path.at(-1) ?? p.pos;

const clearance = (s, me, q) => { let m = Infinity; for (const p of bodies(s)) if (p !== me) { const g = goal(p); m = Math.min(m, Math.hypot(g.x - q.x, g.z - q.z) + (p.sitting ? 0.2 : 0)); } return m; };
export const roomFor = (s, me, q) => clearance(s, me, q) >= SPACE - 0.02;
// The first free spot in a list; if they are all taken, the least crowded one.
export function freeSpot(s, me, list) {
  let best = list[0], top = -1;
  for (const q of list) { const c = clearance(s, me, q); if (c >= SPACE - 0.02) return q; if (c > top) { top = c; best = q; } }
  return best;
}

export function crowd(s, dt) {
  const all = bodies(s).filter((p) => !p.fly), up = all.filter((p) => !p.sitting);
  for (const p of all) {
    p.off ??= { x: 0, z: 0 }; p.slow = 1;
    const n = p.path[0], d = n ? Math.hypot(n.x - p.pos.x, n.z - p.pos.z) : 0;
    p.dir = !p.talk && d > 0.01 ? { x: (n.x - p.pos.x) / d, z: (n.z - p.pos.z) / d } : null;
    const k = Math.exp(-dt * (p.sitting ? 6 : 2.2)); p.to = { x: p.off.x * k, z: p.off.z * k };
  }
  for (let it = 0; it < 4; it++) for (let i = 0; i < up.length; i++) for (let j = i + 1; j < up.length; j++) {
    const a = up[i], b = up[j], ax = a.pos.x + a.to.x, az = a.pos.z + a.to.z, bx = b.pos.x + b.to.x, bz = b.pos.z + b.to.z;
    let dx = ax - bx, dz = az - bz; const d = Math.hypot(dx, dz), R = width(a) + width(b);
    if (d > 1.5) continue;
    const wa = a.dir ? (b.dir ? 0.5 : 0.9) : b.dir ? 0.1 : 0.5;
    // Look ahead: drift sideways before you get there.
    for (const [p, q, w, sx, sz] of [[a, b, wa, dx, dz], [b, a, 1 - wa, -dx, -dz]]) if (p.dir) {
      const ahead = -(sx * p.dir.x + sz * p.dir.z), lx = p.dir.z, lz = -p.dir.x, side = sx * lx + sz * lz;
      const same = q.dir && q.dir.x * p.dir.x + q.dir.z * p.dir.z > 0.7;
      if (ahead < 0 || same || Math.abs(side) >= R) continue;
      const need = (R - Math.abs(side)) * Math.min(1, Math.max(0, (1.45 - ahead) / 0.75)) * w * 0.5, sg = Math.abs(side) < 0.06 ? 1 : Math.sign(side);
      p.to.x += lx * sg * need; p.to.z += lz * sg * need;
    }
    if (d < R) {
      if (d < 0.01) { dx = 1; dz = 0; } else { dx /= d; dz /= d; }
      const m = R - d; a.to.x += dx * m * wa; a.to.z += dz * m * wa; b.to.x -= dx * m * (1 - wa); b.to.z -= dz * m * (1 - wa);
    }
  }
  for (const p of up) {
    const l = Math.hypot(p.to.x, p.to.z); if (l > 0.62) { p.to.x *= 0.62 / l; p.to.z *= 0.62 / l; } // a step aside, not a detour
    if (!walkable(p.pos.x, p.pos.z)) { p.to.x *= 0.4; p.to.z *= 0.4; } // squeezing between tables
    else { const f = onFloor(p.pos.x + p.to.x, p.pos.z + p.to.z, p.pos); p.to.x = f.x - p.pos.x; p.to.z = f.z - p.pos.z; }
    // No room to pass? Wait a moment for them to move on, then squeeze by.
    if (p.dir) {
      const x = p.pos.x + p.off.x, z = p.pos.z + p.off.z;
      const stuck = up.some((q) => { if (q === p) return false; const qx = q.pos.x + q.off.x - x, qz = q.pos.z + q.off.z - z, f = qx * p.dir.x + qz * p.dir.z, l = Math.abs(qx * p.dir.z - qz * p.dir.x); if (f < 0.05 || f > 0.72 || l > 0.46) return false; return !(q.dir && q.dir.x * p.dir.x + q.dir.z * p.dir.z < -0.2 && all.indexOf(q) > all.indexOf(p)); });
      p.held = stuck ? (p.held ?? 0) + dt : Math.max(0, (p.held ?? 0) - dt * 0.7);
      if (stuck && p.held < 1.6) p.slow = 0.12;
    }
  }
  for (const p of all) { // step, don't jump
    const dx = p.to.x - p.off.x, dz = p.to.z - p.off.z, d = Math.hypot(dx, dz), k = d > 1.5 * dt ? (1.5 * dt) / d : 1;
    p.off.x += dx * k; p.off.z += dz * k;
  }
}
