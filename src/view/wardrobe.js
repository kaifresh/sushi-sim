import { THREE } from './kit.js';
import { HEAD_Y, headPoint } from './face.js';
import { J, Skin, W, tint } from './skin.js';

/* Who wears what. The look is a 1980s seaside town as painted for an animated
   film: plain dresses, rolled sleeves, sturdy shoes, one bright accent each.  */
const SKIN = ['#f7d3b4', '#efc09a', '#d69c70', '#a9714b', '#f5cbab', '#83553b'];
const HAIR = ['#33272d', '#54382b', '#8a5530', '#c98f4c', '#d8d0c6', '#a4492f', '#3d3a4d'];
const TOPS = ['#c8584a', '#54779c', '#dba63f', '#6f9a7c', '#8e6f9c', '#efe6d2', '#43506d', '#d08a8f', '#7fa3a8', '#a8623f'];
const LEGS = ['#4d5872', '#6b5344', '#3d3a44', '#8d7b5f', '#5f6f66'];
const IRIS = [['#3a2320', '#7a4a34'], ['#2c2b3a', '#56658a'], ['#2f3a2c', '#6b8a58'], ['#2a1c1c', '#6a4636']];

const CAST = {
  mum: { f: 1, skin: SKIN[0], hair: '#40302f', style: 'bun', wear: 'dress', top: '#5b7396', bottom: '#5b7396', sleeve: 'rolled', collar: '#f7efdf', apron: '#fbf1dc', bib: 1, scale: 0.98, w: 1.06, extra: 'kerchief', accent: '#c14b3c', blush: 1, age: 1, shoes: '#7a4a38' },
  dan: { skin: SKIN[1], hair: '#2f262c', style: 'neat', wear: 'shirt', top: '#f6efe0', bottom: '#4a4a5a', sleeve: 'rolled', collar: '#fffaf0', apron: '#39506b', bib: 1, scale: 1.12, extra: 'glasses', accent: '#c14b3c', bow: 1, shoes: '#4a3530' },
  toby: { skin: SKIN[0], hair: '#3a2a2a', style: 'messy', wear: 'tee', top: '#f4ead4', stripe: '#b9483c', bottom: '#5a7190', sleeve: 'short', apron: '#8a5a3c', tongue: 1, scale: 1.04, extra: 'bandana', accent: '#d9a03a', blush: 1, freckles: 1, shoes: '#c4584a', iris: 3 },
  // The chef, in whatever he had on: an open flannel shirt over an old tee, jeans, cap on backwards, no shave since yesterday.
  gary: { skin: SKIN[1], hair: '#5e3b28', style: 'shaggy', wear: 'flannel', top: '#9a4a3c', check: '#3d4654', tee: '#6d7076', bottom: '#566a86', sleeve: 'rolled', collar: '#8a4236', scale: 1.13, w: 1.26, extra: 'capback', accent: '#46505c', stubble: 1, bags: 1, age: 1, shoes: '#d8cfbe' },
  landlord: { skin: SKIN[4], hair: '#b9aea3', style: 'bald', wear: 'jacket', top: '#6d5476', bottom: '#4c4654', sleeve: 'long', collar: '#fbf4e4', scale: 1.08, w: 1.42, tache: 1, age: 2, extra: 'tie', accent: '#d9a03a', shoes: '#33292e' },
  inspector: { f: 1, skin: SKIN[2], hair: '#33272d', style: 'bob', wear: 'jacket', top: '#f1ebdd', bottom: '#4d5872', skirt: 1, sleeve: 'long', collar: '#ffffff', scale: 1.06, extra: 'glasses', accent: '#54779c', shoes: '#3d3035' },
  baker: { skin: SKIN[3], hair: '#33272d', style: 'neat', wear: 'shirt', top: '#f3ead6', bottom: '#8d7b5f', sleeve: 'rolled', apron: '#e2c088', bib: 1, scale: 1.13, w: 1.3, extra: 'beret', accent: '#fbf4e4', shoes: '#6b4a38' },
  courier: { skin: SKIN[2], hair: '#54382b', style: 'neat', wear: 'jacket', top: '#cf7d3c', bottom: '#4d5872', sleeve: 'long', scale: 1.08, extra: 'cap', accent: '#a85c26', shoes: '#4a3530' },
  kid: { skin: SKIN[4], hair: '#c98f4c', style: 'messy', wear: 'tee', top: '#f4ead4', stripe: '#4f8f8a', bottom: '#a8623f', shorts: 1, sleeve: 'short', scale: 0.7, head: 1.22, blush: 1, freckles: 1, shoes: '#c4584a' },
  critic: { f: 1, skin: SKIN[4], hair: '#d8d0c6', style: 'bob', wear: 'jacket', top: '#3d3a44', bottom: '#3d3a44', skirt: 1, sleeve: 'long', collar: '#f7efdf', scale: 1.04, extra: 'glasses', accent: '#8e2f3c', scarf: 1, age: 1, shoes: '#33292e' },
  broompost: { f: 1, skin: SKIN[2], hair: '#a4492f', style: 'braids', wear: 'dress', top: '#3f6f63', bottom: '#3f6f63', sleeve: 'long', collar: '#fbf4e4', scale: 0.92, head: 1.05, extra: 'strawhat', accent: '#dba63f', satchel: '#a8703f', blush: 1, freckles: 1, shoes: '#6b4a38', iris: 2 },
  busker: { skin: SKIN[1], hair: '#54382b', style: 'long', wear: 'waistcoat', top: '#f3ead6', vest: '#6b5344', bottom: '#4d5872', sleeve: 'long', scale: 1.08, extra: 'beret', accent: '#43506d', scarf: 1, shoes: '#4a3530' },
  fisher: { skin: SKIN[2], hair: '#d8d0c6', style: 'neat', wear: 'sweater', top: '#38527a', bottom: '#d9a53e', sleeve: 'long', scale: 1.1, w: 1.18, extra: 'beanie', accent: '#b9483c', tache: 1, age: 2, shoes: '#4b5a50', boots: 1 },
  florist: { f: 1, skin: SKIN[3], hair: '#33272d', style: 'ponytail', wear: 'dress', top: '#d6a24a', bottom: '#d6a24a', sleeve: 'short', collar: '#fbf4e4', apron: '#5f8a68', bib: 1, scale: 1.0, extra: 'ribbon', accent: '#c8584a', blush: 1, shoes: '#7a4a38' },
};
export function lookFor(l) {
  if (CAST[l.type]) return finish({ ...CAST[l.type], ...(l.noApron ? { extra: null, scarf: 0 } : {}) }, 1);
  const n = l.seed ?? 1, p = (list, k, o = 3) => list[(n * k + o) % list.length], f = (n * 7) % 5 < 3 ? 1 : 0;
  const o = {
    f, skin: p(SKIN, 7), hair: p(HAIR, 5), style: (f ? ['bob', 'long', 'ponytail', 'bun', 'braids', 'bob'] : ['neat', 'messy', 'slick', 'neat', 'messy', 'neat'])[(n * 11) % 6],
    wear: (f ? ['dress', 'cardigan', 'dress', 'sweater', 'shirt'] : ['shirt', 'sweater', 'waistcoat', 'jacket', 'tee'])[(n * 3) % 5], top: p(TOPS, 3), bottom: p(LEGS, 7), sleeve: ['long', 'rolled', 'short'][n % 3],
    collar: '#f7efdf', scale: (f ? 0.98 : 1.07) + ((n * 13) % 10) / 100, w: 0.97 + ((n * 17) % 6) / 28, blush: f || n % 3 === 0, accent: p(TOPS, 1, 0), freckles: n % 7 === 0, age: n % 6 === 5 ? 1 : 0,
    extra: [null, 'ribbon', null, 'beret', 'glasses', null, 'strawhat'][(n * 5) % 7], shoes: ['#6b4a38', '#4a3530', '#8c4a3c', '#3d3a44'][n % 4], iris: n % 4, scarf: n % 5 === 1,
  };
  if (!f && ['ribbon', 'strawhat'].includes(o.extra)) o.extra = null;
  if (o.wear === 'dress') o.bottom = o.top; else if (f && n % 2) o.skirt = 1;
  if (l.type === 'tradie') Object.assign(o, { f: 0, skirt: 0, style: 'neat', wear: 'tee', stripe: null, top: '#e08f34', bottom: '#4d5872', extra: 'hardhat', scale: 1.12, w: 1.14, scarf: 0, sleeve: 'short', stubble: 1, overall: '#4d5872' });
  if (l.type === 'nonna') Object.assign(o, { f: 1, hair: '#dcd5cc', style: 'bun', wear: 'dress', bottom: o.top, scale: 0.9, w: 1.18, extra: 'glasses', blush: 1, age: 2, scarf: 1, sleeve: 'long' });
  if (l.type === 'suit') Object.assign(o, { wear: 'jacket', top: '#4d5872', bottom: '#434d66', style: f ? 'bob' : 'slick', extra: 'tie', scarf: 0, sleeve: 'long' });
  if (l.type === 'student') Object.assign(o, { wear: 'jacket', top: '#3f4f73', satchel: '#8a5a3c', scale: 0.95, head: 1.05, extra: f ? 'ribbon' : 'cap', bow: 1 });
  if (l.type === 'gym') Object.assign(o, { wear: 'tee', stripe: null, top: '#c8584a', w: 1.12, extra: 'headband', scale: 1.13, scarf: 0, sleeve: 'short', skirt: 0, bottom: '#4a4a5a' });
  if (l.type === 'rider') Object.assign(o, { wear: 'jacket', top: '#3f7f63', bottom: '#3d3a44', skirt: 0, extra: 'helmet', satchel: '#2f5f4b', scarf: 0, sleeve: 'long' });
  if (l.type === 'foodie') Object.assign(o, { extra: 'beret', scarf: 1 });
  return finish(o, n);
}
function finish(L) {
  const [iris, irisLight] = IRIS[L.iris ?? 0];
  return { w: 1, head: 1, stripe: null, ...L, male: !L.f, iris, irisLight, brow: L.style === 'bald' ? '#8d8279' : tint(L.hair, L.hair === '#d8d0c6' || L.hair === '#dcd5cc' ? -0.25 : -0.2) };
}

// ---- hair ---------------------------------------------------------------------
const wrap = (x) => ((x % 1) + 1) % 1, onHead = W.on('head');
/* A cap of hair from the crown: front, side and back lengths, cut into locks.
   Past the widest part of the head it hangs instead of following the skull.  */
function hairCap(b, L, { front = 1.12, side = 1.9, back = 2.15, locks = 17, cut = 0.24, thick = 0.024, part = 0.2, flare = 0 }) {
  const rows = [], n = 112, m = 15, hi = tint(L.hair, new THREE.Color(L.hair).getHSL({}).l < 0.25 ? 0.17 : 0.3), lo = tint(L.hair, -0.22);
  const ends = [], lk = [];
  for (let i = 0; i < n; i++) {
    const a = i / n, f = Math.abs(wrap(a + 0.5) - 0.5) * 2; // 0 at the front, 1 at the back
    const q = f < 0.42 ? THREE.MathUtils.smoothstep(f, 0.17, 0.42) : 1, r = THREE.MathUtils.smoothstep(f, 0.5, 0.95);
    const u = wrap(a * locks + 0.13 + 0.22 * Math.sin(a * 31)), tip = 1 - Math.abs(2 * u - 1) ** 1.7; lk.push(tip);
    const sweep = f < 0.35 ? part * Math.sin(a * Math.PI * 2) : 0;
    ends.push((front + sweep) * (1 - q) + (side * (1 - r) + back * r) * q - cut * (1 - tip) * (0.55 + 0.45 * Math.sin(i * 0.9 + 1)));
  }
  const EQ = 1.72;
  for (let j = 0; j <= m + 1; j++) rows.push(Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, t = Math.min(1, j / m), phi = 0.04 + (ends[i] - 0.04) * t, g = thick * (1 - 0.35 * t) + 0.0075 * (lk[i] - 0.4) * Math.min(1, t * 2) - (j > m ? thick * 0.95 : 0);
    const p = headPoint(a, Math.min(phi, EQ), g); if (phi > EQ) { const d = phi - EQ; p[1] -= d * 0.16; p[0] *= 1 + flare * d; p[2] *= 1 + flare * d * 0.6; }
    return [p[0], p[1] + HEAD_Y, p[2] - 0.004];
  }));
  b.grid(rows, (u, v) => { const i = Math.round(u * n) % n, k = Math.abs(v - 0.44 - 0.05 * lk[i]); return k < 0.045 && lk[i] > 0.3 ? hi : v > 0.86 ? L.hair : lk[i] < 0.16 ? lo : L.hair; }, onHead, { capEnd: false });
}
const lock = (b, L, pts, r, o = {}) => b.loft(pts.map(([x, y, z], i) => [y, r[i], r[i] * (o.flat ?? 0.8), x, z]), (u, v) => (v > 0.22 && v < 0.32 ? tint(L.hair, 0.25) : L.hair), onHead, { seg: 18, fold: (a) => 1 + 0.07 * Math.cos(a * 7), ...o });
function hair(b, L) {
  const st = L.style, Y = HEAD_Y, bow = (x, y, z, c, k = 1) => { for (const s of [-1, 1]) b.ball(0.034 * k, c, [x + s * 0.034 * k, y + 0.006, z], 'head', { s: [1.15, 0.85, 0.45], r: [0, s * -0.3, s * 0.45] }).ball(0.022 * k, tint(c, -0.15), [x + s * 0.026 * k, y - 0.032 * k, z], 'head', { s: [0.6, 1.4, 0.3], r: [0, 0, s * 0.4] }); b.ball(0.014 * k, tint(c, -0.2), [x, y, z + 0.008], 'head'); };
  if (st === 'bald') { // a fringe round the back only
    for (const s of [-1, 1]) b.ball(0.05, L.hair, [s * 0.126, Y + 0.0, -0.035], 'head', { s: [0.5, 0.85, 1.3] }); b.ball(0.1, L.hair, [0, Y - 0.02, -0.095], 'head', { s: [1.25, 0.55, 0.62] });
    return;
  }
  if (st === 'bun') { hairCap(b, L, { front: 1.02, side: 1.6, back: 1.95, cut: 0.12, part: 0.28, locks: 13 }); b.ball(0.062, L.hair, [0, Y + 0.075, -0.165], 'head', { s: [1.1, 0.95, 0.9] }).ring(0.042, 0.015, tint(L.hair, 0.12), [0, Y + 0.072, -0.182], 'head', { r: [-0.35, 0, 0] }).ring(0.05, 0.012, tint(L.hair, -0.25), [0, Y + 0.062, -0.135], 'head', { r: [-0.4, 0, 0] }); for (const s of [-1, 1]) lock(b, L, [[s * 0.128, Y + 0.02, 0.055], [s * 0.139, Y - 0.05, 0.06], [s * 0.128, Y - 0.115, 0.066]], [0.014, 0.011, 0.002]); }
  if (st === 'neat') hairCap(b, L, { front: 0.98, side: 1.52, back: 1.98, cut: 0.15, part: -0.34, locks: 15, thick: 0.03 });
  if (st === 'slick') hairCap(b, L, { front: 0.72, side: 1.45, back: 2.1, cut: 0.05, part: 0, locks: 22, thick: 0.022 });
  if (st === 'shaggy') hairCap(b, L, { front: 0.6, side: 1.72, back: 2.42, cut: 0.34, part: 0, locks: 15, thick: 0.03, flare: 0.1 }); // held back by a cap, escaping at the neck
  if (st === 'messy') {
    hairCap(b, L, { front: 1.16, side: 1.68, back: 2.12, cut: 0.4, part: 0.15, locks: 13, thick: 0.034 });
    [[0, 0.95, 0.2], [0.9, 0.7, 0.3], [-0.9, 0.75, 0.35], [2.2, 0.8, 0.3], [-2.2, 0.75, 0.25], [3.1, 1.0, 0.2], [1.6, 1.15, 0.4], [-1.6, 1.1, 0.4]].forEach(([a, phi, k]) => { const p = headPoint(a, phi, 0.02), q = headPoint(a + k, phi - 0.12, 0.075); lock(b, L, [[q[0], q[1] + Y + 0.012, q[2]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + Y + 0.008, (p[2] + q[2]) / 2], [p[0] * 0.94, p[1] * 0.94 + Y - 0.012, p[2] * 0.94]], [0.001, 0.02, 0.034]); });
  }
  if (st === 'bob') hairCap(b, L, { front: 1.18, side: 2.38, back: 2.5, cut: 0.15, part: 0.06, locks: 18, thick: 0.03, flare: 0.13 });
  if (st === 'long' || st === 'ponytail' || st === 'braids') hairCap(b, L, { front: 1.16, side: st === 'long' ? 2.3 : 1.75, back: st === 'long' ? 2.5 : 2.05, cut: 0.2, part: 0.24, locks: 16, thick: 0.028, flare: 0.05 });
  if (st === 'long') lock(b, L, [[0, Y + 0.03, -0.09], [0, Y - 0.09, -0.1], [0, Y - 0.23, -0.105], [0, Y - 0.34, -0.09]], [0.115, 0.13, 0.112, 0.03], { flat: 0.42, seg: 40, fold: (a) => 1 + 0.06 * Math.cos(a * 13) });
  if (st === 'ponytail') { lock(b, L, [[0, Y + 0.11, -0.15], [0, Y + 0.09, -0.205], [0, Y - 0.04, -0.225], [0, Y - 0.16, -0.2], [0.01, Y - 0.24, -0.17]], [0.02, 0.045, 0.052, 0.036, 0.003]); b.ring(0.026, 0.011, L.accent, [0, Y + 0.095, -0.165], 'head', { r: [0.7, 0, 0] }); }
  if (st === 'braids') for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.ball(0.029 - i * 0.0018, i % 2 ? L.hair : tint(L.hair, 0.1), [s * (0.135 + (i > 3 ? 0.004 : i * 0.003)) + (i % 2 ? 0.006 : -0.006), Y - 0.075 - i * 0.034, 0.0 + i * 0.006], 'head', { s: [1, 0.9, 0.85], r: [0, 0, i % 2 ? 0.5 : -0.5] }); b.ring(0.016, 0.008, L.accent, [s * 0.148, Y - 0.268, 0.035], 'head', { r: [Math.PI / 2, 0, 0] }); lock(b, L, [[s * 0.148, Y - 0.268, 0.036], [s * 0.15, Y - 0.295, 0.038], [s * 0.15, Y - 0.325, 0.04]], [0.014, 0.018, 0.002]); }
  if (L.extra === 'ribbon') bow(0.0, Y + 0.165, 0.0, L.accent, 1.35);
}
function hats(b, L) {
  const X = L.extra, Y = HEAD_Y, c = L.accent, at = (y, z = 0) => [0, Y + y, z];
  const dome = (color, end, grow, o = {}) => { const rows = []; for (let j = 0; j <= 13; j++) rows.push(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, f = Math.cos(a), p = headPoint(a, 0.03 + ((end + (o.tilt ?? 0) * -f) - 0.03) * Math.min(1, j / 12), j === 13 ? grow - 0.016 : grow * (1 - (o.hug ?? 0) * (j / 12) ** 3) + (o.puff ?? 0) * Math.sin((j / 12) * Math.PI)); return [p[0], p[1] + Y, p[2]]; })); b.grid(rows, o.col ?? (() => color), onHead, { capEnd: false }); };
  if (X === 'kerchief') { // tied behind, with a spotted border
    dome(c, 1.42, 0.04, { tilt: 0.55, hug: 0.42, col: (u, v) => (v > 0.9 ? tint(c, -0.12) : c) });
    b.ball(0.024, tint(c, -0.15), at(-0.035, -0.19), 'head'); for (const s of [-1, 1]) b.ball(0.034, c, [s * 0.03, Y - 0.085, -0.195], 'head', { s: [0.55, 1.5, 0.3], r: [0.25, 0, s * 0.35] });
    for (let i = 0; i < 22; i++) { const p = headPoint(i * 2.4, 0.2 + Math.sqrt(i / 22) * (0.85 - 0.25 * Math.cos(i * 2.4)), 0.034); b.ball(0.0085, '#fbeed2', [p[0], p[1] + Y, p[2]], 'head', { s: [1, 1, 1] }); }
  }
  if (X === 'bandana' || X === 'headband') { const w = X === 'bandana' ? 0.017 : 0.013; b.loft([[Y + 0.082 + w, 0.146, 0.148], [Y + 0.082, 0.165, 0.169, 0, 0], [Y + 0.082 - w, 0.158, 0.164]], (u) => (X === 'bandana' && Math.floor(u * 40) % 4 === 0 ? tint(c, 0.25) : c), onHead, { seg: 60, sub: 2 }); if (X === 'bandana') { b.ball(0.02, tint(c, -0.15), at(0.075, -0.172), 'head'); for (const s of [-1, 1]) b.ball(0.034, c, [s * 0.026, Y + 0.035, -0.19], 'head', { s: [0.45, 1.5, 0.25], r: [0.3, 0, s * 0.5] }); } }
  if (X === 'glasses') { for (const s of [-1, 1]) { b.ring(0.0315, 0.0032, '#4a3434', [s * 0.0545, Y - 0.006, 0.149], 'head', { r: [0, s * 0.28, 0] }).tube(0.0026, 0.0026, 0.12, '#4a3434', [s * 0.121, Y + 0.004, 0.083], 'head', { r: [Math.PI / 2, 0, s * 0.33] }); } b.pill(0.0028, 0.03, '#4a3434', at(0.0, 0.155), 'head', { r: [0, 0, Math.PI / 2] }); }
  if (X === 'capback') { // peak down the neck; hair shows through the gap above the strap
    dome(c, 1.2, 0.037, { tilt: 0.2, col: (u, v) => (v > 0.93 ? tint(c, -0.2) : Math.abs(((u * 6) % 1) - 0.5) > 0.485 ? tint(c, -0.18) : c) });
    const gap = headPoint(0, 0.79, 0.034), r = [-0.74, 0, 0]; b.ball(0.047, tint(c, -0.3), [gap[0], gap[1] + Y, gap[2]], 'head', { s: [1, 0.62, 0.12], r }).ball(0.042, L.hair, [gap[0], gap[1] + Y + 0.001, gap[2] + 0.001], 'head', { s: [1, 0.6, 0.17], r });
    b.ball(0.1, tint(c, -0.12), at(0.012, -0.178), 'head', { s: [1.05, 0.12, 0.95], r: [-0.42, 0, 0] }).ball(0.012, tint(c, -0.2), at(0.204), 'head');
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) lock(b, L, [[s * 0.13, Y + 0.035 - i * 0.03, -0.03 - i * 0.05], [s * (0.158 + i * 0.004), Y - 0.02 - i * 0.02, -0.045 - i * 0.045], [s * (0.152 - i * 0.012), Y - 0.078 - i * 0.028, -0.03 - i * 0.055]], [0.022, 0.018, 0.002]);
  }
  if (X === 'cap' || X === 'beanie') { dome(c, 1.3, 0.034, { tilt: 0.12, col: X === 'beanie' ? (u, v) => (v > 0.72 ? tint(c, 0.12) : Math.floor(u * 48) % 2 ? c : tint(c, -0.1)) : undefined }); if (X === 'cap') b.ball(0.1, tint(c, -0.2), at(0.052, 0.145), 'head', { s: [1.05, 0.13, 0.95], r: [0.16, 0, 0] }).ball(0.012, tint(c, -0.2), at(0.202), 'head'); else b.ball(0.032, '#f4ead4', at(0.215), 'head'); }
  if (X === 'beret') b.loft([[Y + 0.2, 0.01, 0.01, 0.03, -0.02], [Y + 0.192, 0.11, 0.1, 0.028, -0.02], [Y + 0.155, 0.182, 0.172, 0.022, -0.015], [Y + 0.122, 0.17, 0.165, 0.01, -0.006], [Y + 0.1, 0.15, 0.156]], c, onHead, { seg: 48, fold: (a) => 1 + 0.02 * Math.cos(a * 5) }).tube(0.004, 0.004, 0.022, tint(c, -0.2), [0.03, Y + 0.21, -0.02], 'head');
  if (X === 'strawhat') { const s = '#e6c47c'; b.loft([[Y + 0.232, 0.01, 0.01], [Y + 0.226, 0.09, 0.09], [Y + 0.17, 0.135, 0.137], [Y + 0.1, 0.16, 0.164], [Y + 0.088, 0.225, 0.228], [Y + 0.074, 0.285, 0.288], [Y + 0.066, 0.282, 0.286], [Y + 0.078, 0.16, 0.165]], (u, v) => (v > 0.33 && v < 0.43 ? c : Math.floor(v * 44) % 2 ? s : tint(s, -0.1)), onHead, { seg: 64, sub: 7, capEnd: false }); b.ball(0.03, c, [0.15, Y + 0.115, 0.04], 'head', { s: [0.5, 0.9, 1.1] }).ball(0.024, tint(c, -0.15), [0.16, Y + 0.08, -0.0], 'head', { s: [0.4, 1.3, 0.8] }); }
  if (X === 'helmet') { dome('#f3ead6', 1.42, 0.05, { tilt: 0.3, col: (u, v) => (Math.abs(wrap(u + 0.5) - 0.5) < 0.035 || Math.abs(u - 0.5) < 0.035 ? '#3f7f63' : v > 0.93 ? '#4a3434' : '#f3ead6') }); for (const s of [-1, 1]) b.pill(0.005, 0.15, '#4a3434', [s * 0.118, Y - 0.075, 0.025], 'head', { r: [0.15, 0, s * -0.5] }); }
  if (X === 'hardhat') { dome('#e7bd3e', 1.33, 0.044, {}); b.loft([[Y + 0.062, 0.18, 0.186], [Y + 0.052, 0.198, 0.235, 0, 0.02], [Y + 0.044, 0.186, 0.2, 0, 0.01]], '#e7bd3e', onHead, { seg: 48 }).ball(0.02, '#d3a52c', at(0.2), 'head', { s: [0.9, 0.7, 5.2] }); }
}

// ---- body ----------------------------------------------------------------------
function hand(b, L, i, s) {
  const [x, y] = J.ha(s), H = 'ha' + i, c = L.skin; // a real hand: palm, four fingers, a thumb
  b.loft([[y + 0.02, 0.0185, 0.022, x], [y - 0.01, 0.018, 0.029, x], [y - 0.045, 0.0165, 0.035, x], [y - 0.074, 0.013, 0.033, x], [y - 0.082, 0.008, 0.026, x]], c, W.on(H), { seg: 16, sub: 3 });
  for (let f = 0; f < 4; f++) { const z = 0.0245 - f * 0.0163, l = [0.052, 0.06, 0.056, 0.043][f], q = -s * 0.0105; b.loft([[y - 0.066, 0.0085, 0.0088, x, z], [y - 0.074 - l * 0.45, 0.0078, 0.0082, x + q * 0.35, z], [y - 0.074 - l * 0.85, 0.0068, 0.0072, x + q, z * 0.95], [y - 0.074 - l, 0.003, 0.003, x + q * 1.35, z * 0.93]], (u, v) => (v > 0.86 ? tint(c, 0.25) : c), W.on(H), { seg: 7, sub: 2 }); }
  b.loft([[y - 0.012, 0.011, 0.012, x - s * 0.003, 0.02], [y - 0.034, 0.0105, 0.011, x - s * 0.007, 0.04], [y - 0.06, 0.0088, 0.0092, x - s * 0.012, 0.0505], [y - 0.076, 0.003, 0.003, x - s * 0.014, 0.053]], c, W.on(H), { seg: 8, sub: 2 });
}
function shoe(b, L, i, s) {
  const x = s * 0.074, F = 'ft' + i, c = L.shoes, z = 0.032;
  const foot = (rows, col) => b.loft(rows, col, W.on(F), { seg: 20, sub: 3 });
  foot([[0.098, 0.03, 0.032, x, -0.012], [0.08, 0.039, 0.05, x, 0], [0.058, 0.045, 0.082, x, 0.02], [0.034, 0.049, 0.106, x, z], [0.02, 0.05, 0.111, x, z]], c);
  b.loft([[0.02, 0.0525, 0.115, x, z], [0.002, 0.051, 0.113, x, z]], tint(c, -0.4), W.on(F), { seg: 24, sub: 1 });
  if (L.boots) b.loft([[0.34, 0.076, 0.079, x, -0.004], [0.2, 0.07, 0.074, x, -0.004], [0.085, 0.063, 0.069, x]], c, W.leg(i), { seg: 20 });
  else for (let k = 0; k < 3; k++) b.pill(0.0028, 0.026, '#f4ead4', [x, 0.075 - k * 0.0095, 0.052 + k * 0.016], F, { r: [0, 0, Math.PI / 2 + (k % 2 ? 0.25 : -0.25)] });
}
export function bodyGeometry(L) {
  const b = new Skin(), w = L.w, f = L.f, sk = L.skin, T = L.top, legs = L.bottom, dark = tint(T, -0.2);
  const belly = (w - 1) * 0.09, isDress = L.wear === 'dress', skirt = isDress || L.skirt, long = L.sleeve === 'long';
  // head
  { const rows = [], n = 36, m = 24; for (let j = 0; j <= m; j++) rows.push(Array.from({ length: n }, (_, i) => { const p = headPoint((i / n) * Math.PI * 2, 0.02 + (Math.PI - 0.04) * (j / m)); return [p[0], p[1] + HEAD_Y, p[2]]; })); b.grid(rows, () => sk, onHead); }
  b.ball(0.0105, sk, [0, HEAD_Y - 0.033, 0.1385], 'head', { s: [0.8, 0.72, 1.05] });
  for (const s of [-1, 1]) b.ball(0.031, sk, [s * 0.141, HEAD_Y - 0.012, -0.004], 'head', { s: [0.42, 1.05, 0.75], r: [0, s * -0.35, 0] }).ball(0.017, tint(sk, -0.16), [s * 0.1505, HEAD_Y - 0.012, 0.001], 'head', { s: [0.35, 1.1, 0.7] });
  if (L.tache) for (const s of [-1, 1]) b.loft([[HEAD_Y - 0.054, 0.012, 0.01, s * 0.01, 0.148], [HEAD_Y - 0.063, 0.021, 0.013, s * 0.022, 0.146], [HEAD_Y - 0.071, 0.017, 0.01, s * 0.043, 0.136], [HEAD_Y - 0.066, 0.004, 0.004, s * 0.062, 0.124]].map((r, i) => (i === 3 ? [HEAD_Y - 0.078, ...r.slice(1)] : r)), L.style === 'bald' ? '#b9aea3' : L.hair, onHead, { seg: 14 });
  b.loft([[1.325, 0.04, 0.042, 0, -0.012], [1.27, 0.041, 0.043, 0, -0.012], [1.21, 0.052, 0.05, 0, -0.008]], sk, W.neck, { seg: 20 });
  hair(b, L); hats(b, L);
  // torso
  const loose = !(isDress || L.skirt || L.wear === 'shirt'), waist = f ? 0.094 : 0.112, trunk = (g = 0, to = 0.8) => [[1.252, 0.05 + g, 0.047 + g, 0, -0.008], [1.232, 0.1 + g, 0.066 + g, 0, -0.006], [1.19, 0.142 + g, 0.083 + g], [1.12, 0.137 * (0.5 + w / 2) + g, 0.095 * (0.5 + w / 2) + g, 0, 0.004 + (f ? 0.008 : 0)], [1.04, (f ? 0.115 : 0.124) * w + g, 0.09 * w + g, 0, 0.003 + belly], [0.97, waist * w + g, 0.08 * w + g, 0, belly], [0.9, (loose ? 0.134 : 0.118) * w + g, (loose ? 0.102 : 0.09) * w + g, 0, belly * 0.8], [to, (loose ? 0.158 : 0.133) * w + g, (loose ? 0.113 : 0.1) * w + g, 0, belly * 0.4]];
  const crease = (a, t) => 1 + 0.02 * Math.sin(a * 5 + t * 9) * Math.max(0, t - 0.35);
  const tuck = isDress || L.skirt || L.wear === 'shirt';
  const rowsN = 7;
  b.loft(trunk(0, tuck ? 0.86 : 0.795), L.stripe ? (u, v) => (Math.floor(v * 17) % 2 ? L.stripe : T) : T, W.torso, { seg: 44, sub: L.stripe ? 12 : 4, fold: crease });
  const plaid = (u, v, k = 1) => { const p = (u * 14 * k) % 1 < 0.5, q = (v * 8 * (k < 1 ? 0.75 : 1)) % 1 < 0.5; return p && q ? L.check : p || q ? mixed : T; }, mixed = L.check && '#' + new THREE.Color(T).lerp(new THREE.Color(L.check), 0.55).getHexString();
  if (L.wear === 'flannel') { // worn open over a faded tee with last night's soy sauce on it
    b.loft(trunk(-0.002, 0.8), L.tee, W.torso, { seg: 44, fold: crease }).ring(0.055, 0.007, tint(L.tee, -0.15), [0, 1.244, -0.006], 'chest', { r: [Math.PI / 2 - 0.1, 0, 0] });
    b.loft(trunk(0.011, 0.77), (u, v) => { const a = Math.abs(wrap(u + 0.5) - 0.5), v0 = 0.062 + 0.03 * v; return a < v0 ? L.tee : a < v0 + 0.012 ? tint(T, -0.25) : plaid(u, v); }, W.torso, { seg: 120, sub: 14, fold: crease });
    for (const [x, y, r] of [[0.02, 1.0, 0.013], [-0.018, 0.955, 0.008], [0.03, 0.95, 0.006]]) b.ball(r, '#4a3a34', [x, y, 0.09 * w + belly + 0.0125], 'chest', { s: [1, 0.8, 0.12] });
  }
  if (['jacket', 'cardigan', 'waistcoat'].includes(L.wear)) {
    const c = L.wear === 'waistcoat' ? L.vest ?? tint(L.bottom, -0.1) : T, inner = L.collar ?? '#f7efdf';
    b.loft(trunk(0.009, L.wear === 'waistcoat' ? 0.86 : 0.775), (u, v) => { const a = Math.abs(wrap(u + 0.5) - 0.5), v0 = L.wear === 'cardigan' ? 0.03 : 0.058 * Math.max(0, 1 - v * 2.0) + 0.004; return a < v0 ? inner : a < v0 + 0.016 ? tint(c, -0.22) : c; }, W.torso, { seg: 80, sub: 5, fold: crease });
    const y0 = 1.04, dbl = [0.016];
    for (let i = 0; i < 4; i++) for (const x of dbl) { const y = y0 - i * 0.068, k = (1.19 - y) / 0.22; b.ball(0.0078, tint(c, -0.4), [x, y, 0.098 * (0.5 + w / 2) + belly * Math.min(1, k) + 0.009 + (w - 1) * 0.045 * Math.min(1, k)], 'chest', { s: [1, 1, 0.5] }); }
  }
  if (L.wear === 'sweater') { b.loft([[1.292, 0.052, 0.052, 0, -0.01], [1.265, 0.06, 0.058, 0, -0.01], [1.236, 0.058, 0.056, 0, -0.008]], tint(T, 0.1), W.on('chest'), { seg: 40, fold: (a) => 1 + 0.025 * Math.cos(a * 20) }); b.loft([[0.835, (loose ? 0.153 : 0.133) * w + 0.006, 0.112 * w + 0.006, 0, belly * 0.5], [0.79, (loose ? 0.157 : 0.132) * w + 0.004, 0.113 * w + 0.004, 0, belly * 0.4]], tint(T, 0.1), W.torso, { seg: 60, fold: (a) => 1 + 0.02 * Math.cos(a * 30) }); }
  if (L.wear === 'tee') b.ring(0.054, 0.007, tint(L.stripe ?? T, -0.1), [0, 1.246, -0.006], 'chest', { r: [Math.PI / 2 - 0.1, 0, 0] });
  if (L.collar && !['sweater', 'tee'].includes(L.wear)) for (const s of [-1, 1]) b.ball(0.05, L.collar, [s * 0.036, 1.236, 0.043], 'chest', { s: [0.82, 0.24, 0.62], r: [0.75, s * 0.5, s * -0.42] }).ball(0.05, L.collar, [s * 0.045, 1.25, -0.02], 'chest', { s: [0.6, 0.25, 1.0], r: [0, 0, s * -0.5] });
  if (L.wear === 'shirt') for (let i = 0; i < 4; i++) b.ball(0.0055, '#d8c9ae', [0, 1.18 - i * 0.06, 0.092 + (i ? 0.006 : -0.006) + belly * i * 0.3 + (w - 1) * 0.04], 'chest', { s: [1, 1, 0.5] });
  if (L.bow) { for (const s of [-1, 1]) b.ball(0.026, L.accent, [s * 0.026, 1.215, 0.077], 'chest', { s: [1.15, 0.75, 0.45], r: [0, 0, s * 0.2] }); b.ball(0.011, tint(L.accent, -0.2), [0, 1.215, 0.084], 'chest'); }
  if (L.extra === 'tie') b.loft([[1.222, 0.016, 0.008, 0, 0.076], [1.2, 0.011, 0.007, 0, 0.09], [1.06, 0.021, 0.006, 0, 0.1 * (0.5 + w / 2) + belly + 0.008], [1.0, 0.024, 0.006, 0, 0.09 * w + belly + 0.012], [0.972, 0.002, 0.004, 0, 0.085 * w + belly + 0.012]], (u, v) => (Math.floor(v * 14) % 3 ? L.accent : tint(L.accent, 0.3)), W.torso, { seg: 12, sub: 6 });
  if (L.scarf) { b.loft([[1.292, 0.058, 0.06, 0, -0.008], [1.262, 0.079, 0.08, 0, -0.002], [1.232, 0.072, 0.072, 0, 0]], L.accent, W.on('chest'), { seg: 36, fold: (a, t) => 1 + 0.035 * Math.sin(a * 6 + t * 5) }); b.loft([[1.24, 0.022, 0.014, 0.03, 0.078], [1.17, 0.026, 0.012, 0.038, 0.103], [1.09, 0.031, 0.011, 0.043, 0.112]], (u, v) => (v > 0.82 ? tint(L.accent, 0.35) : L.accent), W.on('chest'), { seg: 14 }); }
  // legs and what covers them
  [-1, 1].forEach((s, i) => {
    const x = s * 0.074, leg = W.leg(i), bare = skirt || L.shorts;
    if (bare) { b.loft([[0.82, skirt ? 0.056 : 0.07, skirt ? 0.054 : 0.074, x], [0.64, 0.054, 0.055, x], [0.45, 0.044, 0.048, x, 0.002], [0.33, 0.046, 0.05, x, -0.008], [0.2, 0.034, 0.037, x, -0.004], [0.09, 0.029, 0.032, x, -0.006]], f && !L.shorts && L.age ? '#7d5a50' : sk, leg, { seg: 20 }); b.loft([[0.2, 0.039, 0.042, x, -0.004], [0.17, 0.037, 0.04, x, -0.005], [0.085, 0.033, 0.036, x, -0.006]], L.kneesocks ?? '#f7efdf', leg, { seg: 20 }); }
    if (!skirt) { const e = L.shorts ? 0.53 : 0.1, tr = [[0.86, 0.074, 0.09, x * 0.92, belly * 0.4], [0.78, 0.079 * (0.6 + w * 0.4), 0.088 * (0.6 + w * 0.4), x], [0.62, 0.073, 0.077, x], ...(L.shorts ? [[e, 0.075, 0.078, x]] : [[0.45, 0.058, 0.062, x, 0.003], [0.28, 0.057, 0.06, x, -0.004], [e, 0.055, 0.06, x, -0.004]])];
      b.loft(tr, (u, v) => (v > 0.95 ? tint(legs, -0.18) : legs), leg, { seg: 24, sub: 6, fold: (a, t) => 1 + 0.022 * Math.sin(a * 3 + t * 26) * (t > 0.3 ? 1 : 0.2) }); }
    shoe(b, L, i, s);
    // arms
    const [ax] = J.ua(s), arm = W.arm(i), end = { long: 0.77, rolled: 0.985, short: 1.06 }[L.sleeve], S = L.wear === 'waistcoat' ? T : T;
    if (!long) b.loft([[1.1, 0.036, 0.038, ax], [1.0, 0.032, 0.034, ax], [0.96, 0.029, 0.032, ax], [0.88, 0.029, 0.031, ax], [0.78, 0.021, 0.024, ax], [0.735, 0.0185, 0.022, ax]], sk, arm, { seg: 18 });
    const sl = [[1.236, 0.012, 0.018, ax - s * 0.03], [1.225, 0.038, 0.046, ax - s * 0.018], [1.185, 0.051, 0.055, ax], [1.1, 0.047, 0.05, ax]], puff = f && isDress && !long;
    if (long) sl.push([1.0, 0.041, 0.044, ax], [0.95, 0.041, 0.044, ax, -0.002], [0.86, 0.037, 0.04, ax], [0.765, 0.032, 0.035, ax]); else sl.push([end + 0.02, puff ? 0.057 : 0.046, puff ? 0.06 : 0.049, ax], [end, 0.044, 0.047, ax]);
    b.loft(sl, L.check ? (u, v) => plaid(u, v, 0.42) : L.stripe ? (u, v) => (Math.floor(v * 9) % 2 ? L.stripe : T) : S, arm, { seg: L.check ? 40 : 22, sub: L.stripe || L.check ? 10 : 5, fold: (a, t) => 1 + 0.028 * Math.sin(a * 4 + t * 20) * t });
    if (L.sleeve !== 'short' || puff) b.loft([[end + 0.016, long ? 0.035 : 0.05, long ? 0.038 : 0.053, ax], [end - 0.004, long ? 0.036 : 0.052, long ? 0.039 : 0.055, ax], [end - 0.026, long ? 0.033 : 0.046, long ? 0.036 : 0.049, ax]], isDress || long ? (L.collar && L.wear !== 'sweater' ? L.collar : tint(T, 0.1)) : tint(T, -0.08), arm, { seg: 20 });
    hand(b, L, i, s);
  });
  if (!skirt) b.loft([[0.868, 0.12 * w, 0.093 * w, 0, belly * 0.7], [0.852, 0.124 * w, 0.097 * w, 0, belly * 0.65], [0.832, 0.126 * w, 0.099 * w, 0, belly * 0.6]], tuck ? '#6b4a38' : legs, W.torso, { seg: 32 });
  if (skirt) { const hem = f && L.age ? 0.36 : 0.44, hemC = tint(legs, -0.16); b.loft([[0.955, waist * w + 0.003, 0.082 * w + 0.003, 0, belly], [0.9, 0.124 * w, 0.1 * w, 0, belly * 0.7], [0.78, 0.166 * w, 0.146 * w], [0.62, 0.2 * w, 0.182 * w], [hem, 0.226 * w, 0.21 * w], [hem - 0.004, 0.2 * w, 0.185 * w]], (u, v) => (v > 0.74 && v < 0.79 ? hemC : legs), W.skirt, { seg: 72, sub: 6, fold: (a, t) => 1 + 0.052 * t * Math.cos(a * 11 + Math.sin(a * 3)), capEnd: false }); b.ring(1, 0.09, tint(legs, -0.25), [0, 0.952, belly], 'hips', { r: [Math.PI / 2, 0, 0], s: [waist * w + 0.004, 0.082 * w + 0.004, 0.09] }); }
  // apron: a curved panel over the front, bib, straps, pocket, big bow behind
  if (L.apron) {
    const A = L.apron, Ad = tint(A, -0.18), g = 0.014, out = skirt ? 1 : 0, panel = (rows, weigh, half) => { const R = rows.map(([y, rx, rz, h, cz]) => { const front = Array.from({ length: 25 }, (_, i) => { const a = (i / 24 - 0.5) * 2 * (h ?? half); return [Math.sin(a) * rx, y, (cz ?? 0) + Math.cos(a) * rz * (1 + 0.014 * Math.cos(a * 14) * (y < 0.75 ? 1 : 0))]; }); return [...front, ...front.slice().reverse().map(([x, yy, z]) => [x * 0.97, yy, z - 0.008])]; }); b.grid(R, (u, v) => { const i = u < 0.5 ? u * 2 : (1 - u) * 2; return i < 0.05 || i > 0.95 || v > 0.965 ? Ad : A; }, weigh, {}); };
    const low = skirt ? 0.46 : 0.5, L2 = (a, c, t) => a + (c - a) * t, sk0 = [waist * w + g, 0.082 * w + g, belly], R = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, y = L2(0.955, low, t); const rx = out ? L2(sk0[0], 0.232 * w, Math.min(1, t * 1.05) ** 0.75) : L2(sk0[0] + 0.012, 0.152 * w + g, Math.min(1, t * 2.4)), rz = out ? L2(sk0[1], 0.222 * w, Math.min(1, t * 1.05) ** 0.75) : L2(sk0[1] + 0.004, 0.105 * w + g + 0.004, Math.min(1, t * 2)); R.push([y, rx, rz, 1.22, belly * (1 - t * (out ? 1 : 0.6))]); }
    panel(R, W.skirt, 1.22);
    if (L.bib) { panel([[1.165, 0.137 * (0.5 + w / 2) + g, 0.093 * (0.5 + w / 2) + g + 0.004, 0.6, 0.008], [1.1, 0.134 * (0.5 + w / 2) + g, 0.096 * (0.5 + w / 2) + g + 0.004, 0.66, 0.008 + belly * 0.3], [1.03, 0.122 * w + g, 0.09 * w + g + 0.004, 0.8, 0.006 + belly], [0.95, waist * w + g + 0.004, 0.082 * w + g + 0.004, 1.0, belly]], W.torso, 0.7); for (const s of [-1, 1]) b.wire(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 0.94; return [s * (0.08 - 0.012 * Math.sin(a)), 1.16 + Math.sin(a) * 0.084, 0.006 + Math.cos(a) * 0.097]; }), 0.0125, A, 'chest'); }
    b.ring(1, 0.1, Ad, [0, 0.955, belly], 'hips', { r: [Math.PI / 2, 0, 0], s: [waist * w + g + 0.004, 0.082 * w + g + 0.004, 0.13] });
    for (const s of [-1, 1]) b.ball(0.04, A, [s * 0.042, 0.965, -0.085 * w - 0.03 + belly], 'hips', { s: [1.15, 0.75, 0.42], r: [0, 0, s * 0.3] }).ball(0.032, A, [s * 0.026, 0.885, -0.088 * w - 0.036 + belly], 'hips', { s: [0.5, 1.9, 0.25], r: [-0.12, 0, s * 0.2] }); b.ball(0.017, Ad, [0, 0.958, -0.085 * w - 0.036 + belly], 'hips');
    b.loft([[0.8, 0.052, 0.012, 0.05, (out ? 0.142 : 0.112) * w + g], [0.74, 0.052, 0.013, 0.052, (out ? 0.165 : 0.112) * w + g], [0.71, 0.047, 0.011, 0.052, (out ? 0.174 : 0.111) * w + g]], (u, v) => (v < 0.16 ? Ad : tint(A, -0.05)), W.skirt, { seg: 20 });
  }
  if (L.overall) { for (const s of [-1, 1]) b.loft([[1.245, 0.02, 0.012, s * 0.075, -0.02], [1.235, 0.02, 0.04, s * 0.075, 0.03], [1.15, 0.018, 0.012, s * 0.066, 0.098 * (0.5 + w / 2)], [1.06, 0.018, 0.01, s * 0.06, 0.1 * w]], L.overall, W.torso, { seg: 12 }); b.loft([[1.1, 0.074, 0.012, 0, 0.097 * w], [0.98, 0.09, 0.016, 0, 0.09 * w + belly], [0.86, 0.1, 0.022, 0, 0.092 * w + belly]], L.overall, W.torso, { seg: 28 }); for (const s of [-1, 1]) b.ball(0.009, '#e2c063', [s * 0.06, 1.085, 0.113 * w], 'chest', { s: [1, 1, 0.5] }); }
  if (L.satchel) { b.loft([[1.24, 0.017, 0.05, -0.085, 0], [1.13, 0.016, 0.115 * w, 0, 0], [0.98, 0.015, 0.108 * w, 0.115 * w, 0], [0.88, 0.012, 0.06, 0.165 * w, 0]], tint(L.satchel, -0.2), W.torso, { seg: 24 }).add(new THREE.BoxGeometry(0.075, 0.17, 0.22), L.satchel, [0.19 * w, 0.79, 0], 'hips').add(new THREE.BoxGeometry(0.084, 0.085, 0.228), tint(L.satchel, 0.12), [0.192 * w, 0.835, 0], 'hips').ball(0.012, '#e2c063', [0.236 * w, 0.8, 0], 'hips'); }
  return b.geometry();
}
