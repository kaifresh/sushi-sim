import { Build, THREE, toon, glow, mist } from './kit.js';
import { dish } from './shop.js';
import { COUNTER, STATIONS } from '../sim/layout.js';

const shapes = {
  steam: new Build().ball(0.16, '#ffffff', 0, 0, 0).geometry(),
  puff: new Build().ball(0.16, '#cfc9c4', 0, 0, 0).geometry(), dark: new Build().ball(0.17, '#6e6870', 0, 0, 0).geometry(),
  star: new Build().add(new THREE.OctahedronGeometry(0.09), '#ffd65c', 0, 0, 0).geometry(), heart: new Build().ball(0.07, '#ec6a78', -0.045, 0.03, 0).ball(0.07, '#ec6a78', 0.045, 0.03, 0).add(new THREE.ConeGeometry(0.1, 0.15, 10), '#ec6a78', 0, -0.06, 0, { rz: Math.PI }).geometry(),
  flame: new Build().add(new THREE.ConeGeometry(0.13, 0.34, 8), '#ff9d3c', 0, 0, 0).add(new THREE.ConeGeometry(0.07, 0.22, 8), '#ffe27a', 0, -0.03, 0.07).geometry(), shard: new Build().box(0.12, 0.03, 0.1, '#f4efe2', 0, 0, 0).geometry(),
  note: new Build().ball(0.06, '#3a2c38', 0, 0, 0).box(0.02, 0.24, 0.02, '#3a2c38', 0.05, 0.12, 0).box(0.1, 0.04, 0.02, '#3a2c38', 0.09, 0.23, 0).geometry(),
  drop: new Build().ball(0.035, '#a9d6e6', 0, 0, 0, { sy: 1.4 }).geometry(), petal: new Build().ball(0.05, '#e59aa0', 0, 0, 0, { sy: 0.25, sz: 0.7 }).geometry(), feather: new Build().ball(0.07, '#fbf8f0', 0, 0, 0, { sy: 0.15, sz: 0.35 }).geometry(), page: new Build().box(0.12, 0.004, 0.18, '#fffaf0', 0, 0, 0, { r: 0 }).geometry(), bubble: new Build().ball(0.022, '#f4fbff', 0, 0, 0).geometry(),
  con1: new Build().box(0.1, 0.1, 0.02, '#cf4037', 0, 0, 0).geometry(), con2: new Build().box(0.1, 0.1, 0.02, '#5fbfb0', 0, 0, 0).geometry(), con3: new Build().box(0.1, 0.1, 0.02, '#f2c14e', 0, 0, 0).geometry(),
};
const R = (a, b) => a + Math.random() * (b - a);
export class Fx {
  constructor(scene, floatText) { this.scene = scene; this.live = []; this.floatText = floatText; this.spills = new Map(); this.food = new Map(); }
  one(shape, x, y, z, v, life, o = {}) {
    if (this.live.length > 90) return;
    const m = new THREE.Mesh(shapes[shape], o.mist ? mist : ['flame', 'star'].includes(shape) ? glow : toon); m.position.set(x, y, z); this.scene.add(m);
    this.live.push({ m, v, life, max: life, g: o.g ?? 0, grow: o.grow ?? 0, spin: o.spin ?? 0, size: o.size ?? 1, delay: o.delay ?? 0 }); m.visible = !o.delay;
  }
  play({ kind, x, z, text }) {
    if (kind === 'coin') return this.floatText(text, x, z);
    const n = { smoke: 14, crash: 12, sparkle: 12, hearts: 10, confetti: 46, music: 16, spark: 12, fire: 12, splash: 26, petals: 24, feathers: 16, paper: 16 }[kind] ?? 0;
    for (let i = 0; i < n; i++) {
      const d = i * 0.12;
      if (kind === 'smoke') this.one(i % 3 ? 'puff' : 'dark', x + R(-0.2, 0.2), 1.3, z + 0.42, [R(-0.2, 0.2), R(0.6, 1.1), R(-0.1, 0.1)], 1.8, { grow: 1.3, delay: d });
      if (kind === 'fire') { this.one('flame', x + R(-0.25, 0.25), 1.2, z, [0, R(0.5, 1), 0], 0.7, { delay: d * 2 }); }
      if (kind === 'splash') this.one('drop', x + R(-0.1, 0.1), 1.3, z + 0.65, [R(-1.2, 1.2), R(2, 4.2), R(-0.7, 0.9)], 1.1, { g: 9, delay: d * 0.9 });
      if (kind === 'petals') this.one('petal', x + R(-1.2, 1.2), R(1.9, 2.5), z + R(-0.3, 0.8), [R(-0.3, 0.3), 0, R(-0.2, 0.2)], 3, { g: 0.35, spin: 2.5, delay: d * 0.6 });
      if (kind === 'feathers') this.one('feather', x + R(-0.3, 0.3), R(1, 1.6), z + R(-0.3, 0.3), [R(-0.7, 0.7), R(0.6, 1.4), R(-0.5, 0.5)], 2.6, { g: 1.1, spin: 3, delay: 3 + d * 0.2 });
      if (kind === 'paper') this.one('page', x + R(-0.5, 0.5), 1.3, z + R(0.4, 0.8), [R(0.4, 2.4), R(0.8, 2), R(-0.4, 0.9)], 2.8, { g: 0.9, spin: 5, delay: d * 0.4 });
      if (kind === 'crash') this.one('shard', x, 0.7, z, [R(-2, 2), R(1.5, 3.4), R(-1.6, 1.6)], 0.9, { g: 9, spin: 9 });
      if (kind === 'sparkle' || kind === 'spark') this.one('star', x + R(-0.5, 0.5), R(1, 1.9), z + R(0, 0.6), [R(-0.4, 0.4), R(0.3, 1), 0], 1.1, { spin: 5, delay: d * 0.7 });
      if (kind === 'hearts') this.one('heart', x + R(-0.5, 0.5), 1.6, z, [R(-0.2, 0.2), R(0.5, 1), 0], 1.8, { delay: d });
      if (kind === 'music') this.one('note', R(-4.2, 4.2), R(1.5, 2.4), R(-1.8, 2), [R(-0.2, 0.2), 0.5, 0], 2.4, { delay: d * 2.5 });
      if (kind === 'confetti') this.one('con' + (1 + (i % 3)), x + R(-1.5, 1.5), R(2.5, 3.5), z + R(-1, 1), [R(-0.6, 0.6), R(0, 1), R(-0.5, 0.5)], 2.8, { g: 1.6, spin: 7, delay: d * 0.3 });
    }
  }
  // Small steady signs of work: steam over a busy wok, bubbles at the sink.
  ambient(dt, sim) {
    for (const a of sim.staff) {
      if (a.state !== 'work' && a.state !== 'help' || a.talk) continue;
      if (a.anim === 'wok' && Math.random() < dt * 7) this.one('steam', a.pos.x + R(-0.1, 0.1), COUNTER.top + 0.25, a.pos.z + 0.42, [R(-0.06, 0.06), R(0.35, 0.6), 0], 1.5, { grow: 1.6, size: 0.32, mist: true });
      if (a.anim === 'wok' && Math.random() < dt * 9) this.one('flame', a.pos.x + R(-0.13, 0.13), COUNTER.top + 0.04, a.pos.z + 0.43 + R(-0.08, 0.08), [0, 0.12, 0], 0.22, { size: 0.28 });
      if (a.anim === 'wash' && Math.random() < dt * 3) this.one('bubble', a.pos.x + R(-0.15, 0.2), COUNTER.top + 0.1, a.pos.z + 0.45, [R(-0.1, 0.1), R(0.15, 0.4), R(-0.05, 0.1)], 1.6, {});
    }
  }
  update(dt, sim) {
    this.ambient(dt, sim);
    for (const p of [...this.live]) {
      if (p.delay > 0) { p.delay -= dt; if (p.delay <= 0) p.m.visible = true; continue; }
      p.life -= dt; p.v[1] -= p.g * dt; const m = p.m;
      m.position.x += p.v[0] * dt; m.position.y = Math.max(0.05, m.position.y + p.v[1] * dt); m.position.z += p.v[2] * dt;
      m.rotation.x += p.spin * dt; m.rotation.y += p.spin * dt;
      const a = p.life / p.max; m.scale.setScalar(Math.max(0.01, Math.min(1, a * 2.2)) * (1 + p.grow * (1 - a)) * p.size);
      if (p.life <= 0) { this.scene.remove(m); this.live.splice(this.live.indexOf(p), 1); }
    }
    for (const s of sim.spills) if (!this.spills.has(s)) {
      const c = { food: '#d98b5a', soup: '#c98f4a', plates: '#f4efe2' }[s.kind], b = new Build();
      b.tube(0.3, 0.32, 0.02, c, 0, 0, 0, { sx: 1.3 }).tube(0.16, 0.17, 0.02, c, 0.36, 0, 0.14).tube(0.1, 0.11, 0.02, c, -0.38, 0, -0.16); for (let i = 0; i < 5; i++) b.box(0.09, 0.05, 0.08, i % 2 ? '#fffdf4' : '#8cbf5a', R(-0.3, 0.3), 0.03, R(-0.2, 0.2), { ry: i });
      const m = b.mesh({ cast: false }); m.position.set(s.x, 0.025, s.z); this.scene.add(m); this.spills.set(s, m);
    }
    for (const [s, m] of this.spills) if (!sim.spills.includes(s)) { this.scene.remove(m); this.spills.delete(s); }
    this.showFood(sim);
  }
  showFood(sim) {
    const want = new Map(), put = (key, kind, x, y, z) => want.set(key + kind, { kind, x, y, z });
    sim.tableSpots.forEach((t, i) => {
      const st = sim.tables[i], at = (k) => [t.x - 0.07, 0.785, t.z + (k % 2 ? 0.15 : -0.15)];
      if (st.dirty || st.food === 'empty') for (const k of [0, 1]) put(`t${i}-${k}`, 'empty', ...at(k));
      else if (st.food) st.food.slice(0, 3).forEach((f, k) => put(`t${i}-${k}`, f, ...(k > 1 ? [t.x - 0.2, 0.785, t.z] : at(k))));
    });
    let k = 0; const T = COUNTER.top + 0.015, Z = COUNTER.z;
    for (const j of sim.tasks) if ((j.type === 'serve' || j.type === 'pack') && !j.dead && !(j.primary?.stage === 1) && k < 4) { put(`p${j.id}`, j.ref.order.items[0].menu.id, 0.27 + (k % 2) * 0.33, T, Z + (k > 1 ? 0.14 : -0.14)); k++; }
    sim.shelf.slice(0, 4).forEach((g, i) => put(`s${g.id}`, 'bag', STATIONS.shelf.x - 0.2 + (i % 2) * 0.34, T, Z + (i > 1 ? -0.12 : 0.12)));
    for (let i = 0; i < Math.min(18, sim.dishes); i += 4) put(`d${i}`, 'dishes', STATIONS.sink.x + (i > 7 ? -0.3 : 0.38), T + (i % 8 ? 0.17 : 0), Z + 0.2);
    for (const [key, w] of want) if (!this.food.has(key)) { const m = dish(w.kind); m.position.set(w.x, w.y, w.z); m.scale.setScalar(w.kind === 'bag' ? 0.8 : w.y < 0.9 ? 0.56 : w.kind === 'dishes' ? 0.6 : 0.6); this.scene.add(m); this.food.set(key, m); }
    for (const [key, m] of this.food) if (!want.has(key)) { this.scene.remove(m); this.food.delete(key); }
  }
  clear() { for (const m of [...this.food.values(), ...this.spills.values(), ...this.live.map((p) => p.m)]) this.scene.remove(m); this.food.clear(); this.spills.clear(); this.live = []; }
}
