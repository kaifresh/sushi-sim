import { THREE } from './kit.js';

/* Builds one smooth, jointed body out of lofted shapes. Everything is modelled
   standing with arms straight down, in metres, then bent by the bones.       */
export const J = { // joints, in the modelling pose; s is -1 / +1 for the two sides
  hips: [0, 0.84, 0], chest: [0, 0.95, 0], head: [0, 1.265, 0],
  ua: (s) => [s * 0.152, 1.195, 0], la: (s) => [s * 0.152, 0.965, 0], ha: (s) => [s * 0.152, 0.745, 0],
  th: (s) => [s * 0.074, 0.82, 0], sh: (s) => [s * 0.074, 0.445, 0], ft: (s) => [s * 0.074, 0.075, 0],
};
const NAMES = ['hips', 'chest', 'head', 'ua0', 'la0', 'ha0', 'ua1', 'la1', 'ha1', 'th0', 'sh0', 'ft0', 'th1', 'sh1', 'ft1'];
export const B = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix2 = (a, b, k) => (k <= 0 ? [[a, 1]] : k >= 1 ? [[b, 1]] : [[a, 1 - k], [b, k]]);
// How each part follows the bones.
export const W = {
  on: (bone) => () => [[B[bone], 1]],
  torso: (p) => mix2(B.chest, B.hips, step(0.99, 0.9, p[1])),
  neck: (p) => mix2(B.chest, B.head, step(1.24, 1.3, p[1])),
  arm: (i) => (p) => (p[1] > 0.86 ? mix2(B['ua' + i], B['la' + i], step(1.01, 0.925, p[1])) : mix2(B['la' + i], B['ha' + i], step(0.765, 0.735, p[1]))),
  leg: (i) => (p) => (p[1] > 0.3 ? (p[1] > 0.7 ? mix2(B['th' + i], B.hips, step(0.78, 0.86, p[1])) : mix2(B['th' + i], B['sh' + i], step(0.49, 0.4, p[1]))) : mix2(B['sh' + i], B['ft' + i], step(0.11, 0.075, p[1]))),
  skirt: (p) => { // follows whichever thigh is under it
    const k = step(0.86, 0.68, p[1]) * 0.92, r = step(-0.07, 0.07, p[0]);
    return [[B.hips, 1 - k], [B.th0, k * (1 - r)], [B.th1, k * r]];
  },
};

const tmp = new THREE.Color();
const rgb = (c) => { tmp.set(c); return [tmp.r, tmp.g, tmp.b]; };
export const tint = (c, k) => { const x = new THREE.Color(c); return '#' + (k > 0 ? x.lerp(new THREE.Color('#fff1d8'), k) : x.lerp(new THREE.Color('#3a2438'), -k)).getHexString(); };
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export class Skin {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.si = []; this.sw = []; this.idx = []; }
  push(positions, normals, colors, index, weigh) {
    const base = this.pos.length / 3;
    for (let i = 0; i < positions.length; i += 3) {
      const p = [positions[i], positions[i + 1], positions[i + 2]], w = weigh(p).slice(0, 4);
      this.pos.push(...p); this.nor.push(normals[i], normals[i + 1], normals[i + 2]); this.col.push(colors[i], colors[i + 1], colors[i + 2]);
      for (let k = 0; k < 4; k++) { this.si.push(w[k]?.[0] ?? 0); this.sw.push(w[k]?.[1] ?? 0); }
    }
    for (const i of index) this.idx.push(base + i);
    return this;
  }
  // rows of points from top to bottom, each going round from the front.
  grid(rows, colorOf, weigh, { capTop = true, capEnd = true } = {}) {
    const n = rows[0].length, P = [], C = [], I = [];
    rows.forEach((r, j) => r.forEach((p, i) => { P.push(...p); C.push(...rgb(colorOf(i / n, j / (rows.length - 1), p))); }));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; I.push(a, c, d, a, d, b);
    }
    const cap = (j, flip) => {
      const at = P.length / 3, m = [0, 0, 0]; rows[j].forEach((p) => p.forEach((v, k) => { m[k] += v / n; }));
      P.push(...m); C.push(...rgb(colorOf(0, j ? 1 : 0, m)));
      for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; flip ? I.push(at, b, a) : I.push(at, a, b); }
    };
    if (capTop) cap(0, false); if (capEnd) cap(rows.length - 1, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return this.push(P, g.attributes.normal.array, C, I, weigh);
  }
  /* rings: [y, rx, rz, x, z] from top to bottom, smoothed between. fold(a, t)
     scales the radius, for pleats and creases.                               */
  loft(rings, color, weigh, { seg = 24, sub = 4, fold, ...o } = {}) {
    const rows = [], at = (i) => rings[Math.max(0, Math.min(rings.length - 1, i))], total = (rings.length - 1) * sub;
    for (let j = 0; j <= total; j++) {
      const i = Math.min(rings.length - 2, Math.floor(j / sub)), t = j / sub - i, k = [0, 1, 2, 3, 4].map((q) => cr(at(i - 1)[q] ?? 0, at(i)[q] ?? 0, at(i + 1)[q] ?? 0, at(i + 2)[q] ?? 0, t)), row = [];
      for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2, f = fold ? fold(a, j / total) : 1; row.push([k[3] + Math.sin(a) * Math.max(0.0005, k[1]) * f, k[0], k[4] + Math.cos(a) * Math.max(0.0005, k[2]) * f]); }
      rows.push(row);
    }
    return this.grid(rows, typeof color === 'function' ? color : () => color, weigh, o);
  }
  add(geo, color, [x, y, z], bone, { r = [0, 0, 0], s = [1, 1, 1] } = {}) {
    const g = geo.clone(), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)); g.applyMatrix4(m);
    const n = g.attributes.position.count, c = rgb(color), C = []; for (let i = 0; i < n; i++) C.push(...c);
    return this.push(g.attributes.position.array, g.attributes.normal.array, C, g.index ? g.index.array : Array.from({ length: n }, (_, i) => i), typeof bone === 'function' ? bone : W.on(bone));
  }
  ball(r, color, p, bone, o) { return this.add(new THREE.SphereGeometry(r, r < 0.02 ? 8 : 14, r < 0.02 ? 6 : 9), color, p, bone, o); }
  tube(r0, r1, h, color, p, bone, o) { return this.add(new THREE.CylinderGeometry(r0, r1, h, r0 < 0.02 ? 8 : 20), color, p, bone, o); }
  pill(r, h, color, p, bone, o) { return this.add(new THREE.CapsuleGeometry(r, h, 3, 8), color, p, bone, o); }
  ring(r, t, color, p, bone, o) { return this.add(new THREE.TorusGeometry(r, t, 6, 28), color, p, bone, o); }
  wire(points, r, color, bone, o) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 22, r, 8), color, [0, 0, 0], bone, o); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.idx);
    return g;
  }
}

export function makeBones() {
  const abs = { hips: J.hips, chest: J.chest, head: J.head }, parent = { chest: 'hips', head: 'chest' };
  [-1, 1].forEach((s, i) => {
    Object.assign(abs, { ['ua' + i]: J.ua(s), ['la' + i]: J.la(s), ['ha' + i]: J.ha(s), ['th' + i]: J.th(s), ['sh' + i]: J.sh(s), ['ft' + i]: J.ft(s) });
    Object.assign(parent, { ['ua' + i]: 'chest', ['la' + i]: 'ua' + i, ['ha' + i]: 'la' + i, ['th' + i]: 'hips', ['sh' + i]: 'th' + i, ['ft' + i]: 'sh' + i });
  });
  const bones = {}, list = NAMES.map((n) => { const b = new THREE.Bone(); b.name = n; bones[n] = b; return b; });
  for (const n of NAMES) { const p = parent[n] ? abs[parent[n]] : [0, 0, 0]; bones[n].position.set(abs[n][0] - p[0], abs[n][1] - p[1], abs[n][2] - p[2]); if (parent[n]) bones[parent[n]].add(bones[n]); }
  bones.hips.updateMatrixWorld(true);
  return { bones, list, inverses: list.map((b) => b.matrixWorld.clone().invert()) };
}
