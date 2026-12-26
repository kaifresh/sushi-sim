import { Build, THREE, cloth, ink, toon } from './kit.js';
import { BASE, EXPR, FOR_ICON, Face, HEAD_Y, viseme } from './face.js';
import { B, J, makeBones } from './skin.js';
import { bodyGeometry, lookFor } from './wardrobe.js';
import { dish } from './shop.js';
import { tool } from './tools.js';
import { COUNTER } from '../sim/layout.js';

const geos = new Map();
const S = Math.sin, V = (x, y, z) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0);
const UPPER = 0.23, LOWER = 0.268; // shoulder to elbow, elbow to palm
const SIZE = 1.06, TABLE = 0.775;
const q1 = new THREE.Quaternion(), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0), v4 = V(0, 0, 0);

export class Person {
  constructor(look, outlines) {
    const L = (this.L = lookFor(look)); this.key = JSON.stringify(look); this.phase = Math.random() * 9;
    const id = JSON.stringify(L); if (!geos.has(id)) geos.set(id, bodyGeometry(L));
    const { bones, list, inverses } = makeBones(); this.b = bones;
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.tilt.add(bones.hips);
    const skeleton = new THREE.Skeleton(list, inverses);
    for (const mat of outlines ? [cloth, ink] : [cloth]) {
      const m = new THREE.SkinnedMesh(geos.get(id), mat); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false;
      m.castShadow = m.receiveShadow = mat === cloth; this.tilt.add(m); if (mat === cloth) this.mesh = m;
    }
    this.skeleton = skeleton;
    this.face = new Face(L); this.face.mesh.position.y = HEAD_Y - J.head[1]; bones.head.add(this.face.mesh);
    bones.head.scale.setScalar(L.head);
    this.size = L.scale * SIZE; this.root.scale.setScalar(this.size); this.height = 1.68 * this.size;
    this.hands = [V(-0.19, 0.74, 0.03), V(0.19, 0.74, 0.03)]; this.props = {}; this.blink = 2; this.angle = null; this.gait = 0; this.step = this.phase; this.v = V(0, 0, 0); this.pace = 0; this.f = { ...BASE }; this.sink = 0; this.cur = { lean: 0, twist: 0, roll: 0, hx: 0, hy: 0, hz: 0, side: 0, palm: 0, th: [0, 0], sh: [0, 0], ft: [0, 0] };
  }
  dispose() { this.face.dispose(); this.skeleton.dispose(); }
  prop(k, parent = 'tilt') { // made the first time somebody needs one
    let p = this.props[k];
    if (!p) { p = this.props[k] = k.startsWith('dish:') ? dish(k.slice(5)) : tool(k); (parent === 'tilt' ? this.tilt : this.b[parent]).add(p); if (k.startsWith('dish:')) p.scale.setScalar(k === 'dish:bag' ? 0.8 : 0.72); }
    p.used = true; return p;
  }
  // Two-bone reach: put palm i on a point given in standing coordinates.
  reach(i, chestY) {
    const s = i ? 1 : -1, ua = this.b['ua' + i], la = this.b['la' + i], T = v1.copy(this.hands[i]); T.y -= chestY; T.applyQuaternion(q1.copy(this.b.chest.quaternion).invert());
    const d = v2.copy(T).sub(ua.position), len = Math.min(0.49, Math.max(0.1, d.length())), dir = d.normalize();
    const cosA = (UPPER * UPPER + len * len - LOWER * LOWER) / (2 * UPPER * len), pole = v3.set(s * 0.75, -0.8, -0.55); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const c = Math.min(1, Math.max(-1, cosA)), up = v4.copy(dir).multiplyScalar(c).addScaledVector(pole, Math.sqrt(1 - c * c));
    ua.quaternion.setFromUnitVectors(DOWN, up);
    const fore = dir.multiplyScalar(len).addScaledVector(up, -UPPER).normalize().applyQuaternion(q1.copy(ua.quaternion).invert());
    la.quaternion.setFromUnitVectors(DOWN, fore);
    this.b['ha' + i].rotation.set(0, -s * this.cur.palm, 0);
  }
  update(e, t, dt) {
    const p = this.phase, sit = e.sitting, sz = this.size, fly = e.fly ?? 0, R = this.root.position, to = e.view ?? e.pos;
    this.root.visible = !e.hidden;
    // Glide after the simulated position on a soft spring: corners round off, and starts and stops ease.
    if (this.angle === null || e.hidden || Math.hypot(to.x - R.x, to.z - R.z) > 1.5) { R.x = to.x; R.z = to.z; this.v.set(0, 0, 0); this.angle ??= e.rot; }
    else for (const n of ['x', 'z']) { const w = 17, x = w * dt, d = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = R[n] - to[n], q = (this.v[n] + w * c) * dt; this.v[n] = (this.v[n] - w * q) * d; R[n] = to[n] + (c + q) * d; }
    const going = Math.hypot(this.v.x, this.v.z), want = e.path?.length > 0 && !e.talk; this.pace += (going - this.pace) * (1 - Math.exp(-dt * 9));
    this.gait += ((sit || fly ? 0 : Math.min(1, this.pace / 0.55)) - this.gait) * (1 - Math.exp(-dt * 11));
    const moving = fly ? want : this.gait > (this.moving ? 0.2 : 0.4) && !sit; this.moving = moving;
    R.y = fly ? (this.up = (this.up ?? fly) + ((want ? fly : fly * 0.5) - (this.up ?? fly)) * (1 - Math.exp(-dt * 3))) + S(t * 2.3 + p) * 0.05 : 0;
    // Two people talking turn a little towards the audience, as on a stage, and keep their eyes on each other.
    const rot = Math.atan2(S(e.rot), Math.cos(e.rot)), open = (e.talk || (e.scripted && !want)) && !sit && e.talk?.anim !== 'hug' && Math.abs(rot) > 0.7 && Math.abs(rot) < 2.4 ? Math.sign(rot) * 0.72 - rot : 0; this.aside = open ? Math.sign(rot) : 0;
    // Face the way you are actually going; otherwise, whatever you are working on.
    const face = going > 0.45 && !sit && !e.talk && (want || e.dir) ? Math.atan2(this.v.x, this.v.z) : want && !sit && going > 0.1 ? this.angle : e.rot + open;
    const turn = ((face - this.angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    this.angle += turn * (1 - Math.exp(-dt * 8)); this.root.rotation.y = this.angle;
    // Legs turn over with the ground covered, so feet don't skate.
    const amp = Math.min(0.58, 0.16 + this.pace * 0.21), stepLen = 1.62 * sz * S(amp); this.step += (going * dt * Math.PI) / stepLen;
    if (e.hidden) return;
    const talk = this.speech(e, t, dt), loud = talk?.loud ?? 0;
    let anim = e.talkAnim ?? (moving ? 'walk' : e.scriptAnim ?? e.anim ?? 'idle');
    const mood = e.mood ?? (e.group ? (e.group.sat - 0.5) * 2 : 0.2), icon = e.bubble?.kind === 'icon' ? e.bubble.text : null;
    if (!moving && !e.carry && icon === '👏') anim = 'clap'; if (!moving && anim === 'idle' && icon === '🎵') anim = 'dance'; if (icon === '🙉') anim = 'ears';
    for (const k in this.props) this.props[k].used = false;

    const ct = COUNTER.top / sz, tt = TABLE / sz, seat = sit || fly ? 0.33 : 0, top = 1 - seat, mouth = 1.345 - seat; // counter, table and mouth heights
    let a = [-0.195, 0.745 - seat * 0.2, 0.03], b = [0.195, 0.745 - seat * 0.2, 0.03], lean = 0.02, twist = 0, roll = 0, side = 0, hx = 0.02, hy = S(t * 0.55 + p) * 0.3 * (S(t * 0.21 + p * 2) > 0 ? 1 : 0.2), hz = 0, th = [0, 0], sh = [0, 0], ft = [0, 0], dy = 0, palm = 0;
    const use = (k, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = this.prop(k); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
    const breath = S(t * 1.9 + p);
    switch (anim) {
      case 'walk': {
        const w = this.step, f = S(w), g = Math.cos(w), G = this.gait, lift = (x) => Math.max(0, x) ** 1.4;
        th = [(-f * amp - 0.16 * lift(g)) * G, (f * amp - 0.16 * lift(-g)) * G]; sh = [(0.1 + lift(g) * (0.45 + amp)) * G, (0.1 + lift(-g) * (0.45 + amp)) * G]; ft = [f * amp * 0.45 * G, -f * amp * 0.45 * G];
        const sw = amp * 0.36 * G; a = [-0.2, 0.765 + Math.abs(f) * 0.025, 0.03 - f * sw]; b = [0.2, 0.765 + Math.abs(f) * 0.025, 0.03 + f * sw]; dy = (g * g - 0.6) * 0.022 * G; twist = f * 0.075 * G; roll = g * 0.014 * G; side = g * 0.008; lean = 0.035 + this.pace * 0.022; hx = 0; hy = S(t * 0.5 + p) * 0.12;
        if (mood < -0.3) { hx = 0.28; lean += 0.07; }
        break;
      }
      case 'chop': { const c = Math.abs(S(t * 9 + p)), drift = S(t * 0.7 + p) * 0.035; const crying = icon === '😭'; a = [-0.055 + drift, ct + 0.052 + c * 0.055, 0.29]; b = [0.075 + drift * 0.6, ct + 0.045, 0.32]; lean = 0.15; hx = 0.3; hy = S(t * 0.7 + p) * 0.12; palm = 0.8; use('knife', a[0] + 0.012, a[1] - 0.008, a[2] + 0.03, 0.16 - c * 0.22, 0.12, 0); use(crying ? 'onion' : 'roll', 0.0, ct + 0.022, 0.42); break; }
      case 'wok': { const w = t * 5 + p, up = Math.max(0, S(w)); b = [0.17, ct + 0.13 + up * 0.055, 0.28 - Math.cos(w) * 0.025]; a = [-0.13 + S(t * 3 + p) * 0.03, ct + 0.21 + S(t * 4) * 0.012, 0.29]; lean = 0.1; hx = 0.24; use('wok', -0.035, ct + 0.065 + up * 0.05, 0.4 - Math.cos(w) * 0.025, up * -0.22, 0.32, 0); use('ladle', a[0] + 0.01, a[1] - 0.0, a[2], 0.45, 0.45, 0); if (up > 0.25) use('tossed', -0.035, ct + 0.12 + up * 0.17, 0.4, t * 3, 0, 0); break; }
      case 'wash': { const w = t * 7; b = [0.085, ct + 0.06, 0.3]; a = [0.0 + Math.cos(w) * 0.045, ct + 0.09 + S(w) * 0.04, 0.33]; lean = 0.18; hx = 0.32; palm = 0.5; use('plate', 0.03, ct + 0.075, 0.375, 1.1, 0, 0); use('sponge', a[0] + 0.005, a[1] + 0.0, a[2] + 0.025, 1.0, 0, w * 0.1); use('suds', 0.01, ct + 0.012, 0.4).scale.setScalar(1 + S(t * 3) * 0.08); break; }
      case 'wipe': { const w = t * 5; a = [-0.05 + Math.cos(w) * 0.12, tt + 0.045, 0.34 + S(w) * 0.05]; b = [0.2, tt + 0.03, 0.27]; lean = 0.42; hx = 0.08; twist = Math.cos(w) * 0.08; palm = 1.2; use('towel', a[0], a[1] - 0.03, a[2] + 0.02, 0, S(w) * 0.2, 0); break; }
      case 'write': { b = [0.07, 1.06, 0.235]; a = [-0.01 + S(t * 13) * 0.008 + S(t * 1.6) * 0.018, 1.115 + Math.cos(t * 11) * 0.004, 0.245]; const ask = S(t * 1.3 + p) > 0.35; hx = ask ? -0.02 : 0.34; hy = ask ? 0 : 0.05; use('pad', 0.03, 1.085, 0.27, 0.45, 0.1, 0); use('pencil', a[0] + 0.012, a[1] - 0.004, a[2] + 0.02, 0, 0.5, -0.35); break; }
      case 'type': a = [-0.07 + S(t * 3.1) * 0.03, ct + 0.2 + Math.max(0, S(t * 10)) * 0.022, 0.29]; b = [0.07 + S(t * 2.3) * 0.02, ct + 0.2 + Math.max(0, S(t * 10 + 2)) * 0.022, 0.29]; hx = 0.22; lean = 0.07; palm = 1.25; if (e.pos.z > COUNTER.z) { a[1] = b[1] = 1.02; use('pad', 0, 1.02, 0.31, 0.5, 0, 0); } break;
      case 'rummage': { const w = S(t * 2.6 + p), u = S(t * 1.7 + p); a = [-0.14 + w * 0.05, 1.2 + u * 0.14, 0.36]; b = [0.15 + u * 0.05, 1.12 - w * 0.16, 0.36]; lean = 0.14 + u * 0.05; hx = -0.06 + w * 0.14; hy = u * 0.3; twist = w * 0.08; palm = 0.4; break; } // where did we put them
      case 'reach': a = [-0.1, ct + 0.09 + S(t * 3) * 0.02, 0.33]; b = [0.1, ct + 0.09 - S(t * 3) * 0.02, 0.33]; lean = 0.13; hx = 0.18; palm = 0.7; break;
      case 'mop': { const w = S(t * 3.6); a = [-0.02 + w * 0.05, 1.08, 0.2]; b = [0.05 + w * 0.14, 0.88, 0.24]; twist = w * 0.22; lean = 0.16; hx = 0.26; th = [-0.16, 0.14]; use('mop', 0.05 + w * 0.14, 0.9, 0.27, -0.32, 0, 0.1 + w * 0.22); break; }
      case 'fix': { const w = S(t * 6); a = [-0.05, ct + 0.05 + w * 0.05, 0.33]; b = [0.12, ct + 0.02, 0.31]; lean = 0.26; hx = 0.16; use('wrench', a[0] + 0.01, a[1] + 0.02, a[2] + 0.03, 0.9 + w * 0.35, 0, 0.4); if (e.pos.z < COUNTER.z) use('toolbox', 0.32, ct, 0.38, 0, 0.3, 0); break; }
      case 'phone': { const desk = e.task?.type === 'phone' || e.isStaff !== true; if (desk && e.isStaff) { a = [-0.135, mouth + 0.02, 0.055]; b = [0.12, 1.02 + S(t * 4) * 0.03, 0.22]; hz = 0.12; hx = 0.05; use('phone', -0.157, mouth + 0.055, 0.045, 0.05, 1.5, -0.12); } else { a = [-0.03, 1.09, 0.24]; b = [0.05, 1.06 + Math.max(0, S(t * 7)) * 0.01, 0.235]; hx = 0.42; hy = 0; use('mobile', 0.0, 1.13, 0.265, -0.55, 0, 0); } break; }
      case 'admire': a = [-0.08, 1.2, 0.27]; b = [0.12, 1.5 + S(t * 3) * 0.015, 0.05]; hz = S(t * 1.2) * 0.16; hx = -0.06; hy = S(t * 0.9) * 0.3; use('mirror', a[0], a[1] + 0.03, a[2], -0.1, 0.1, 0); break;
      case 'wave': a = [-0.26 + S(t * 8) * 0.055, 1.46, 0.1]; hz = S(t * 4) * 0.05; hx = -0.05; hy = 0; break;
      case 'clap': { const c = Math.abs(S(t * 9 + p)) * 0.07; a = [-0.015 - c, 1.12 - seat, 0.24]; b = [0.015 + c, 1.12 - seat, 0.24]; hx = -0.04; dy = c * 0.1; break; }
      case 'dance': { const w = t * 5 + p; a = [-0.2, 1.0 + S(w) * 0.09, 0.16]; b = [0.2, 1.0 - S(w) * 0.09, 0.16]; side = S(w * 0.5) * 0.05; roll = S(w * 0.5) * 0.05; dy = -Math.abs(S(w)) * 0.022; hz = S(w * 0.5) * 0.14; th = [-Math.max(0, S(w * 0.5)) * 0.3, -Math.max(0, -S(w * 0.5)) * 0.3]; sh = [Math.max(0, S(w * 0.5)) * 0.6, Math.max(0, -S(w * 0.5)) * 0.6]; break; }
      case 'ears': a = [-0.165, 1.43 - seat, 0.03]; b = [0.165, 1.43 - seat, 0.03]; hx = 0.25; lean = 0.1; break;
      case 'fan': { const w = S(t * 9); a = [-0.12 + w * 0.13, 1.5, 0.2]; b = [0.12 + w * 0.13, 1.5, 0.2]; hx = -0.35; twist = w * 0.1; use('towel', w * 0.13, 1.56, 0.22, 1.2 + w * 0.3, 0, w * 0.4).scale.setScalar(1.8); break; }
      case 'violin': { const w = S(t * 3.4); b = [0.2, 1.235, 0.3]; a = [-0.13 - w * 0.09, 1.21 + w * 0.035, 0.2]; hz = -0.2; hy = 0.35; hx = 0.1; side = w * 0.012; lean = 0.03 + w * 0.02; use('violin', 0.085, 1.232, 0.12, 0, 0.42, -0.2); use('bow', a[0] + 0.21, a[1] + 0.065, a[2] + 0.02, 0, -0.18, -0.12); break; }
      case 'argue': { const w = t * 6 + p; a = [-0.13 + S(w) * 0.07, 1.16 + S(w * 1.3) * 0.1, 0.27]; b = [0.2, 1.02 + S(w * 0.9) * 0.12, 0.2]; hz = S(w * 1.1) * 0.06; lean = 0.13 + S(w) * 0.03; twist = S(w * 0.7) * 0.1; hx = -0.04; hy = 0; dy = Math.abs(S(w)) * 0.008; break; }
      case 'sulk': a = [0.075, 1.045, 0.165]; b = [-0.075, 1.075, 0.175]; hx = 0.38; hy = 0.25; lean = 0.06; break; // arms crossed
      case 'slip': roll = 1.35; th = [-0.9, -0.3]; sh = [0.5, 0.9]; a = [-0.42, 1.35, 0.1]; b = [0.4, 1.4, 0.15]; break;
      case 'eat': { const c = Math.min(1, Math.max(0, S(t * 1.7 + p) * 1.6 + 0.3)), at = sit ? tt + 0.09 : 1.0; b = [0.1, at + 0.07, 0.27]; const m = [-0.105, mouth - 0.01, 0.135], d = [0.09, at + 0.15, 0.205]; a = [d[0] + (m[0] - d[0]) * c - 0.05, d[1] + (m[1] - d[1]) * c, d[2] + (m[2] - d[2]) * c - 0.02]; hx = 0.24 - c * 0.18; lean = 0.09; hy = 0; use('bowl', 0.095, at + 0.055, 0.32); const rx = 0.5 - c * 0.42, ry = 0.3 + c * 0.95; use('chopsticks', a[0] + 0.005, a[1] + 0.01, a[2] + 0.02, rx, ry, 0); if (c > 0.12 && c < 0.93 && Math.cos(t * 1.7 + p) > 0) use('morsel', a[0] + 0.005, a[1] + 0.01, a[2] + 0.02, rx, ry, 0); this.chew = c < 0.5; break; }
      default: {
        dy = breath * 0.003; const w = S(t * 0.33 + p) * 0.012; side = w; th = [-0.02, 0.02];
        if (sit) { a = [-0.1, tt + 0.045, 0.27]; b = [0.09, tt + 0.045, 0.28]; palm = 1.2; hx = 0.05; if (e.group?.state === 'waitFood' && S(t * 0.3 + p) > 0.5) { a = [-0.05, mouth - 0.075, 0.13]; lean = 0.12; hz = 0.12; } }
        else if (e.isStaff && e.pos.z < COUNTER.z && e.pos.z > -1.55 && Math.cos(e.rot) > 0.8) { a = [-0.14, ct + 0.035, 0.27]; b = [0.15, ct + 0.035, 0.27]; palm = 1.2; lean = 0.07; }
        else if (p > 6) { a = [0.035, 0.86, 0.15]; b = [-0.02, 0.88, 0.16]; } // hands folded
        else if (p > 3.6 && !e.isStaff) { b = [0.155, 0.93, 0.05]; }
        if (mood < -0.35) hx = 0.24;
      }
    }
    // Talking takes the whole body: the head nods along and a free hand makes the point.
    if (talk) { hx += S(t * 7.3 + p) * 0.045 - 0.03; hz += S(t * 3.1 + p) * 0.05; hy *= 0.3; lean += 0.03 + loud * 0.05; if (!e.carry && ['idle', 'sulk'].includes(anim) && !moving) { const w = S(t * 4.6 + p), y = sit ? tt + 0.2 : 1.05; a = [-0.17 - w * 0.05, y + S(t * 5.3) * 0.06 + loud * 0.08, 0.27]; palm = 0.5; if (loud) b = [0.19 + w * 0.05, y - 0.02 + S(t * 4.9 + 1) * 0.06, 0.25]; } }
    if (sit || fly) { th = [-1.5, -1.5]; sh = fly ? [1.15, 1.35] : [1.5, 1.46]; if (fly) { th = [-0.95, -1.1]; ft = [0.5, 0.4]; } }
    if (fly) { use('broom', 0, 0.42, 0.05); use('parcel', 0, 0.57, -0.4); if (moving) { a = [-0.045, 0.52, 0.3]; b = [0.045, 0.52, 0.42]; lean = 0.24; hx = -0.2; roll = S(t * 1.4) * 0.05; } else b = [0.04, 0.5, 0.26]; }
    const c = e.carry;
    if (c) {
      const bob = moving ? Math.abs(Math.cos(this.step)) * 0.012 : 0;
      if (c === 'bag') { a = [-0.22, 0.78, 0.07 + (moving ? S(this.step) * 0.04 : 0)]; use('dish:bag', a[0], a[1] - 0.345, a[2], 0, 0.3, 0); }
      else if (c === 'knife') { a = [-0.2, 1.2, 0.22]; use('knife', a[0], a[1], a[2] + 0.02, -1.0, 0, 0); }
      else if (c === 'flowers') { a = [-0.07, 1.02 + bob, 0.24]; b = [0.09, 0.96 + bob, 0.24]; use('flowers', 0.0, 0.98 + bob, 0.29, 0.25, 0, -0.12); }
      else if (c === 'fish') { a = [-0.13, 1.0 + bob, 0.27]; b = [0.13, 1.0 + bob, 0.27]; palm = -1.2; use('fish', 0, 1.075 + bob, 0.3, 0.2, 0, S(t * 6) * 0.04); }
      else { a = [-0.12, 1.02 + bob, 0.27]; b = [0.12, 1.02 + bob, 0.27]; palm = -1.2; use('dish:' + (c === 'plate' ? e.task?.ref?.order?.items[0].menu.id ?? 'dragon' : c), 0, 1.045 + bob, 0.33); }
    }
    if (e.shake > (e.now ?? 0)) hz = S(t * 40) * 0.1;

    // ease towards the pose
    const k = 1 - Math.exp(-dt * (moving ? 22 : 13)), C = this.cur, E = (n, v) => { C[n] += (v - C[n]) * k; };
    E('lean', lean); E('twist', twist); E('roll', roll); E('side', side); E('hx', hx); E('hy', hy); E('hz', hz); E('palm', palm);
    for (let i = 0; i < 2; i++) { C.th[i] += (th[i] - C.th[i]) * k; C.sh[i] += (sh[i] - C.sh[i]) * k; C.ft[i] += (ft[i] - C.ft[i]) * k; this.b['th' + i].rotation.x = C.th[i]; this.b['th' + i].rotation.z = (i ? 1 : -1) * (sit ? 0.06 : 0.015); this.b['sh' + i].rotation.x = C.sh[i]; this.b['ft' + i].rotation.x = C.ft[i]; }
    this.sink += (seat - this.sink) * k;
    const hip = J.hips[1] - this.sink + dy; this.b.hips.position.set(C.side, hip, 0); this.b.hips.rotation.set(C.lean * 0.25, C.twist * -0.4, 0);
    this.b.chest.rotation.set(C.lean * 0.85, C.twist, 0); this.b.chest.scale.set(1, 1, 1 + breath * 0.006); this.tilt.rotation.z = C.roll; this.tilt.position.y = anim === 'slip' ? 0.14 : 0;
    this.b.head.rotation.set(C.hx - C.lean * 0.7 - 0.07, C.hy, C.hz); // chin up a little, so faces read from above
    [a, b].forEach((q, i) => { this.hands[i].lerp(v1.set(...q), anim === 'chop' || anim === 'wash' ? Math.min(1, dt * 30) : k); this.reach(i, hip + 0.11); });
    for (const n in this.props) this.props[n].visible = this.props[n].used;

    this.express(e, { t, dt, anim, icon, mood, talk, moving });
  }
  // Is this person talking right now, and what shape is the sound? Lines on
  // screen are spoken letter by letter; other chatter is made-up syllables.
  speech(e, t, dt) {
    const say = e.bubble?.kind === 'say' ? e.bubble : null, p = this.phase;
    if (say) {
      if (this.line !== say) { this.line = say; this.said = 0; } else this.said += dt * 11;
      if (this.said >= say.text.length) return null;
      const c = say.text[Math.floor(this.said)], word = say.text.split(' ').find((_, i, all) => all.slice(0, i + 1).join(' ').length > this.said) ?? '';
      return { v: viseme(c), loud: /^[^a-z]*[A-Z]{2,}/.test(word) ? 1 : say.text.includes('!') ? 0.6 : e.talk?.anim === 'argue' ? 0.5 : 0, ask: say.text.includes('?') };
    }
    this.line = null;
    const babble = (loud = 0) => { const n = t * 8.2 + p * 5; return S(n * 0.23) > 0.86 ? { v: viseme(' '), loud } : { v: viseme('amoetaliusweo'[Math.floor(Math.abs(S(Math.floor(n) * 78.2) * 43.7) * 13) % 13]), loud }; };
    if (e.talk?.anim === 'argue') { const o = e.talk.with; return o?.bubble?.kind === 'say' || (Math.floor(t / 1.4) + (e.id < o?.id ? 1 : 0)) % 2 ? null : babble(0.7); }
    const g = e.group, turn = (a, b) => (Math.floor(t / 2.3 + (g?.born ?? 0)) % (a + 1)) === b;
    if (g && e.sitting && g.people.length > 1 && g.sat > 0.4 && ['waitOrder', 'waitFood', 'bill'].includes(g.state) && turn(2, g.people.indexOf(e))) return babble();
    if (e.isStaff && e.state === 'work' && !e.talk && (e.anim === 'phone' || (['write', 'type', 'wave'].includes(e.anim) && e.task?.type !== 'uber')) && S(t * 1.3 + p) > 0) return babble();
    return null;
  }
  express(e, { t, dt, anim, icon, mood, talk, moving }) {
    const p = this.phase, f = this.f, busy = ['chop', 'wok', 'wash', 'write', 'wipe', 'fix', 'mop', 'rummage'].includes(anim), stress = e.stress ?? 0;
    const name = FOR_ICON[icon] ?? { argue: talk ? 'furious' : 'angry', sulk: 'sulk', slip: 'wince', violin: 'bliss', clap: 'delight', dance: 'delight', fan: 'panic', ears: 'wince', admire: 'smug' }[anim]
      ?? (mood > 0.45 ? 'happy' : mood > 0.12 ? 'content' : mood > -0.12 ? 'calm' : mood > -0.4 ? 'glum' : stress > 0.5 ? 'annoyed' : 'sad');
    const to = { ...BASE, ...EXPR[name] };
    if (!FOR_ICON[icon] && !talk && !e.talk) {
      if (busy) { to.brI -= 0.35; to.brO -= 0.1; to.squint += 0.12; to.gy = -0.9; if (stress > 0.45) { to.sweat = 1; to.brI += 0.5; to.brO -= 0.3; } if (this.L.tongue && anim === 'chop') Object.assign(to, { shape: 'tongue' }); }
      else { // little private thoughts
        const n = Math.floor(t / 2.4 + p * 3), r = Math.abs(S(n * 45.1) * 91.7) % 1; to.gx = Math.round(S(n * 12.9) * 1.6) / 1.6; to.gy += Math.round(S(n * 7.7) * 1.2) * 0.35;
        if (r < 0.14) { to.brI += 0.5; to.brO += 0.7; } else if (r < 0.26) { to.skew += 0.6; to.curve += 0.3; } else if (r < 0.34 && mood < 0.2) { to.puff = 1; }
      }
    }
    if (anim === 'eat' && !FOR_ICON[icon]) { if (this.chew) { to.shape = 'chew'; to.open = 0; to.chew = S(t * 9 + p); if (mood > 0.35) to.eyes = 'happy'; } else { to.shape = ''; to.open = 0.75; to.wide = 0.85; to.lid = 0.8; to.gy = -0.6; } }
    if (talk) { // the mouth belongs to the words, the rest of the face to the feeling
      const [open, wide, round] = talk.v; to.shape = ''; to.open = Math.min(1.3, open * (1.15 + talk.loud * 0.5)); to.wide = wide * (to.curve > 0.5 ? 1.12 : 1) * (1 + talk.loud * 0.12); to.round = round; to.teeth = 1; to.curve *= 0.6; to.gx = this.aside * 0.7; to.gy = 0; if (to.eyes === 'happy') { to.eyes = ''; to.squint = 0.3; }
      const beat = Math.max(0, S(t * 3.4 + p)); to.brI += beat * 0.35 + (talk.ask ? 0.6 : 0); to.brO += beat * 0.35 + (talk.ask ? 0.9 : 0);
    }
    if (this.aside) to.gx = this.aside * 0.7;
    this.blink -= dt; if (this.blink < -0.15) this.blink = 1.4 + Math.random() * 3.4;
    if (this.blink < 0) to.lid *= this.blink > -0.04 || this.blink < -0.11 ? 0.45 : 0;
    const slow = 1 - Math.exp(-dt * 11), quick = 1 - Math.exp(-dt * (to.open > f.open ? 48 : 20)); // snaps open, closes softer
    for (const n in to) f[n] = typeof to[n] === 'string' ? to[n] : f[n] + (to[n] - f[n]) * (n === 'open' || n === 'wide' || n === 'round' || n === 'lid' || n === 'chew' ? quick : slow);
    this.face.draw(f);
  }
}

/* Non-human visitors. */
export class Animal {
  constructor(look, outlines = true) {
    const b = new Build(), kind = (this.kind = look.type), K = '#2f2a33'; this.key = JSON.stringify(look); this.L = { scale: 0.5 }; this.height = 0.75;
    this.root = new THREE.Group(); this.legs = []; this.wings = [];
    const add = (m, x, y, z) => { m.position.set(x, y, z); this.root.add(m); return m; }, leg = (x, z, h, f) => this.legs.push(add(f(new Build()).mesh({ outline: outlines }), x, h, z));
    const eyes = (x, y, z, r, white = '#fffaf0', slit) => { for (const s of [-1, 1]) b.ball(r, white, s * x, y, z, { sz: 0.55 }).ball(r * 0.62, '#1d161b', s * x * 0.97, y, z + r * 0.38, { sz: 0.5, sx: slit ? 0.5 : 1 }).ball(r * 0.24, '#fff', s * x * 0.97 + r * 0.2, y + r * 0.36, z + r * 0.7); };
    if (kind === 'ibis' || kind === 'seagull') {
      const gull = kind === 'seagull', W = gull ? '#fbf8f0' : '#f1ebdd', G = '#9fadb8', legC = gull ? '#e59a3c' : '#a8605a', h = gull ? 0.2 : 0.34;
      b.ball(0.13, W, 0, h + 0.12, 0, { sz: 1.65, sy: 0.92 }).ball(0.075, gull ? K : W, 0, h + 0.14, -0.24, { sz: 1.7, sy: 0.45 });
      if (gull) { b.pill(0.062, 0.09, W, 0, h + 0.24, 0.16, { rx: 0.35 }).ball(0.075, W, 0, h + 0.33, 0.2).add(new THREE.ConeGeometry(0.024, 0.1, 14), '#e9a83c', 0, h + 0.32, 0.31, { rx: Math.PI / 2 + 0.12 }).ball(0.011, '#c84a3a', 0, h + 0.307, 0.335); eyes(0.052, h + 0.35, 0.238, 0.0165, '#f3df8c'); }
      else { b.wire([[0, h + 0.17, 0.15], [0, h + 0.27, 0.225], [0, h + 0.4, 0.2], [0, h + 0.53, 0.2]], 0.032, K).ball(0.055, K, 0, h + 0.53, 0.2, { sz: 1.25 }).wire([[0, h + 0.53, 0.25], [0, h + 0.5, 0.34], [0, h + 0.42, 0.42], [0, h + 0.31, 0.46]], 0.0125, '#3d353d').ball(0.0125, '#3d353d', 0, h + 0.31, 0.46); eyes(0.043, h + 0.545, 0.225, 0.013); for (let i = 0; i < 5; i++) b.pill(0.012, 0.11, K, (i - 2) * 0.024, h + 0.13, -0.27, { rx: 1.2, rz: (i - 2) * 0.12 }); }
      for (const s of [-1, 1]) { const w = new Build().ball(0.1, gull ? G : W, 0, -0.02, -0.03, { sx: 0.28, sy: 0.75, sz: 1.75 }); for (let i = 0; i < 4; i++) w.ball(0.05, i > 2 || (!gull && i > 1) ? K : gull ? G : W, 0, -0.03 + i * 0.012, -0.12 - i * 0.028, { sx: 0.25, sy: 0.55, sz: 1.5 }); const m = add(w.mesh({ outline: outlines }), s * 0.115, h + 0.15, 0.02); m.userData.s = s; this.wings.push(m); }
      if (gull) { const o = this.span = new THREE.Group(); for (const s of [-1, 1]) { const w = new Build().ball(0.12, G, s * 0.19, 0, 0, { sx: 1.7, sy: 0.12, sz: 0.75 }).ball(0.1, G, s * 0.42, 0.01, -0.03, { sx: 1.7, sy: 0.1, sz: 0.6 }).ball(0.05, K, s * 0.6, 0.01, -0.06, { sx: 1.7, sy: 0.12, sz: 0.6 }).mesh({ outline: outlines }); w.userData.s = s; o.add(w); } o.position.set(0, h + 0.18, 0.02); this.root.add(o); }
      for (const s of [-1, 1]) leg(s * 0.05, 0, h + 0.03, (l) => { l.tube(0.0095, 0.0085, h, legC, 0, -h / 2, 0); for (const a of [-0.5, 0, 0.5]) l.pill(0.0075, 0.05, legC, Math.sin(a) * 0.035, -h - 0.02, 0.035, { rx: Math.PI / 2, rz: 0, ry: 0 }); return l; });
    } else if (kind === 'roach') { b.ball(0.05, '#7a4328', 0, 0.035, 0, { sz: 1.7, sy: 0.5 }).ball(0.026, '#5c301d', 0, 0.038, 0.085).box(0.002, 0.004, 0.12, '#4c2616', 0, 0.062, -0.01, { r: 0.001 }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.pill(0.004, 0.06, '#5c301d', s * 0.06, 0.022, -0.045 + i * 0.045, { rz: s * 1.1, ry: s * (0.4 - i * 0.4) }); b.pill(0.0022, 0.11, '#5c301d', s * 0.028, 0.065, 0.15, { rx: 1.2, rz: s * -0.35 }); } eyes(0.015, 0.05, 0.103, 0.0085); }
    else {
      const cat = kind === 'cat', c = cat ? '#37313c' : '#c8935a', w = cat ? '#4b434f' : '#f7e8cc', k = cat ? 1 : 1.45, y = 0.2 * k;
      b.ball(0.085 * k, c, 0, y + 0.03 * k, -0.09 * k, { sz: 1.25 }).ball(0.078 * k, c, 0, y + 0.035 * k, 0.03 * k, { sz: 1.5 }).ball(0.075 * k, c, 0, y + 0.05 * k, 0.12 * k, { sy: 1.1 }).ball(0.045 * k, w, 0, y + 0.035 * k, 0.165 * k).pill(0.047 * k, 0.05 * k, c, 0, y + 0.12 * k, 0.155 * k, { rx: 0.4 });
      const hy = y + 0.2 * k, hz = 0.2 * k; b.ball(0.084 * k, c, 0, hy, hz, { sx: 1.12, sy: 0.95 }).ball(0.036 * k, w, 0, hy - 0.028 * k, hz + 0.066 * k, { sx: 1.25, sy: 0.75, sz: cat ? 0.8 : 1.7 }).ball(cat ? 0.009 : 0.021, cat ? '#d08a8f' : K, 0, hy - (cat ? 0.012 : 0.012) * k, hz + (cat ? 0.094 : 0.125) * k, { sx: 1.3 });
      eyes(0.038 * k, hy + 0.016 * k, hz + 0.066 * k, cat ? 0.0205 : 0.0165, cat ? '#f0d774' : '#fffaf0', cat);
      for (const s of [-1, 1]) if (cat) { b.add(new THREE.ConeGeometry(0.034, 0.085, 18), c, s * 0.055, hy + 0.095, hz - 0.012, { rz: s * -0.22, sz: 0.6 }).add(new THREE.ConeGeometry(0.02, 0.055, 14), '#a86a76', s * 0.055, hy + 0.09, hz + 0.0, { rz: s * -0.22, sz: 0.55 }); for (let i = -1; i < 2; i++) b.pill(0.0014, 0.075, '#efe6d2', s * 0.085, hy - 0.03 + i * 0.01, hz + 0.06, { rz: Math.PI / 2 + s * i * 0.2, ry: s * 0.5 }); } else b.ball(0.05, '#8f5f36', s * 0.125, hy + 0.0, hz - 0.01, { sx: 0.4, sy: 1.7, sz: 0.9, rz: s * 0.18 });
      b.ring(0.054 * k, 0.0095, '#b9483c', 0, y + 0.115 * k, 0.155 * k, { rx: Math.PI / 2 + 0.4 }).ball(0.015, '#e7bd3e', 0, y + 0.085 * k, 0.208 * k);
      this.tail = add(((t) => { const r = cat ? 0.017 : 0.023; return t.wire([[0, 0, 0], [0, 0.08, -0.07], [0, 0.18, -0.075], [0, 0.27, -0.03]], r, c).ball(r, cat ? c : w, 0, 0.27, -0.03, { sy: 1.5 }); })(new Build()).mesh({ outline: outlines }), 0, y + 0.05 * k, -0.18 * k);
      for (const [x, z] of [[-0.045, 0.13], [0.045, 0.13], [-0.05, -0.12], [0.05, -0.12]]) leg(x * k, z * k, y + 0.02, (l) => l.tube(0.029 * k, 0.02 * k, y - 0.01, c, 0, -(y - 0.01) / 2, 0).ball(0.026 * k, cat ? c : w, 0, -y + 0.0, 0.012 * k, { sy: 0.65, sz: 1.35 }));
    }
    this.root.add(b.mesh({ outline: outlines })); this.root.scale.setScalar(kind === 'roach' ? 1.6 : 1.25);
  }
  dispose() { this.root.traverse((o) => o.geometry?.dispose()); }
  update(e, t, dt) {
    const m = e.path.length > 0, up = e.fly ?? 0; this.up = (this.up ?? up) + (((m ? up * 1.7 : up) - (this.up ?? up)) * (1 - Math.exp(-dt * 7)));
    const to = e.view ?? e.pos, R = this.root.position; if (this.angle === undefined) { this.angle = e.rot; R.x = to.x; R.z = to.z; }
    const k = 1 - Math.exp(-dt * 14); R.x += (to.x - R.x) * k; R.z += (to.z - R.z) * k; R.y = up ? this.up : m ? Math.abs(S(t * 9)) * 0.02 : 0;
    this.angle += (((e.rot - this.angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * (1 - Math.exp(-dt * 9)); this.root.rotation.y = this.angle;
    this.legs.forEach((l, i) => { l.rotation.x = up && m ? 1.2 : m ? S(t * 11 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.5 : 0)) * 0.6 : 0; });
    if (this.tail) { this.tail.rotation.z = S(t * (this.kind === 'dog' ? 14 : 2)) * 0.35; }
    if (this.span) { this.span.visible = m; this.wings.forEach((w) => { w.visible = !m; }); this.span.children.forEach((w) => { w.rotation.z = w.userData.s * S(t * 13) * 0.65; }); }
    this.root.rotation.x = !m && ['ibis', 'seagull'].includes(this.kind) ? Math.max(0, S(t * 5)) * 0.4 : 0;
  }
}
export const isAnimal = (k) => ['cat', 'dog', 'ibis', 'roach', 'seagull'].includes(k);
export { B };
