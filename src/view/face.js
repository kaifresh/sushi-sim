import { THREE, ramp } from './kit.js';

/* The head, and the face painted on it. Faces are drawn by hand on a canvas in
   head coordinates (metres, y up), then laid over the front of the head.      */
export function headPoint(a, phi, grow = 0) { // a: round from the front, phi: down from the crown
  const s = Math.sin(phi), c = Math.cos(phi), k = Math.max(0, -c);
  let x = Math.sin(a) * s * 0.14 * (1 - 0.3 * k * k), z = Math.cos(a) * s * (Math.cos(a) > 0 ? 0.138 : 0.15 * (1 - 0.3 * k)), y = c * (c > 0 ? 0.166 : 0.158);
  if (Math.cos(a) > 0) z += 0.012 * k * s;
  const l = Math.hypot(x, y, z); return [x * (1 + grow / l), y * (1 + grow / l), z * (1 + grow / l)];
}
export const HEAD_Y = 1.43; // centre of the head in the modelling pose

const SPAN = 0.3, TOP = 0.13, SIZE = 448;
export const faceGeo = (() => {
  const P = [], U = [], I = [], n = 28, m = 24;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const p = headPoint(-1.2 + (2.4 * i) / n, 0.95 + (1.85 * j) / m, 0.0016); P.push(...p); U.push(p[0] / SPAN + 0.5, 1 - (TOP - p[1]) / SPAN);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
})();

const LINE = '#3b2426';
/* A face is a set of dials, so one expression can melt into the next.
   lid 1 = open, 1.3 = shocked   squint: lower lid up   brI / brO: inner and
   outer brow, -1 .. 1   curve: smile or frown   open / wide / round: the mouth */
export const BASE = { lid: 1, squint: 0, brI: 0, brO: 0, gx: 0, gy: 0, iris: 1, open: 0, wide: 1, round: 0, curve: 0.2, skew: 0, teeth: 0, tear: 0, sweat: 0, flush: 0, puff: 0, vein: 0, gloom: 0, chew: 0, raise: 0, eyes: '', shape: '' };
export const EXPR = {
  happy: { curve: 1, squint: 0.35, brI: 0.35, brO: 0.4, flush: 0.35, wide: 1.2 }, content: { curve: 0.65, brI: 0.15, brO: 0.15, wide: 1.05 }, calm: { curve: 0.15 },
  glum: { curve: -0.35, brI: 0.45, brO: -0.35, lid: 0.82, gy: -0.3 }, sad: { curve: -0.95, brI: 1, brO: -0.6, lid: 0.74, gy: -0.6, wide: 0.9 }, annoyed: { curve: -0.5, skew: -0.5, brI: -0.7, brO: 0.1, lid: 0.72, squint: 0.35 },
  delight: { eyes: 'happy', open: 0.72, wide: 1.4, curve: 1, teeth: 1, brI: 0.7, brO: 0.8, flush: 0.7 }, laugh: { eyes: 'happy', open: 1, wide: 1.45, curve: 1, teeth: 1, brI: 0.9, brO: 0.4, flush: 0.8, tear: 0.35 }, love: { eyes: 'star', open: 0.6, wide: 1.3, curve: 1, teeth: 1, brI: 0.9, brO: 0.7, flush: 1, lid: 1.12 },
  warm: { eyes: 'happy', curve: 1, wide: 1.2, brI: 0.6, brO: 0.3, flush: 0.8 }, bliss: { lid: 0, curve: 0.6, brI: 0.7, brO: 0.2, flush: 0.4 }, proud: { lid: 0.7, squint: 0.3, curve: 0.9, skew: 0.5, brI: 0, brO: 0.8, wide: 1.2 }, smug: { lid: 0.52, curve: 0.75, skew: 0.9, brI: -0.2, brO: 1, wide: 1.1 }, yum: { eyes: 'happy', shape: 'tongue', curve: 1, wide: 1.2, brI: 0.7, brO: 0.6, flush: 0.7 },
  shock: { lid: 1.34, iris: 0.6, brI: 1, brO: 1, open: 0.95, wide: 0.8, round: 1 }, panic: { lid: 1.32, iris: 0.62, brI: 1.1, brO: -0.1, open: 0.95, wide: 1.25, curve: -0.6, teeth: 1, sweat: 1 }, fear: { lid: 1.25, iris: 0.66, brI: 1.1, brO: -0.3, shape: 'wobble', sweat: 1, gloom: 0.7 }, embarrassed: { lid: 1.05, iris: 0.8, brI: 0.9, brO: -0.1, shape: 'wobble', sweat: 1, flush: 1.3, gx: 0.9 }, grimace: { lid: 1.1, iris: 0.8, brI: 0.8, brO: 0, shape: 'grit', wide: 1.3, sweat: 0.7 },
  angry: { brI: -1.2, brO: 0.4, lid: 0.86, squint: 0.4, curve: -1, wide: 1.05, vein: 0.8, flush: 0.5 }, furious: { brI: -1.4, brO: 0.6, lid: 1, iris: 0.8, squint: 0.35, open: 1, wide: 1.35, curve: -0.8, teeth: 1, vein: 1, flush: 0.9 }, fume: { brI: -1.3, brO: 0.5, lid: 0.85, squint: 0.45, shape: 'grit', wide: 1.15, vein: 1, flush: 1 }, sulk: { brI: -0.9, brO: -0.1, lid: 0.62, curve: -1, gx: 0.9, gy: -0.2, puff: 0.9 },
  cry: { eyes: 'squeeze', open: 0.85, wide: 1.2, curve: -1, brI: 1.2, brO: -0.7, tear: 1, flush: 0.8 }, teary: { lid: 0.95, iris: 1.12, shape: 'wobble', brI: 1.1, brO: -0.4, tear: 0.7, flush: 0.6 }, moved: { eyes: 'star', shape: 'wobble', brI: 1.1, brO: -0.2, tear: 0.6, flush: 0.9, lid: 1.1 }, heartbreak: { lid: 0.7, brI: 1.2, brO: -0.8, curve: -1, tear: 0.8, gy: -0.8, gloom: 1 },
  wince: { eyes: 'squeeze', shape: 'grit', wide: 1.25, brI: -0.8, brO: 0 }, spicy: { eyes: 'squeeze', open: 1, wide: 1.25, curve: -0.4, brI: 0.9, brO: -0.4, flush: 1.6, sweat: 1, tear: 0.5 }, sick: { lid: 0.55, shape: 'wobble', brI: 0.9, brO: -0.6, gloom: 1, sweat: 0.6 }, doubt: { brI: -0.5, brO: 0.2, lid: 0.72, curve: -0.3, skew: 0.9, raise: 1 }, bored: { lid: 0.5, curve: -0.25, brI: 0, brO: -0.1, gx: 0.8 }, tired: { lid: 0.42, open: 0.5, wide: 0.7, round: 0.8, brI: 0.7, brO: -0.4, gloom: 0.4 }, sigh: { lid: 0.1, open: 0.32, wide: 0.6, round: 1, brI: 0.8, brO: -0.5 }, puzzled: { brI: 0.6, brO: -0.1, lid: 1.08, curve: -0.25, skew: -0.6, raise: 1 }, idea: { lid: 1.2, brI: 1, brO: 1, open: 0.5, wide: 1.2, curve: 1, teeth: 1 }, sing: { lid: 0.15, open: 0.6, wide: 0.9, round: 0.5, curve: 0.6, brI: 0.8, brO: 0.3, flush: 0.3 }, fierce: { brI: -0.9, brO: 0.7, curve: 0.8, skew: 0.4, lid: 0.9, wide: 1.15 }, dreamy: { lid: 0.6, gy: 1, gx: 0.6, curve: 0.55, brI: 0.7, brO: 0.4, flush: 0.4 },
};
const say = (n, l) => l.split(' ').map((i) => [i, n]);
export const FOR_ICON = Object.fromEntries([
  ...say('shock', '😱 😨 ❗ 🍿'), ...say('delight', '👏 🎂 🤑 💵 ⭐ 🐶'), ...say('laugh', '😂'), ...say('love', '🤩 😍 💍 ✨'), ...say('warm', '🥰 💛 🤝 🫶 😊 🍉 🍋 🖍️'), ...say('yum', '😋 🧋 🥟 🍚'), ...say('content', '😌 🎵 🐟 💐'), ...say('sing', '🎶'), ...say('proud', '😎 💪 🎯 🤳'), ...say('smug', '💅'), ...say('fierce', '🔥 ⚡ 🔪'),
  ...say('cry', '😭'), ...say('teary', '😢 🫂'), ...say('moved', '🥹'), ...say('heartbreak', '💔'), ...say('spicy', '🥵'), ...say('sick', '🤢'), ...say('wince', '🙉 💥 🩹 🤕 💫'), ...say('fear', '😰 💸'), ...say('embarrassed', '😳 🫠 🫣 ❌ 🤦'), ...say('grimace', '😬 🧂'), ...say('panic', '🚨 🔦 💨'), ...say('fume', '😡 💢 😤'), ...say('angry', '😠'), ...say('annoyed', '😒 😑 ⌚ 🙄'), ...say('doubt', '🤨 🧐 👁️ 📋 🔍'), ...say('puzzled', '😕 ❓ 🤷 🧮 🧾'), ...say('bored', '😐 😶 📱 ⏳ 📺'), ...say('tired', '🥱'), ...say('sigh', '😮‍💨'), ...say('idea', '📜 🙋 📷 ☕'), ...say('dreamy', '💭'), ...say('glum', '👋'), ...say('puzzled', '👀'),
]);
// Mouth shapes for speech: [open, wide, round].
const SHAPES = { a: [1, 1, 0], e: [0.55, 1.22, 0], i: [0.45, 1.28, 0], y: [0.4, 1.2, 0], o: [0.85, 0.62, 1], u: [0.45, 0.5, 1], w: [0.3, 0.45, 1], r: [0.35, 0.75, 0.5], h: [0.6, 1, 0], l: [0.45, 1, 0], f: [0.14, 1, 0], v: [0.14, 1, 0], m: [0, 0.95, 0], b: [0, 0.95, 0], p: [0, 0.9, 0], ' ': [0.06, 1, 0], '.': [0, 1, 0], ',': [0, 1, 0] };
export const viseme = (c) => SHAPES[c?.toLowerCase()] ?? [0.28, 1.05, 0];

// A day's beard growth: thousands of tiny flicks over the jaw, chin and lip.
function stubble(g, L) {
  let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, c = new THREE.Color(L.hair).multiplyScalar(0.3).lerp(new THREE.Color('#3c3f4a'), 0.45).getStyle();
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const beard = (x, y) => { const s = Math.abs(x), jaw = smooth(-0.078, -0.108, y - s * s * 7.5), lip = smooth(0.042, 0.026, s) * smooth(-0.053, -0.06, y) * smooth(-0.082, -0.074, y) * (s < 0.0025 ? 0.5 : 1), mouth = smooth(1.15, 0.85, Math.hypot(x / 0.027, (y + 0.085) / 0.0095)); return Math.max(jaw, lip) * (1 - mouth) * smooth(0.128, 0.078, s); };
  g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round';
  for (let i = 0; i < 1900; i++) { const x = (rnd() - 0.5) * 0.27, y = -0.045 - rnd() * 0.125, d = beard(x, y); if (rnd() > d) continue; g.globalAlpha = 0.0125; g.beginPath(); g.arc(x, y, 0.012, 0, 7); g.fill(); g.globalAlpha = 0.16 + rnd() * 0.26; g.lineWidth = 0.0008; g.beginPath(); g.moveTo(x, y); g.lineTo(x + x * 0.012 + (rnd() - 0.5) * 0.0012, y - 0.0011 - rnd() * 0.0007); g.stroke(); }
  g.globalAlpha = 1;
}

export class Face {
  constructor(L) {
    this.L = L; this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = SIZE; this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mat = new THREE.MeshToonMaterial({ map: this.tex, transparent: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false });
    this.mesh = new THREE.Mesh(faceGeo, this.mat); this.mesh.receiveShadow = true; this.key = null;
    if (L.stubble) { this.beard = document.createElement('canvas'); this.beard.width = this.beard.height = SIZE; const g = this.beard.getContext('2d'), k = SIZE / SPAN; g.setTransform(k, 0, 0, -k, SIZE / 2, TOP * k); stubble(g, L); }
  }
  dispose() { this.tex.dispose(); this.mat.dispose(); }
  draw(e) {
    let key = ''; for (const n in e) key += typeof e[n] === 'number' ? Math.round(e[n] * 24) + ',' : e[n] + ',';
    if (key === this.key) return; this.key = key;
    const g = this.g, L = this.L, k = SIZE / SPAN; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SIZE, SIZE); if (this.beard) g.drawImage(this.beard, 0, 0);
    g.setTransform(k, 0, 0, -k, SIZE / 2, TOP * k); g.lineCap = g.lineJoin = 'round';
    const stroke = (w, c, f) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); f(); g.stroke(); }, fill = (c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
    const smile = Math.max(0, e.curve), lift = smile * 0.004 + (e.eyes === 'happy' ? 0.003 : 0);
    // cheeks: a soft wash with a couple of pencil hatches
    for (const s of [-1, 1]) {
      const x = s * 0.079, y = -0.046 + lift, q = 0.03 + e.flush * 0.006, r = g.createRadialGradient(x, y, 0, x, y, q), a = Math.min(0.95, (L.blush ? 0.55 : 0.24) + e.flush * 0.32);
      r.addColorStop(0, `rgba(232,104,84,${a})`); r.addColorStop(0.55, `rgba(232,104,84,${a * 0.5})`); r.addColorStop(1, 'rgba(232,104,84,0)'); fill(r, () => g.arc(x, y, q, 0, 7));
      if (L.blush || e.flush > 0.6) for (let i = -1; i <= 1; i++) stroke(0.0011, 'rgba(178,66,56,.5)', () => { g.moveTo(x + i * 0.007 - 0.002, y - 0.005); g.lineTo(x + i * 0.007 + 0.002, y + 0.004); });
      if (L.freckles) for (const [dx, dy] of [[-0.012, 0.012], [-0.002, 0.016], [0.009, 0.011], [-0.007, 0.004], [0.005, 0.003]]) fill('rgba(150,84,52,.55)', () => g.arc(x * 0.92 + dx, y + dy + 0.006, 0.0017, 0, 7));
      if (e.puff > 0.3) stroke(0.0018, `rgba(150,72,60,${0.6 * Math.min(1, e.puff)})`, () => { g.moveTo(s * 0.05, -0.062); g.quadraticCurveTo(s * 0.078, -0.078, s * 0.092, -0.052); });
    }
    if (e.gloom > 0.1) for (let i = 0; i < 6; i++) stroke(0.0015, `rgba(84,88,130,${0.5 * Math.min(1, e.gloom)})`, () => { const x = -0.035 + i * 0.014; g.moveTo(x, 0.09); g.lineTo(x, 0.066 - (i % 2) * 0.006); });
    const crease = (L.age ? 0.55 : 0) + smile * 0.35 + (e.open > 0.5 && !e.round ? 0.2 : 0);
    if (crease > 0.2) for (const s of [-1, 1]) stroke(0.0014, `rgba(120,66,54,${Math.min(0.75, crease)})`, () => { g.moveTo(s * 0.03, -0.047); g.quadraticCurveTo(s * (0.045 + smile * 0.006), -0.06, s * (0.042 + smile * 0.004), -0.083); });
    if (L.age) for (const s of [-1, 1]) {
      stroke(0.0012, 'rgba(120,66,54,.45)', () => { g.moveTo(s * 0.034, -0.034); g.quadraticCurveTo(s * 0.052, -0.041, s * 0.068, -0.033); });
      if (L.age > 1) stroke(0.0012, 'rgba(120,66,54,.45)', () => { g.moveTo(s * 0.086, 0.004); g.lineTo(s * 0.097, 0.01); g.moveTo(s * 0.087, -0.004); g.lineTo(s * 0.099, -0.004); });
    }
    // nose: just a shadow and a flick, wrinkled when cross
    fill('rgba(170,84,62,.32)', () => g.ellipse(0.002, -0.0425, 0.0085, 0.004, 0, 0, 7));
    stroke(0.0018, 'rgba(120,58,48,.8)', () => { g.moveTo(-0.004, -0.0415); g.quadraticCurveTo(0.001, -0.0455, 0.006, -0.0405); });
    if (e.eyes === 'squeeze' || e.brI < -1) for (const s of [-1, 1]) stroke(0.0013, 'rgba(120,58,48,.6)', () => { g.moveTo(s * 0.007, -0.014); g.lineTo(s * 0.014, -0.02); });
    for (const s of [-1, 1]) this.eye(g, s, e, stroke, fill);
    // brows: thick at the nose, tapering out
    for (const s of [-1, 1]) {
      const up = e.raise * (s > 0 ? 1 : -0.35), i = 0.047 + e.brI * 0.0155 + up * 0.008, o = 0.046 + e.brO * 0.013 + up * 0.012, x0 = 0.027 - Math.max(0, -e.brI) * 0.007, mid = (i + o) / 2 + 0.009 + (e.brI > 0.6 ? 0.002 : 0) - (e.brI < -0.5 ? 0.005 : 0), w = L.male ? 0.0062 : 0.0043;
      fill(L.brow, () => { g.moveTo(s * x0, i - 0.004 + w * 0.5); g.quadraticCurveTo(s * 0.052, mid + w * 0.5, s * 0.084, o - 0.005); g.quadraticCurveTo(s * 0.052, mid - w * 0.6, s * x0, i - 0.004 - w * 0.5); g.closePath(); }); stroke(0.0012, L.brow, () => { g.moveTo(s * x0, i - 0.004 + w * 0.4); g.lineTo(s * x0, i - 0.004 - w * 0.4); });
    }
    if (e.brI < -0.5) stroke(0.0018, `rgba(120,58,48,${Math.min(0.85, -e.brI * 0.7)})`, () => { g.moveTo(-0.007, 0.028); g.lineTo(-0.0045, 0.042); g.moveTo(0.007, 0.028); g.lineTo(0.0045, 0.042); });
    if (e.brI > 0.75) for (const y of [0.074, 0.081]) stroke(0.0013, 'rgba(140,76,62,.5)', () => { g.moveTo(-0.024, y); g.quadraticCurveTo(0, y - 0.004, 0.024, y); });
    this.mouth(g, e, stroke, fill);
    if (e.tear > 0.15) for (const s of [-1, 1]) { const h = 0.008 + e.tear * 0.012; fill('rgba(170,216,238,.95)', () => { g.moveTo(s * 0.067, -0.03); g.bezierCurveTo(s * 0.067 + 0.004, -0.036, s * 0.067 + 0.0085, -0.04 - h, s * 0.067, -0.042 - h); g.bezierCurveTo(s * 0.067 - 0.0085, -0.04 - h, s * 0.067 - 0.004, -0.036, s * 0.067, -0.03); }); fill('#fff', () => g.arc(s * 0.0645, -0.037 - h * 0.7, 0.002, 0, 7)); }
    if (e.sweat > 0.3) { fill(`rgba(178,222,240,${e.sweat * 0.95})`, () => { g.moveTo(0.1, 0.045); g.bezierCurveTo(0.104, 0.033, 0.11, 0.024, 0.101, 0.02); g.bezierCurveTo(0.092, 0.022, 0.097, 0.033, 0.1, 0.045); }); stroke(0.0011, `rgba(90,140,170,${e.sweat * 0.7})`, () => g.arc(0.1008, 0.0265, 0.0058, 3.6, 6.2)); }
    if (e.vein > 0.4) { const x = -0.083, y = 0.07, c = `rgba(190,52,44,${e.vein})`; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) stroke(0.0024, c, () => { g.moveTo(x + a * 0.0095, y + b * 0.0026); g.quadraticCurveTo(x + a * 0.0032, y + b * 0.0032, x + a * 0.0026, y + b * 0.0095); }); }
    this.tex.needsUpdate = true;
  }
  eye(g, s, e, stroke, fill) {
    const L = this.L, x = s * 0.0535, y = -0.004, big = 1 + Math.max(0, e.lid - 1) * 0.75, w = (L.male ? 0.0185 : 0.0215) * (1 + (big - 1) * 0.5), h = (L.male ? 0.0215 : 0.0268) * big, o = Math.min(1, e.lid);
    if (e.eyes === 'happy') { stroke(0.0052, LINE, () => { g.moveTo(x - w, y - 0.008); g.quadraticCurveTo(x, y + 0.024, x + w, y - 0.008); }); if (!L.male) stroke(0.0024, LINE, () => { g.moveTo(x + s * w, y - 0.007); g.lineTo(x + s * (w + 0.007), y - 0.002); }); return; }
    if (e.eyes === 'squeeze') { stroke(0.0048, LINE, () => { g.moveTo(x + s * w, y + 0.014); g.lineTo(x - s * w * 0.7, y); g.lineTo(x + s * w, y - 0.013); }); return; }
    if (o < 0.17) { stroke(0.0044, LINE, () => { g.moveTo(x - w, y - 0.004); g.quadraticCurveTo(x, y - 0.0135, x + w, y - 0.004); }); if (!L.male) stroke(0.002, LINE, () => { g.moveTo(x + s * w, y - 0.004); g.lineTo(x + s * (w + 0.006), y - 0.009); }); return; }
    const top = y + h * (o * 1.55 - 0.55), bot = y - h * (0.98 - e.squint * 0.75);
    // the upper lid tips with the brow: down at the nose in anger, down at the temple in sorrow
    const tip = Math.max(-1, Math.min(1, (e.brO - e.brI) * 0.42)) * h * 0.4, tl = top + 0.002 + (s > 0 ? -1 : 1) * tip, tr = top + 0.002 + (s > 0 ? 1 : -1) * tip;
    const almond = () => { g.moveTo(x - w, y - h * 0.18); g.bezierCurveTo(x - w * 0.85, tl, x + w * 0.85, tr, x + w, y - h * 0.18); g.bezierCurveTo(x + w * 0.9, bot, x - w * 0.9, bot, x - w, y - h * 0.18); g.closePath(); };
    fill('#fffaf2', almond);
    g.save(); g.beginPath(); almond(); g.clip();
    const ix = x + e.gx * 0.0062, iy = y - 0.0005 + e.gy * 0.005, iw = (L.male ? 0.0185 : 0.0215) * 0.7 * e.iris, ih = (L.male ? 0.0215 : 0.0268) * 0.86 * e.iris;
    const c = g.createLinearGradient(0, iy + ih, 0, iy - ih); c.addColorStop(0, '#1b1216'); c.addColorStop(0.5, L.iris); c.addColorStop(1, L.irisLight);
    fill(c, () => g.ellipse(ix, iy, iw, ih, 0, 0, 7)); stroke(0.0016, '#1b1216', () => g.ellipse(ix, iy, iw, ih, 0, 0, 7)); fill('#120c10', () => g.ellipse(ix, iy + 0.001, iw * 0.52, ih * 0.52, 0, 0, 7));
    fill('rgba(80,52,70,.28)', () => g.ellipse(x, top + 0.002, w * 1.1, h * 0.38, 0, 0, 7)); // lid shadow
    fill('#ffffff', () => g.ellipse(ix - 0.0042, iy + ih * 0.42, 0.0042, 0.0052, 0, 0, 7)); fill('rgba(255,255,255,.75)', () => g.arc(ix + 0.005, iy - ih * 0.45, 0.0021 + e.tear * 0.0015, 0, 7));
    g.restore();
    if (e.eyes === 'star') { fill('#ffe9a0', () => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.0035 : 0.0085; g[i ? 'lineTo' : 'moveTo'](ix + Math.cos(a) * r, iy + Math.sin(a) * r); } g.closePath(); }); }
    // heavy upper lid, tapering; a light lower line; the fold above
    fill(LINE, () => { const l = L.male ? 0.0042 : 0.0056; g.moveTo(x - w - 0.001, y - h * 0.24); g.bezierCurveTo(x - w * 0.85, tl + l, x + w * 0.85, tr + l, x + w + 0.001, y - h * 0.24); g.bezierCurveTo(x + w * 0.85, tr - 0.0015, x - w * 0.85, tl - 0.0015, x - w - 0.001, y - h * 0.24); });
    if (!L.male) stroke(0.0026, LINE, () => { g.moveTo(x + s * w * 0.9, y + h * 0.05); g.lineTo(x + s * (w + 0.0065), y + h * 0.22); g.moveTo(x + s * w * 0.6, y + h * 0.5 * o); g.lineTo(x + s * (w + 0.003), y + h * 0.72 * o); });
    stroke(0.0013 + e.squint * 0.001, 'rgba(110,56,50,.75)', () => { g.moveTo(x - w * 0.7, bot + h * 0.2); g.quadraticCurveTo(x, bot + h * (0.02 + e.squint * 0.25), x + w * 0.75, bot + h * 0.24); });
    stroke(0.0013, 'rgba(140,76,62,.7)', () => { g.moveTo(x - w * 0.75, (tl + top) / 2 + 0.004); g.quadraticCurveTo(x, top + 0.0105, x + w * 0.85, (tr + top) / 2 + 0.003); });
  }
  mouth(g, e, stroke, fill) {
    const y = -0.083, c = '#8c3a36', inside = '#6f2329', W = 0.0215 * e.wide * (1 - 0.35 * e.round), up = e.curve * 0.0085, L = y + up - e.skew * 0.0045, R = y + up + e.skew * 0.0065, m = e.shape;
    const lip = () => { stroke(0.0035, c, () => { g.moveTo(-W, L); g.quadraticCurveTo(0, y - e.curve * 0.0115, W, R); }); if (Math.abs(e.curve) > 0.45) for (const [x, q] of [[-W, L], [W, R]]) stroke(0.0021, c, () => { const s = Math.sign(x); g.moveTo(x + s * 0.0005, q + 0.0035); g.lineTo(x + s * 0.0022, q - 0.002); }); if (e.curve < -0.3) stroke(0.0015, 'rgba(140,58,54,.55)', () => { g.moveTo(-0.007, y - 0.019); g.quadraticCurveTo(0, y - 0.0165, 0.007, y - 0.019); }); };
    if (m === 'wobble') { stroke(0.0035, c, () => { g.moveTo(-0.023, y - 0.004); g.quadraticCurveTo(-0.0155, y + 0.009, -0.0075, y); g.quadraticCurveTo(0, y - 0.009, 0.0075, y); g.quadraticCurveTo(0.0155, y + 0.009, 0.023, y - 0.004); }); return; }
    if (m === 'grit') { const f = () => { g.moveTo(-W, y + 0.006); g.quadraticCurveTo(0, y + 0.0115, W, y + 0.006); g.quadraticCurveTo(W + 0.004, y - 0.003, W, y - 0.01); g.quadraticCurveTo(0, y - 0.0145, -W, y - 0.01); g.quadraticCurveTo(-W - 0.004, y - 0.003, -W, y + 0.006); }; fill('#fffaf2', f); stroke(0.0013, 'rgba(120,70,64,.7)', () => { g.moveTo(-W, y - 0.002); g.lineTo(W, y - 0.002); for (let i = -2; i <= 2; i++) { g.moveTo(i * W * 0.36, y + 0.008); g.lineTo(i * W * 0.36, y - 0.012); } }); stroke(0.003, c, f); return; }
    if (m === 'chew') { const q = e.chew * 0.003; stroke(0.0034, c, () => { g.moveTo(-0.013 + q, y + q * 0.5); g.quadraticCurveTo(q, y + 0.004 + q, 0.013 + q, y - q * 0.5); }); for (const s of [-1, 1]) if (s * e.chew > -0.3) stroke(0.0018, 'rgba(140,58,54,.65)', () => { g.moveTo(s * 0.038, y + 0.014); g.quadraticCurveTo(s * 0.051, y, s * 0.036, y - 0.014); }); return; }
    if (m === 'tongue') { lip(); fill('#e88b80', () => { g.moveTo(0.004, y - e.curve * 0.004); g.lineTo(0.019, y - e.curve * 0.001 + 0.002); g.bezierCurveTo(0.022, y - 0.015, 0.005, y - 0.019, 0.004, y - e.curve * 0.004); }); stroke(0.0018, c, () => { g.moveTo(0.004, y - 0.005); g.bezierCurveTo(0.005, y - 0.019, 0.022, y - 0.015, 0.019, y); }); return; }
    if (e.open < 0.07) return lip();
    const o = e.open, hi = y + 0.002 + o * 0.0055 + Math.max(0, -e.curve) * o * 0.006, lo = y - 0.004 - o * 0.034, q = 0.55 + e.round * 0.35;
    const f = () => { g.moveTo(-W, L * (1 - e.round * 0.6) + (y - o * 0.011) * e.round * 0.6); g.bezierCurveTo(-W * q, hi + 0.0015, W * q, hi + 0.0015, W, R * (1 - e.round * 0.6) + (y - o * 0.011) * e.round * 0.6); g.bezierCurveTo(W * (0.95 + e.round * 0.12), lo - 0.002, -W * (0.95 + e.round * 0.12), lo - 0.002, -W, L * (1 - e.round * 0.6) + (y - o * 0.011) * e.round * 0.6); g.closePath(); };
    fill(inside, f); g.save(); g.beginPath(); f(); g.clip();
    if (o > 0.25) fill('#e07f76', () => g.ellipse(0, lo + 0.004 + (1 - o) * 0.004, W * 0.66, 0.0045 + o * 0.0065, 0, 0, 7));
    if (e.teeth > 0.4 && e.round < 0.6 && o > 0.14) fill('#fffaf2', () => { g.moveTo(-W, hi + 0.012); g.lineTo(W, hi + 0.012); g.lineTo(W, hi - 0.003 - o * 0.004 + up * 0.4); g.quadraticCurveTo(0, hi - 0.007 - o * 0.004, -W, hi - 0.003 - o * 0.004 + up * 0.4); });
    g.restore(); stroke(0.0028, c, f);
  }
}
