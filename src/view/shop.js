import { Build, THREE, glow, paint, toon } from './kit.js';
import { tint } from './skin.js';
import { BENCH, CAT, COUNTER, DOOR, ROOM, STORE, TABLES } from '../sim/layout.js';

const C = { oak: '#d9a86c', oakDark: '#b98450', black: '#35323b', charcoal: '#4a4852', wall: '#f1ebdf', steel: '#b9c3c9', steelDark: '#8b979f', red: '#cf4037', cream: '#fff3dc', leather: '#3d3a44' };

function textTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const plane = (w, h, tex, x, y, z, ry = 0, rx = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex, transparent: true }));
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0); return m;
};

export function buildShop(scene, name) {
  const shop = new THREE.Group(); scene.add(shop);
  const b = new Build();
  const { x0, x1, z0, z1 } = ROOM, mid = (z0 + z1) / 2, depth = z1 - z0, T = COUNTER.top, CZ = COUNTER.z, CD = COUNTER.depth;
  const pot = (x, y, z, s = 1, plant = '#6f9a5c') => { b.tube(0.13 * s, 0.09 * s, 0.2 * s, '#b8674a', x, y + 0.1 * s, z).ring(0.13 * s, 0.018 * s, '#a4573d', x, y + 0.2 * s, z, { rx: Math.PI / 2 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.045; b.ball(0.085 * s, i % 2 ? plant : tint(plant, 0.12), x + Math.cos(a) * r * s, y + (0.28 + (i % 4) * 0.075) * s, z + Math.sin(a) * r * s, { sy: 1.5, sx: 0.55, rz: Math.cos(a) * -0.6, rx: Math.sin(a) * 0.6 }); } };

  // Floors: boards out front, old tile along the galley, bare concrete in the storeroom.
  const planks = ['#b08a66', '#a88260', '#b9946f', '#a17a58'], split = CZ + CD / 2 - 0.05, rowsN = 16;
  for (let r = 0; r < rowsN; r++) { const w = (z1 - split) / rowsN; let x = x0, k = r * 3; while (x < x1) { const len = Math.min(1.5 + ((k * 37) % 13) / 11, x1 - x); b.box(len - 0.01, 0.1, w - 0.01, planks[(k * 7 + r) % 4], x + len / 2, -0.05, split + (r + 0.5) * w, { r: 0 }); x += len; k++; } }
  const tw = (split - z0) / 8, tn = 30, tl = (x1 - x0) / tn; for (let i = 0; i < tn; i++) for (let j = 0; j < 8; j++) b.box(tl - 0.01, 0.1, tw - 0.01, (i + j) % 2 ? '#e4dcc9' : '#a3bab2', x0 + (i + 0.5) * tl, -0.05, z0 + (j + 0.5) * tw, { r: 0 });
  const S = STORE, sw = S.x1 - S.x0, sx = (S.x0 + S.x1) / 2, sd = S.z1 - S.z0, sz = (S.z0 + S.z1) / 2;
  b.box(sw, 0.1, sd, '#b3aba0', sx, -0.05, sz, { r: 0 }).box(x1 - x0 + 0.4, 0.5, depth + 0.4, '#8d7466', 0, -0.36, mid, { r: 0.08 }).box(sw + 0.3, 0.5, sd + 0.4, '#8d7466', sx + 0.05, -0.36, sz, { r: 0.08 });

  // Back wall: tiles to shoulder height, a crowded shelf, then windows onto the street.
  const W = x1 - x0, tx = Math.round(W / 0.2442);
  b.box(W + 0.2, 1.95, 0.16, '#f3ead8', 0, 0.97, z0 - 0.06);
  for (let i = 0; i < tx; i++) for (let j = 0; j < 5; j++) b.box(W / tx - 0.012, 0.142, 0.03, (i * 7 + j * 3) % 11 ? ((i + j) % 3 ? '#f4efe0' : '#e8e6d6') : '#8fb3ad', x0 + (i + 0.5) * W / tx, 1.09 + j * 0.152, z0 + 0.035, { r: 0.01 });
  b.box(W + 0.2, 0.08, 0.32, C.oak, 0, 1.93, z0 + 0.06).box(W + 0.2, 0.14, 0.24, C.oak, 0, 3.05, z0);
  for (let i = 0; i <= 5; i++) b.box(0.11, 1.15, 0.18, C.oak, x0 + 0.05 + i * (W - 0.1) / 5, 2.5, z0);
  for (let i = 0; i < 5; i++) { const x = x0 + 0.05 + (i + 0.5) * (W - 0.1) / 5; b.box(0.045, 1.05, 0.07, C.oakDark, x, 2.48, z0).box((W - 0.1) / 5 - 0.1, 0.045, 0.07, C.oakDark, x, 2.7, z0); }
  for (let i = 0; i < 32; i++) {
    const x = x0 + 0.22 + i * 0.284, y = 1.97, z = z0 + 0.1, k = (i * 5) % 8;
    if (k === 0) pot(x, y, z, 0.62); else if (k === 1 || k === 4) { const c = ['#3f6b57', '#7a4636', '#41587a'][i % 3]; b.tube(0.045, 0.058, 0.2, c, x, y + 0.1, z).tube(0.02, 0.03, 0.09, c, x, y + 0.235, z).box(0.06, 0.08, 0.012, C.cream, x, y + 0.1, z + 0.052); }
    else if (k === 2) for (let n = 0; n < 5; n++) b.tube(0.095, 0.06, 0.05, n % 2 ? '#54779c' : '#f4efe2', x, y + 0.03 + n * 0.038, z);
    else if (k === 3 || k === 6) b.tube(0.06, 0.06, 0.15, ['#d9a05a', '#8a3f34', '#c9b48a', '#6f7f4a'][i % 4], x, y + 0.075, z).tube(0.064, 0.064, 0.026, C.oakDark, x, y + 0.163, z);
    else if (k === 5) { b.ball(0.065, '#fffaf0', x, y + 0.058, z).ball(0.05, '#fffaf0', x, y + 0.145, z).ring(0.04, 0.009, C.red, x, y + 0.103, z, { rx: Math.PI / 2 }); for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.018, 0.036, 10), '#fffaf0', x + s * 0.028, y + 0.195, z).ball(0.006, C.black, x + s * 0.018, y + 0.15, z + 0.047); }
    else b.box(0.2, 0.15, 0.16, '#b9854f', x, y + 0.075, z).box(0.13, 0.05, 0.005, C.cream, x, y + 0.08, z + 0.081);
  }
  b.box(5.9, 0.02, 0.02, '#8f7b66', 0.75, 1.83, z0 + 0.14);
  for (let i = 0; i < 17; i++) { const x = -2.35 + i * 0.36, k = i % 5, z = z0 + 0.15;
    if (k === 0) b.pill(0.011, 0.2, C.black, x, 1.7, z).tube(0.12, 0.12, 0.025, C.black, x, 1.49, z, { rx: Math.PI / 2 }).tube(0.1, 0.1, 0.03, '#5b5660', x, 1.49, z, { rx: Math.PI / 2 });
    else if (k === 1) b.pill(0.006, 0.24, C.steel, x, 1.69, z).ball(0.036, C.steel, x, 1.54, z);
    else if (k === 2) b.pill(0.011, 0.14, '#c98a45', x, 1.73, z).tube(0.09, 0.09, 0.05, '#c98a45', x, 1.57, z, { rx: Math.PI / 2 });
    else if (k === 3) for (let n = 0; n < 5; n++) b.ball(0.031, '#f7efdf', x + (n % 2 ? 0.022 : -0.022), 1.76 - n * 0.05, z);
    else b.pill(0.006, 0.2, C.oakDark, x, 1.71, z).box(0.06, 0.09, 0.012, C.oakDark, x, 1.56, z); }

  // Fridges at the left end: one glass-fronted for fish and greens, one old white one for everything else.
  { const fz = z0 + 0.3, f = fz + 0.27, gx = -3.24, wx = -4.12;
    b.box(0.84, 2.0, 0.05, '#c3cdcb', gx, 1.0, fz - 0.24, { r: 0.02 }); for (const s of [-1, 1]) b.box(0.05, 2.0, 0.54, '#aab7b6', gx + s * 0.4, 1.0, fz, { r: 0.015 }); b.box(0.84, 0.2, 0.54, '#aab7b6', gx, 1.9, fz, { r: 0.03 }).box(0.84, 0.2, 0.54, '#8b9a9a', gx, 0.1, fz, { r: 0.03 }).box(0.6, 0.1, 0.01, '#e9f4f2', gx, 1.9, f + 0.005, { r: 0.004 });
    for (let j = 0; j < 5; j++) { const y = 0.24 + j * 0.31; b.box(0.75, 0.018, 0.46, '#dfe8e6', gx, y, fz, { r: 0.004 });
      if (j === 4) for (let i = 0; i < 7; i++) { const c = ['#5f8a52', '#c8584a', '#dba63f', '#54779c'][i % 4]; b.tube(0.036, 0.036, 0.17, c, gx - 0.3 + i * 0.1, y + 0.095, fz + 0.12).tube(0.014, 0.024, 0.05, c, gx - 0.3 + i * 0.1, y + 0.2, fz + 0.12); }
      else if (j === 3) for (let i = 0; i < 4; i++) { b.box(0.16, 0.06, 0.26, ['#f0854f', '#d9484c', '#f6c7b2', '#f0854f'][i], gx - 0.27 + i * 0.18, y + 0.045, fz + 0.08, { r: 0.025 }); for (let n = -1; n < 2; n++) b.box(0.15, 0.004, 0.012, '#fbe3d4', gx - 0.27 + i * 0.18, y + 0.077, fz + 0.08 + n * 0.07, { ry: 0.3, r: 0.001 }); }
      else if (j === 2) for (let i = 0; i < 9; i++) b.ball(0.055, ['#7fa653', '#4f7a42', '#e9a552'][i % 3], gx - 0.3 + (i % 5) * 0.15, y + 0.06 + Math.floor(i / 5) * 0.07, fz + 0.1, { sz: 1.3 });
      else if (j === 1) { b.box(0.7, 0.15, 0.36, '#e2d4ae', gx, y + 0.085, fz + 0.05, { r: 0.015 }); for (let i = 0; i < 9; i++) b.pill(0.028, 0.16, i % 2 ? '#5f8f4a' : '#76a65a', gx - 0.28 + i * 0.07, y + 0.18, fz + 0.08, { rx: 1.5, rz: (i % 3 - 1) * 0.15 }); }
      else for (let i = 0; i < 3; i++) b.box(0.21, 0.2, 0.34, ['#f4efe2', '#cfe3ea', '#f4efe2'][i], gx - 0.25 + i * 0.25, y + 0.11, fz + 0.04, { r: 0.02 }).box(0.14, 0.06, 0.006, '#54779c', gx - 0.25 + i * 0.25, y + 0.12, fz + 0.213, { r: 0.002 }); }
    b.box(0.74, 0.03, 0.03, '#8b9a9a', gx, 1.79, f).box(0.74, 0.03, 0.03, '#8b9a9a', gx, 0.21, f).box(0.02, 1.6, 0.03, '#8b9a9a', gx, 1.0, f).pill(0.014, 0.4, C.steel, gx - 0.05, 1.05, f + 0.03).pill(0.014, 0.4, C.steel, gx + 0.05, 1.05, f + 0.03);
    b.box(0.84, 1.98, 0.56, '#e9ede2', wx, 1.0, fz, { r: 0.09 }).box(0.78, 0.018, 0.02, '#b9c6bd', wx, 1.36, f + 0.012).pill(0.017, 0.3, C.steelDark, wx + 0.31, 1.05, f + 0.04).pill(0.017, 0.18, C.steelDark, wx + 0.31, 1.58, f + 0.04);
    for (let i = 0; i < 8; i++) b.box(0.12, 0.15, 0.008, ['#fff3dc', '#f2d27a', '#cfe3ea', '#f0c3b4'][i % 4], wx - 0.27 + (i % 4) * 0.14, 1.68 - Math.floor(i / 4) * 0.19, f + 0.016, { rz: ((i * 7) % 5 - 2) * 0.06, r: 0.002 }).ball(0.012, C.red, wx - 0.27 + (i % 4) * 0.14, 1.74 - Math.floor(i / 4) * 0.19, f + 0.024);
    for (let i = 0; i < 3; i++) b.box(0.3, 0.17, 0.3, ['#c99a63', '#b9854f', '#d3a769'][i], [-4.33, -3.98, -3.3][i], i === 2 ? 2.1 : 2.08, fz, { r: 0.012, ry: i * 0.12 - 0.1 }).box(0.3, 0.02, 0.05, '#e8d3a8', [-4.33, -3.98, -3.3][i], i === 2 ? 2.19 : 2.17, fz, { r: 0.002, ry: i * 0.12 - 0.1 });
  }
  // The rest of the back wall is storage: cupboards, rice, sacks, and too much on top.
  const BZ = z0 + 0.29, BL = -2.74, BR = 4.5, BW = BR - BL, bn = 11;
  b.box(BW, 0.9, 0.46, '#6f8f86', (BL + BR) / 2, 0.45, BZ).box(BW + 0.04, 0.05, 0.52, '#e6dcc8', (BL + BR) / 2, 0.925, BZ + 0.02, { r: 0.015 });
  for (let i = 0; i < bn; i++) { const x = BL + (i + 0.5) * BW / bn; if (i % 4 === 2) { b.box(BW / bn - 0.06, 0.72, 0.03, '#4c625c', x, 0.47, BZ + 0.225, { r: 0.01 }); for (let n = 0; n < 3; n++) b.box(0.42, 0.18, 0.1, ['#c99a63', '#efe3c6', '#b9854f'][n], x, 0.24 + n * 0.22, BZ + 0.21, { r: 0.015 }); } else b.box(BW / bn - 0.045, 0.72, 0.025, tint('#6f8f86', 0.12), x, 0.47, BZ + 0.235, { r: 0.012 }).box(0.11, 0.02, 0.03, '#c9a55c', x, 0.75, BZ + 0.255, { r: 0.008 }); }
  for (const [x, on] of [[-1.62, 1], [-1.14, 0]]) b.tube(0.19, 0.18, 0.25, '#fbf6ea', x, 1.075, BZ).ball(0.19, '#efe8d8', x, 1.2, BZ, { sy: 0.45 }).ball(0.026, C.black, x, 1.29, BZ).box(0.13, 0.075, 0.03, on ? '#e58a52' : '#c9b9a0', x, 1.06, BZ + 0.18).ring(0.19, 0.01, '#c9b9a0', x, 1.19, BZ, { rx: Math.PI / 2 });
  b.pill(0.16, 0.18, '#e6d3a8', -2.18, 1.11, BZ, { sz: 0.75 }).box(0.19, 0.15, 0.01, C.red, -2.18, 1.11, BZ + 0.12).tube(0.17, 0.15, 0.12, '#d3a769', -0.72, 1.01, BZ).ball(0.155, '#fffdf6', -0.72, 1.055, BZ, { sy: 0.35 });
  for (const [i, x] of [-2.55, -0.3, 0.12, 0.62, 1.02, 1.4, 1.85, 2.3, 2.72, 3.1, 3.5, 3.9, 4.28].entries()) {
    const k = (i * 5 + 1) % 7, y = 0.95;
    if (k === 0) { b.box(0.38, 0.17, 0.3, '#b9854f', x, y + 0.085, BZ, { r: 0.02 }); for (let n = 0; n < 9; n++) b.ball(0.048, ['#8cb05a', '#d9694a', '#e9a552'][i % 3], x - 0.13 + (n % 5) * 0.065, y + 0.18, BZ - 0.08 + (n % 3) * 0.07); }
    else if (k === 1) b.tube(0.14, 0.14, 0.2, C.steel, x, y + 0.1, BZ).tube(0.145, 0.145, 0.015, C.steelDark, x, y + 0.205, BZ).ball(0.022, C.black, x, y + 0.23, BZ);
    else if (k === 2) for (let n = 0; n < 9; n++) b.tube(0.115, 0.08, 0.022, n % 3 ? '#f7efdf' : '#54779c', x, y + 0.012 + n * 0.023, BZ);
    else if (k === 3) { b.box(0.28, 0.22, 0.2, '#d9604c', x, y + 0.12, BZ, { r: 0.05 }).box(0.18, 0.12, 0.02, '#ffd9a0', x - 0.02, y + 0.13, BZ + 0.1).ball(0.016, C.cream, x + 0.105, y + 0.17, BZ + 0.105).ball(0.016, C.cream, x + 0.105, y + 0.1, BZ + 0.105); }
    else if (k === 4) { b.box(0.34, 0.24, 0.3, '#c99a63', x, y + 0.12, BZ, { r: 0.012 }).box(0.34, 0.02, 0.05, '#e8d3a8', x, y + 0.235, BZ, { r: 0.002 }).box(0.26, 0.17, 0.24, '#b9854f', x + 0.02, y + 0.325, BZ, { r: 0.012, ry: 0.2 }); }
    else if (k === 5) for (let n = 0; n < 3; n++) b.tube(0.05, 0.055, 0.24, ['#5a2f2a', '#c9a23c', '#3f6b57'][n], x - 0.11 + n * 0.11, y + 0.12, BZ).tube(0.02, 0.03, 0.05, C.red, x - 0.11 + n * 0.11, y + 0.265, BZ);
    else pot(x, y, BZ, 0.65, '#7fa653');
  }

  // The counter. Staff work behind it, facing out: till, board, pass, stove, sink. One of each.
  for (const [l, r] of COUNTER.runs) {
    const w = r - l, cx = (l + r) / 2; b.box(w, T - 0.06, CD - 0.1, '#7d5238', cx, (T - 0.06) / 2, CZ).box(w + 0.1, 0.065, CD, '#d8a566', cx, T - 0.033, CZ, { r: 0.025 }).box(w, 0.09, CD - 0.04, '#4a3434', cx, 0.045, CZ);
    const n = Math.round(w / 0.15); for (let i = 0; i < n; i++) b.box(0.1, 0.76, 0.035, i % 3 ? '#a87048' : '#9b6540', l + (i + 0.5) * w / n, 0.52, CZ + CD / 2 - 0.05, { r: 0.012 });
    b.box(w + 0.05, 0.05, 0.06, '#8f5d3a', cx, 0.9, CZ + CD / 2 - 0.03);
  }
  // pickup, with takeaway menus and a jar of chopsticks; the till; the tablet that never stops
  b.box(0.58, 0.02, 0.44, '#6f8f86', -3.0, T + 0.01, CZ + 0.04, { r: 0.008 });
  b.box(0.4, 0.13, 0.34, '#b9483c', -2.3, T + 0.065, CZ - 0.04, { r: 0.03 }).box(0.36, 0.2, 0.18, '#b9483c', -2.3, T + 0.2, CZ + 0.05, { r: 0.04 }).box(0.27, 0.09, 0.02, '#ffe9b8', -2.3, T + 0.245, CZ + 0.145);
  for (let i = 0; i < 12; i++) b.tube(0.015, 0.015, 0.02, i % 4 === 3 ? '#e2c063' : '#fbf4e4', -2.42 + (i % 4) * 0.08, T + 0.142, CZ - 0.17 + Math.floor(i / 4) * 0.045);
  b.box(0.26, 0.18, 0.02, C.black, -1.65, T + 0.12, CZ - 0.06, { rx: 0.35 }).box(0.23, 0.15, 0.012, '#8fd0a8', -1.65, T + 0.121, CZ - 0.072, { rx: 0.35 }).box(0.1, 0.02, 0.12, C.black, -1.65, T + 0.01, CZ - 0.04);
  b.tube(0.045, 0.04, 0.1, '#54779c', -2.66, T + 0.05, CZ + 0.2); for (let i = 0; i < 6; i++) b.pill(0.005, 0.14, i % 2 ? C.oak : C.oakDark, -2.69 + i * 0.012, T + 0.14, CZ + 0.2, { rz: (i - 2.5) * 0.09 }); b.box(0.13, 0.015, 0.2, '#fff3dc', -2.02, T + 0.01, CZ - 0.16, { ry: 0.2, r: 0.003 });
  // the one prep board, with the fish in front of it
  b.box(1.36, 0.035, 0.32, '#f0d9ab', -0.62, T + 0.018, CZ - 0.16, { r: 0.012 }).box(1.42, 0.05, 0.26, '#5b7f88', -0.62, T + 0.025, CZ + 0.19).box(1.42, 0.012, 0.26, '#dff0f2', -0.62, T + 0.055, CZ + 0.19);
  for (let i = 0; i < 9; i++) { const x = -1.24 + i * 0.155, c = ['#f0854f', '#d9484c', '#f6c7b2', '#fbeedd', '#e9a552'][i % 5]; b.box(0.1, 0.04, 0.18, c, x, T + 0.08, CZ + 0.19, { r: 0.015 }); if (i % 5 !== 3) for (let n = -1; n < 2; n++) b.box(0.09, 0.004, 0.009, tint(c, 0.45), x, T + 0.101, CZ + 0.19 + n * 0.05, { ry: 0.35, r: 0.001 }); if (i % 4 === 3) b.ball(0.034, '#7fa653', x + 0.077, T + 0.09, CZ + 0.27, { sy: 0.6 }); }
  for (const x of [-1.34, 0.1]) b.box(0.018, 0.22, 0.28, '#c9a55c', x, T + 0.11, CZ + 0.19, { r: 0.006 }); b.box(1.46, 0.018, 0.018, '#c9a55c', -0.62, T + 0.22, CZ + 0.325).box(1.46, 0.018, 0.018, '#c9a55c', -0.62, T + 0.22, CZ + 0.055);
  // pass, with today's dockets
  b.box(0.6, 0.02, 0.46, '#e6dcc8', 0.43, T + 0.01, CZ, { r: 0.008 }); for (const x of [0.15, 0.71]) b.box(0.025, 0.32, 0.025, '#c9a55c', x, T + 0.16, CZ + 0.28); b.box(0.6, 0.03, 0.035, '#c9a55c', 0.43, T + 0.32, CZ + 0.28);
  for (let i = 0; i < 4; i++) b.box(0.1, 0.16, 0.006, i % 2 ? '#fffaf0' : '#fdeec6', 0.23 + i * 0.135, T + 0.235, CZ + 0.3, { rz: (i % 3 - 1) * 0.06, r: 0.001 });
  // the one stove
  b.box(1.2, 0.03, 0.64, '#5d5a66', 1.4, T + 0.012, CZ, { r: 0.01 }).box(1.2, 0.5, 0.03, '#6d6a76', 1.4, 0.68, CZ - CD / 2 + 0.03);
  for (const x of [1.12, 1.78]) { b.ring(0.14, 0.013, C.black, x, T + 0.04, CZ - 0.16, { rx: Math.PI / 2 }).ring(0.07, 0.011, C.black, x, T + 0.036, CZ - 0.16, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) b.box(0.12, 0.014, 0.016, C.black, x + Math.cos(i * 1.57) * 0.11, T + 0.044, CZ - 0.16 + Math.sin(i * 1.57) * 0.11, { ry: -i * 1.57, r: 0.003 }); }
  for (const [x, c, r, z] of [[0.99, '#b9483c', 0.14, 0.18], [1.42, C.steel, 0.17, 0.15], [1.83, '#4f7f86', 0.13, 0.18]]) { b.tube(r, r * 0.94, 0.18, c, x, T + 0.12, CZ + z).ring(r, 0.011, tint(c, -0.25), x, T + 0.21, CZ + z, { rx: Math.PI / 2 }).tube(r * 0.94, r * 0.94, 0.012, ['#d99a4e', '#f3dfae', '#c9603c'][Math.round(x * 2) % 3], x, T + 0.19, CZ + z); for (const s of [-1, 1]) b.ring(0.03, 0.009, C.black, x + s * (r + 0.015), T + 0.155, CZ + z, { rx: Math.PI / 2 }); }
  // the one sink
  b.box(0.8, 0.03, 0.56, C.steel, 2.4, T + 0.012, CZ - 0.03, { r: 0.012 }).box(0.56, 0.02, 0.34, '#7fa9b5', 2.4, T + 0.025, CZ - 0.13, { r: 0.008 }).pill(0.017, 0.24, C.steel, 2.4, T + 0.15, CZ + 0.14).pill(0.017, 0.14, C.steel, 2.4, T + 0.285, CZ + 0.07, { rx: Math.PI / 2 }).pill(0.013, 0.03, C.steel, 2.4, T + 0.25, CZ - 0.01);
  for (const s of [-1, 1]) b.ball(0.024, s > 0 ? '#54779c' : '#b9483c', 2.4 + s * 0.09, T + 0.07, CZ + 0.15); b.tube(0.03, 0.034, 0.12, '#8cc07a', 2.1, T + 0.085, CZ + 0.17).tube(0.01, 0.014, 0.05, '#fbf4e4', 2.1, T + 0.16, CZ + 0.17);

  // Walls. The street side is tall behind the door; anything nearer us is cut low.
  const lz = DOOR.z - 0.65, rz = DOOR.z + 0.65;
  b.box(0.18, 3.05, lz - z0, '#e9dcc2', x0 - 0.09, 1.52, (z0 + lz) / 2).box(0.2, 0.9, lz - z0, '#6f8f86', x0 - 0.09, 0.45, (z0 + lz) / 2).box(0.18, 0.6, z1 - rz, '#6f8f86', x0 - 0.09, 0.3, (rz + z1) / 2).box(0.26, 0.07, z1 - rz, C.oak, x0 - 0.09, 0.63, (rz + z1) / 2);
  for (const z of [lz, rz]) b.box(0.24, 2.4, 0.12, C.oak, x0 - 0.09, 1.2, z); b.box(0.28, 0.16, 1.45, C.oak, x0 - 0.09, 2.45, DOOR.z);
  b.box(0.16, 0.6, z1 - S.z1, '#6f8f86', x1 + 0.09, 0.3, (z1 + S.z1) / 2).box(0.24, 0.07, z1 - S.z1, C.oak, x1 + 0.09, 0.63, (z1 + S.z1) / 2).box(W + 0.4, 0.55, 0.14, '#6f8f86', 0, 0.27, z1 + 0.1).box(W + 0.44, 0.07, 0.22, C.oak, 0, 0.58, z1 + 0.1);
  b.pill(0.075, 0.24, C.red, x0 + 0.11, 0.55, -0.62).tube(0.018, 0.018, 0.1, C.black, x0 + 0.11, 0.78, -0.62);
  // The storeroom: a doorway at the end of the kitchen, and shelves of everything you run out of.
  const [d0, d1] = S.door; b.box(0.14, 2.3, d0 - z0, '#e9dcc2', x1 + 0.08, 1.15, (z0 + d0) / 2).box(0.14, 2.3, S.z1 - d1, '#e9dcc2', x1 + 0.08, 1.15, (S.z1 + d1) / 2); for (const z of [d0, d1]) b.box(0.2, 2.1, 0.08, C.oak, x1 + 0.08, 1.05, z); b.box(0.22, 0.12, d1 - d0 + 0.16, C.oak, x1 + 0.08, 2.12, (d0 + d1) / 2);
  b.box(sw + 0.1, 2.3, 0.14, '#ddd0b8', sx + 0.05, 1.15, z0 - 0.06).box(0.14, 2.3, sd, '#d6c8ae', S.x1 + 0.07, 1.15, sz).box(sw + 0.12, 0.42, 0.14, '#ddd0b8', sx + 0.06, 0.21, S.z1 + 0.02).box(sw + 0.16, 0.06, 0.2, C.oak, sx + 0.06, 0.44, S.z1 + 0.02);
  for (let j = 0; j < 4; j++) { const y = 0.3 + j * 0.5; b.box(sw - 0.12, 0.035, 0.36, C.oakDark, sx, y, z0 + 0.22, { r: 0.006 });
    for (let i = 0; i < 4; i++) { const x = S.x0 + 0.31 + i * 0.36, k = (i + j * 3) % 6, z = z0 + 0.23, Y = y + 0.018;
      if (k === 0) b.box(0.31, 0.3, 0.28, '#c99a63', x, Y + 0.15, z, { r: 0.01 }).box(0.31, 0.012, 0.05, '#e8d3a8', x, Y + 0.302, z, { r: 0.002 }).box(0.16, 0.1, 0.006, '#fff3dc', x, Y + 0.16, z + 0.142, { r: 0.002 });
      else if (k === 1) for (let n = 0; n < 12; n++) b.pill(0.007, 0.21, n % 3 ? '#e2bd84' : '#c99a63', x - 0.1 + (n % 6) * 0.04, Y + 0.13, z + (n > 5 ? 0.05 : -0.04), { rz: (n % 3 - 1) * 0.03 }).box(0.26, 0.045, 0.16, '#b9483c', x, Y + 0.1, z, { r: 0.02 }); // chopsticks
      else if (k === 2) for (let m = 0; m < 2; m++) for (let n = 0; n < 9; n++) b.tube(0.066, 0.05, 0.03, '#f7f1e3', x - 0.08 + m * 0.16, Y + 0.02 + n * 0.031, z);
      else if (k === 3) for (let n = 0; n < 7; n++) b.box(0.29, 0.034, 0.24, n % 2 ? '#a87a48' : '#c99a63', x, Y + 0.02 + n * 0.037, z, { r: 0.003, ry: (n % 3 - 1) * 0.03 }); // flat paper bags
      else if (k === 4) for (let n = 0; n < 4; n++) b.box(0.26, 0.062, 0.21, ['#2f2a33', '#3d3743'][n % 2], x, Y + 0.035 + n * 0.066, z, { r: 0.015 }).box(0.265, 0.014, 0.215, '#dfe9e7', x, Y + 0.063 + n * 0.066, z, { r: 0.004 });
      else for (let n = 0; n < 3; n++) b.tube(0.058, 0.058, 0.25, '#fbf6ea', x - 0.11 + n * 0.11, Y + 0.125, z).tube(0.02, 0.02, 0.252, '#b9854f', x - 0.11 + n * 0.11, Y + 0.126, z); } }
  for (const s of [-1, 1]) b.box(0.05, 1.95, 0.36, C.oakDark, sx + s * (sw / 2 - 0.06), 0.97, z0 + 0.22, { r: 0.008 });
  for (const [x, z, s, y, r] of [[6.02, -1.2, 0.42, 0, 0.1], [6.04, -1.22, 0.34, 0.42, -0.15], [5.6, -1.13, 0.3, 0, 0.3]]) b.box(s, s, s * 0.9, y ? '#d3a769' : '#c08f58', x, y + s / 2, z, { r: 0.012, ry: r }).box(s, 0.012, 0.06, '#e8d3a8', x, y + s, z, { r: 0.002, ry: r });
  b.tube(0.012, 0.012, 1.2, C.oak, 4.98, 0.75, -1.1, { rx: 0.15 }).box(0.26, 0.2, 0.06, '#dba63f', 4.98, 0.12, -1.0, { rx: 0.15 });

  // By the door: umbrellas, a crate of empties, a plant somebody keeps forgetting.
  pot(-4.36, 0, 2.7, 1.1, '#5f8a52'); b.tube(0.1, 0.08, 0.42, '#54779c', -2.98, 0.21, 2.72); for (let i = 0; i < 3; i++) b.pill(0.02, 0.5, ['#b9483c', '#35323b', '#dba63f'][i], -3.01 + i * 0.03, 0.46, 2.7, { rz: (i - 1) * 0.12 });

  // One long bench seat, the length of the wall, with a patched cushion.
  const N0 = BENCH.x0, N1 = BENCH.x1, NW = N1 - N0, nn = 8;
  b.box(NW, 0.36, 0.46, '#7d5238', (N0 + N1) / 2, 0.18, 2.61).box(NW + 0.04, 0.05, 0.54, C.oak, (N0 + N1) / 2, 0.385, 2.59, { r: 0.015 }).box(NW + 0.04, 0.5, 0.07, '#8f5d3a', (N0 + N1) / 2, 0.62, 2.88, { r: 0.015 }).box(NW + 0.08, 0.05, 0.11, C.oak, (N0 + N1) / 2, 0.885, 2.88, { r: 0.015 });
  for (let i = 0; i < nn; i++) { const w = NW / nn, x = N0 + (i + 0.5) * w; b.box(w - 0.012, 0.09, 0.48, i === 5 ? '#8f4a3c' : '#a8493c', x, 0.445, 2.58, { r: 0.035 }).box(w - 0.012, 0.33, 0.08, i === 2 ? '#8f4a3c' : '#a8493c', x, 0.68, 2.83, { r: 0.035 }); for (const s of [-1, 1]) b.ball(0.013, '#7a3128', x + s * w * 0.22, 0.7, 2.79, { sz: 0.5 }); }
  b.box(0.17, 0.004, 0.13, '#54779c', N0 + 5.3 * NW / nn, 0.4915, 2.55, { ry: 0.3, r: 0.001 });
  for (const [x, c, r] of [[-2.45, '#dba63f', 0.2], [2.55, '#54779c', -0.25], [4.3, '#6f9a7c', 0.15]]) b.box(0.3, 0.3, 0.1, c, x, 0.63, 2.74, { r: 0.05, rx: 0.2, rz: r });

  // Small tables along it, close together, each with one chair on the outside.
  TABLES.forEach((t, i) => {
    const c = ['#b9483c', '#54779c', '#6f9a7c'][i % 3], z = t.z, wood = ['#c08a55', '#b57d4a', '#c79460'][i % 3];
    b.box(0.68, 0.045, 0.6, wood, t.x, 0.752, z, { r: 0.02 }).box(0.56, 0.06, 0.48, '#8f5d3a', t.x, 0.7, z, { r: 0.01 }).tube(0.035, 0.035, 0.66, C.charcoal, t.x, 0.35, z).tube(0.05, 0.22, 0.035, C.charcoal, t.x, 0.03, z);
    const q = t.x + 0.27; b.tube(0.02, 0.026, 0.08, '#5a2f2a', q, 0.815, z - 0.07).tube(0.011, 0.014, 0.022, C.red, q, 0.864, z - 0.07).tube(0.035, 0.03, 0.09, c, q, 0.82, z + 0.05); for (let k = 0; k < 6; k++) b.pill(0.0045, 0.13, k % 2 ? C.oak : C.oakDark, q - 0.02 + k * 0.008, 0.9, z + 0.05, { rz: (2.5 - k) * 0.09 });
    b.box(0.07, 0.055, 0.05, '#e9efe6', q, 0.803, z - 0.19, { r: 0.008 }).box(0.055, 0.03, 0.03, '#fffaf0', q, 0.84, z - 0.19, { r: 0.004 });
    const s = t.seats[0]; chair(b, s.x, s.z, s.rot, ['#a87048', '#8f5d3a', '#6b7f78', '#9b6540', '#b58450'][i], c);
  });
  const solid = b.mesh({ mat: paint }); shop.add(solid);

  // Fish lamps over the back bench, clear of anybody's face.
  const lamps = new THREE.Group(); shop.add(lamps);
  const fish = new Build();
  fish.ball(0.24, '#ffd58f', 0, 0, 0, { sx: 1.5, sy: 0.85, sz: 0.8 }).add(new THREE.ConeGeometry(0.18, 0.3, 4), '#ffc570', -0.46, 0, 0, { rz: -Math.PI / 2, sz: 0.35 });
  const ribs = new Build();
  for (let i = -3; i <= 3; i++) ribs.ring(0.245 * Math.sqrt(1 - (i * 0.14) ** 2) * 0.9, 0.008, '#b98450', i * 0.1, 0, 0, { ry: Math.PI / 2, sy: 0.95 });
  ribs.ball(0.032, C.black, 0.25, 0.055, 0.13).tube(0.006, 0.006, 0.5, C.black, 0, 0.42, 0);
  const fg = fish.geometry(), rg = ribs.geometry(); lamps.userData.fish = [];
  [-2.0, -0.35, 2.2, 3.85].forEach((x, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(fg, glow), new THREE.Mesh(rg, toon)); g.position.set(x, 2.45, z0 + 0.5); g.scale.setScalar(0.8); g.rotation.y = i % 2 ? 0.3 : -0.25; lamps.add(g); lamps.userData.fish.push(g); });

  // Red banner by the door, chalk menu on the back wall.
  const moon = (g, x, y, r) => { g.fillStyle = '#ffe3a3'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#b9483c'; g.beginPath(); g.arc(x + r * 0.45, y - r * 0.2, r * 0.85, 0, 7); g.fill(); };
  shop.add(plane(1.2, 0.92, textTexture(512, 392, (g, w, h) => { g.fillStyle = '#b9483c'; g.fillRect(0, 0, w, h); moon(g, w / 2, h * 0.42, 100); g.strokeStyle = '#ffe3a3'; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#ffe3a3'; g.font = '700 46px Georgia, serif'; g.textAlign = 'center'; g.fillText('HALF MOON', w / 2, h - 46); }), x0 + 0.02, 1.9, -1.35, Math.PI / 2));
  shop.add(plane(1.36, 0.9, textTexture(816, 540, (g, w, h) => {
    g.fillStyle = '#3c4a44'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c08a55'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26);
    g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.font = 'italic 700 66px Georgia, serif'; g.fillText(name, w / 2, 110); g.font = '500 42px Georgia, serif'; g.textAlign = 'left';
    [['Salmon roll', 15], ['Dragon roll', 19], ['Poke bowl', 18], ['Katsu', 18], ['Udon', 17], ['Gyoza', 11]].forEach(([n, p], i) => { const x = 60 + (i % 2) * 360, y = 215 + Math.floor(i / 2) * 105; g.fillText(n, x, y); g.fillText(String(p), x + 262, y); });
  }), 0.95, 2.45, z0 + 0.2));

  // Things that turn up because of what happened today.
  const fl = new Build(), petals = ['#d9604c', '#f2d27a', '#fbf4e4', '#d08a8f', '#8e6f9c'];
  [[-3.24, 0.12], [0.78, 0.2], [2.85, 0.18]].forEach(([x, z], j) => { fl.tube(0.09, 0.07, 0.2, j % 2 ? '#54779c' : '#c9d3d3', x, T + 0.1, CZ + z); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.032 * Math.sqrt(i), y = T + 0.42 - r * 0.6 + (i % 3) * 0.03; fl.pill(0.005, 0.16, '#5f8a52', x + Math.cos(a) * r * 0.6, y - 0.11, CZ + z + Math.sin(a) * r * 0.6, { rz: -Math.cos(a) * r * 2, rx: Math.sin(a) * r * 2 }); const c = petals[(i + j) % 5], fx = x + Math.cos(a) * r, fz = CZ + z + Math.sin(a) * r; for (let k = 0; k < 5; k++) fl.ball(0.019, c, fx + Math.cos(k * 1.257) * 0.021, y, fz + Math.sin(k * 1.257) * 0.021, { sy: 0.55 }); fl.ball(0.012, '#dba63f', fx, y + 0.008, fz); } });
  const flowers = fl.mesh(); flowers.visible = false; shop.add(flowers);
  const photo = plane(0.46, 0.34, textTexture(368, 272, (g, w, h) => { g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a57a'; g.fillRect(20, 20, w - 40, h - 60); g.fillStyle = '#9b7450'; g.fillRect(60, 60, 250, 150); g.fillStyle = '#6b4a38'; g.fillRect(60, 60, 250, 34); g.fillStyle = '#f3dfae'; g.fillRect(86, 110, 90, 60); g.fillStyle = '#5a3a2c'; for (const x of [205, 245]) { g.beginPath(); g.arc(x, 128, 17, 0, 7); g.fill(); g.fillRect(x - 15, 140, 30, 72); } g.font = 'italic 30px Georgia, serif'; g.textAlign = 'center'; g.fillText('1987', w / 2, h - 12); }), -0.72, 1.45, z0 + 0.2); photo.visible = false; shop.add(photo);
  const decor = { flowers, photo };

  // Street behind the windows.
  let o = new Build();
  o.box(70, 0.3, 14, '#747a85', 0, -0.95, -10.5, { r: 0 });
  o.box(40, 0.3, 2.4, '#c9bfb2', 4, -0.25, -6.4, { r: 0.05 });
  for (let i = 0; i < 12; i++) o.box(1.5, 0.02, 0.14, '#f2ead6', -24 + i * 4, -0.78, -9.1, { r: 0 });
  o.box(70, 0.3, 2, '#c9bfb2', 0, -0.7, -11.6, { r: 0.05 });
  const tree = (x, z, s) => { o.tube(0.1 * s, 0.17 * s, 2 * s, '#8a6248', x, 0.8 * s, z); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i / 25) * 1.7, r = Math.sqrt(1 - y * y * 0.8) * 0.72; o.ball((0.4 + (i % 3) * 0.07) * s, ['#7ba05a', '#6a9150', '#8fb268'][i % 3], x + Math.cos(a) * r * s, (2.35 + y * 0.62) * s, z + Math.sin(a) * r * s, { sy: 0.8 }); } };
  tree(-3.6, -6.6, 0.85); tree(2.9, -6.7, 0.8); tree(-10.6, -6.2, 1.1); tree(9.4, -6.4, 1.0);
  // A terrace of plaster houses with tiled roofs, shutters and window boxes.
  const cols = ['#eddcbc', '#e6c49a', '#dfe0cc', '#ecd0bd', '#f2e6cf', '#d9c3a4'], shut = ['#5f8a86', '#7a8f5f', '#b9664a', '#54779c'];
  for (let i = 0; i < 11; i++) {
    const h = 5 + (i * 7 % 3) * 0.7, x = -26 + i * 5.2, f = -12.6, sc = shut[i % 4]; o.box(5.1, h, 2, cols[i % 6], x, h / 2 - 0.6, f - 1, { r: 0.04 });
    o.box(5.3, 0.14, 1.7, '#b8674a', x, h - 0.35, f - 0.35, { rx: 0.62, r: 0.02 }); for (let k = 0; k < 15; k++) o.tube(0.075, 0.075, 1.72, k % 2 ? '#c4714f' : '#ad5d42', x - 2.5 + k * 0.357, h - 0.29, f - 0.33, { rx: Math.PI / 2 + 0.62 }); o.box(0.5, 1.1, 0.5, '#c98f72', x + 1.5, h + 0.5, f - 0.9);
    for (let k = 0; k < 9; k++) o.box(0.5, 0.05, 0.95, k % 2 ? '#fbf4e4' : ['#b9483c', '#54779c', '#6f9a7c'][i % 3], x - 2.04 + k * 0.51, 1.78, f + 0.45, { rx: 0.32, r: 0.01 });
    o.box(3.0, 1.35, 0.1, '#6b4a3a', x - 0.6, 0.45, f + 0.02).box(2.84, 1.2, 0.12, '#ffe3a8', x - 0.6, 0.45, f + 0.03).box(0.06, 1.2, 0.14, '#6b4a3a', x - 0.6, 0.45, f + 0.04).box(0.9, 1.75, 0.1, sc, x + 1.6, 0.27, f + 0.02).box(0.6, 0.6, 0.12, '#ffe9b8', x + 1.6, 0.75, f + 0.03).ball(0.04, '#e2c063', x + 1.92, 0.2, f + 0.1);
    for (const dx of [-1.5, 0, 1.5]) { o.box(0.72, 1.05, 0.1, '#fbf4e4', x + dx, 3.1, f + 0.02).box(0.6, 0.93, 0.12, '#a9c4cc', x + dx, 3.1, f + 0.03).box(0.05, 0.93, 0.14, '#fbf4e4', x + dx, 3.1, f + 0.04).box(0.6, 0.05, 0.14, '#fbf4e4', x + dx, 3.2, f + 0.04); for (const q of [-1, 1]) o.box(0.3, 1.08, 0.08, sc, x + dx + q * 0.53, 3.1, f + 0.05, { r: 0.015 }); o.box(0.8, 0.16, 0.22, '#8f5d3a', x + dx, 2.5, f + 0.15); for (let k = 0; k < 6; k++) o.ball(0.09, k % 2 ? '#6f9a5c' : ['#d9604c', '#d08a8f', '#f2d27a'][i % 3], x + dx - 0.32 + k * 0.128, 2.63, f + 0.18); }
  }

  const back = o.mesh({ mat: paint }); back.position.z = 2; shop.add(back); // the street starts at the back wall

  // The shop sits in a takeaway tray: lacquer floor, plastic grass, giant garnish.
  const g = new Build();
  g.box(60, 0.3, 18.4, '#3b2f3b', 0, -0.76, z1 + 0.25 + 5.2, { r: 0 }).box(9, 0.3, 9, '#c9bfb2', x0 - 4.7, -0.17, -1.3, { r: 0.05 }).box(12, 0.3, 9, '#c9bfb2', x1 + 6.2, -0.4, -1.3, { r: 0.05 });
  // down the side: bins, crates and somebody's milk
  for (const [x, c] of [[5.25, '#4f7a5a'], [5.95, '#4a5670']]) g.box(0.5, 0.8, 0.5, c, x, 0.17, -0.35, { r: 0.06 }).box(0.56, 0.07, 0.58, tint(c, -0.15), x, 0.6, -0.34, { r: 0.03 }).box(0.3, 0.05, 0.05, tint(c, 0.2), x, 0.5, -0.07);
  for (let i = 0; i < 3; i++) { g.box(0.52, 0.24, 0.38, ['#54779c', '#b9483c', '#54779c'][i], 5.3, -0.12 + i * 0.25, 0.55, { r: 0.02, ry: i * 0.08 }); }
  // delivery scooter
  g.box(0.9, 0.3, 0.3, '#2f9e6e', -7.6, 0.45, -1.6, { r: 0.1 }).box(0.5, 0.45, 0.45, '#2f9e6e', -7.95, 0.85, -1.6).tube(0.2, 0.2, 0.12, C.black, -8.05, 0.2, -1.6, { rx: Math.PI / 2 }).tube(0.2, 0.2, 0.12, C.black, -7.15, 0.2, -1.6, { rx: Math.PI / 2 }).tube(0.03, 0.03, 0.7, C.black, -7.2, 0.7, -1.6, { rz: 0.25 });
  shop.add(g.mesh({ mat: paint }));
  o = new Build(); // garnish, modelled big and set down smaller
  for (let i = 0; i < 40; i++) o.ball(0.035, '#d9a85a', -19 + ((i * 37) % 97) * 0.4, -0.61, 5.6 + ((i * 53) % 31) * 0.12, { sy: 0.2 });
  const grass = (x0, x1, z) => { for (let x = x0, i = 0; x < x1; x += 0.36, i++) { const h = [1.0, 0.72, 0.86, 0.62][i % 4]; o.add(new THREE.ConeGeometry(0.23, h, 4), i % 2 ? '#5fae5b' : '#4f9b50', x, -0.6 + h / 2, z, { sz: 0.25 }); } };
  grass(-11.2, -5.2, 5.3); grass(4.0, 11.3, 5.3);
  const nigiri = (x, z, ry, top, stripe) => { o.box(2.3, 0.75, 1.15, '#fffaf0', x, -0.2, z, { ry, r: 0.34 }).box(2.65, 0.34, 1.3, top, x, 0.25, z, { ry, r: 0.16 }); for (let i = -2; i <= 2; i++) o.box(0.07, 0.03, 1.1, stripe, x + Math.cos(ry) * i * 0.45, 0.42, z - Math.sin(ry) * i * 0.45, { ry: ry + 0.45, r: 0.01 }); };
  nigiri(-7.9, 6.9, 0.25, '#f58a5b', '#ffd2b5'); nigiri(-4.6, 7.0, 0.1, '#e4525a', '#f59aa0');
  o.ball(0.62, '#a8cc6c', -1.9, -0.35, 6.7, { sy: 0.6 }).ball(0.4, '#b7d87c', -1.7, -0.05, 6.75, { sy: 0.7 }); // wasabi
  for (let i = 0; i < 6; i++) o.ball(0.5, i % 2 ? '#f7b8b0' : '#f9cbbd', -0.1 + i * 0.27, -0.35 + (i % 3) * 0.1, 6.8 + Math.sin(i * 2) * 0.2, { sy: 0.16, rz: 0.5 - i * 0.2, rx: 0.4 }); // ginger
  // soy sauce fish
  o.ball(0.62, '#5a2f2a', 3.9, -0.1, 6.8, { sx: 1.75, sy: 0.72 }).add(new THREE.ConeGeometry(0.55, 0.7, 4), '#7a4636', 2.65, -0.1, 6.8, { rz: -Math.PI / 2, sz: 0.4 }).tube(0.2, 0.2, 0.34, '#cf4037', 5.08, -0.1, 6.8, { rz: Math.PI / 2 }).ball(0.08, '#fff', 4.55, 0.12, 7.13);
  for (const [i, x] of [6.9, 8.3, 9.7].entries()) { o.tube(0.66, 0.66, 0.85, '#2f3d36', x, -0.18, 6.9 + (i % 2) * 0.2).tube(0.57, 0.57, 0.88, '#fffaf0', x, -0.18, 6.9 + (i % 2) * 0.2).tube(0.27, 0.27, 0.9, ['#f58a5b', '#8cbf5a', '#e4525a'][i], x, -0.17, 6.9 + (i % 2) * 0.2); }
  const garnish = o.mesh({ mat: paint }); garnish.scale.setScalar(0.62); garnish.position.set(0.6, -0.235, 0.15); shop.add(garnish);

  const cars = ['#d9604c', '#f2c14e', '#5f8fbf', '#7cc08a'].map((c, i) => {
    const k = new Build(); k.box(2.4, 0.6, 1.1, c, 0, 0.35, 0, { r: 0.2 }).box(1.4, 0.55, 1.0, '#e8f1f4', -0.1, 0.85, 0, { r: 0.18 });
    for (const [x, z] of [[-0.75, 0.55], [0.75, 0.55]]) k.tube(0.24, 0.24, 0.1, '#35323b', x, 0.1, z, { rx: Math.PI / 2 });
    const m = k.mesh({ cast: false }); m.position.set(-20 + i * 12, -0.72, i % 2 ? -8.0 : -6.2); m.userData.v = (i % 2 ? 1 : -1) * (2.6 + i * 0.5); if (i % 2) m.rotation.y = 0; shop.add(m); return m;
  });

  // Lucky cat on the counter: its mood is the luck counter.
  const cat = new THREE.Group(); cat.position.set(CAT.x, COUNTER.top, CAT.z); shop.add(cat);
  const cb = new Build();
  cb.ball(0.24, '#fffaf0', 0, 0.22, 0, { sy: 0.95 }).ball(0.2, '#fffaf0', 0, 0.56, 0, { sx: 1.1 }).add(new THREE.ConeGeometry(0.075, 0.13, 4), '#e98a8a', -0.12, 0.76, 0).add(new THREE.ConeGeometry(0.075, 0.13, 4), '#e98a8a', 0.12, 0.76, 0);
  cb.ring(0.15, 0.03, C.red, 0, 0.4, 0, { rx: Math.PI / 2 }).ball(0.05, '#f2c14e', 0, 0.37, 0.16).ball(0.025, C.black, -0.08, 0.58, 0.18).ball(0.025, C.black, 0.08, 0.58, 0.18).ball(0.02, '#e98a8a', 0, 0.53, 0.2).box(0.12, 0.17, 0.05, '#f2c14e', -0.05, 0.2, 0.23);
  const catBody = cb.mesh({ outline: true }); cat.add(catBody);
  const paw = new Build().pill(0.055, 0.2, '#fffaf0', 0, 0.12, 0).ball(0.075, '#fffaf0', 0, 0.26, 0).mesh({ outline: true }); paw.position.set(0.2, 0.42, 0.02); cat.add(paw);
  cat.rotation.y = 0.25; cat.scale.setScalar(CAT_SCALE);
  const halo = new THREE.PointLight('#ffd070', 0, 5, 1.6); halo.position.y = 0.8; cat.add(halo);

  return { shop, lamps, cars, cat, paw, halo, decor };
}

export const CAT_SCALE = 0.46;
function chair(b, x, z, rot, color, cushion) { // ladder-back
  const s = Math.sin(rot), c = Math.cos(rot), p = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  b.box(0.42, 0.045, 0.42, color, x, 0.415, z, { ry: rot, r: 0.015 }).box(0.37, 0.05, 0.37, cushion, x, 0.455, z, { ry: rot, r: 0.022 });
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const [lx, lz] = p(dx, dz), back = dz < 0; b.tube(0.018, 0.015, back ? 0.98 : 0.41, color, lx, back ? 0.49 : 0.205, lz); }
  for (const y of [0.62, 0.77, 0.92]) { const [bx, bz] = p(0, -0.18); b.box(0.35, y > 0.9 ? 0.09 : 0.05, 0.02, color, bx, y, bz, { ry: rot, r: 0.008 }); }
  for (const dz of [-0.18, 0.18]) { const [bx, bz] = p(0, dz); b.box(0.35, 0.02, 0.02, color, bx, 0.17, bz, { ry: rot, r: 0.006 }); }
}

// Food that appears on tables and the pass.
const cache = {};
export function dish(kind) {
  if (!cache[kind]) {
    const b = new Build();
    const roll = (n, a, bcol) => { for (let i = 0; i < n; i++) { const x = -0.17 + (i % 3) * 0.17, z = -0.07 + Math.floor(i / 3) * 0.16; b.tube(0.075, 0.075, 0.1, '#33443a', x, 0.09, z).tube(0.062, 0.062, 0.105, '#fffdf4', x, 0.092, z).tube(0.03, 0.03, 0.11, i % 2 ? a : bcol, x, 0.094, z); } };
    if (kind === 'bag') b.box(0.3, 0.36, 0.2, '#c99a63', 0, 0.18, 0).ring(0.07, 0.014, '#9b6d3c', 0, 0.38, 0).ball(0.06, '#cf4037', 0, 0.2, 0.09, { sz: 0.3 });
    else if (kind === 'box') { b.box(0.42, 0.3, 0.32, '#c99a63', 0, 0.15, 0, { r: 0.012 }).box(0.42, 0.012, 0.06, '#e8d3a8', 0, 0.302, 0, { r: 0.002 }); for (let i = 0; i < 10; i++) b.pill(0.007, 0.2, i % 3 ? '#e2bd84' : '#b98450', -0.12 + (i % 5) * 0.03, 0.37, -0.06 + (i > 4 ? 0.04 : 0), { rz: (i % 3 - 1) * 0.09 }); b.box(0.16, 0.14, 0.12, '#fbf4e4', 0.1, 0.36, 0, { r: 0.01 }); }
    else if (kind === 'crate') { b.box(0.46, 0.14, 0.32, '#54779c', 0, 0.07, 0, { r: 0.015 }).box(0.42, 0.02, 0.28, '#eaf3f4', 0, 0.14, 0, { r: 0.004 }); for (let i = 0; i < 3; i++) b.box(0.11, 0.06, 0.2, ['#f0854f', '#d9484c', '#f6c7b2'][i], -0.14 + i * 0.12, 0.175, 0, { r: 0.022 }); for (let i = 0; i < 4; i++) b.pill(0.022, 0.16, '#6f9a5c', 0.18, 0.17 + (i % 2) * 0.03, -0.07 + i * 0.045, { rz: 1.4 }); }
    else if (kind === 'dishes') { for (let i = 0; i < 4; i++) b.tube(0.22 - i * 0.012, 0.15, 0.05, i % 2 ? '#41587a' : '#f4efe2', 0.02 * (i % 2), 0.04 + i * 0.055, 0); }
    else if (kind === 'empty') b.tube(0.24, 0.17, 0.04, '#e8e0cf', 0, 0.03, 0).ball(0.03, '#7a4636', 0.06, 0.06, 0.03).ball(0.02, '#8cbf5a', -0.07, 0.06, 0);
    else if (kind === 'knife') b.box(0.05, 0.03, 0.55, '#eef2f4', 0, 0, 0.3, { r: 0.01 }).box(0.06, 0.05, 0.22, '#5a2f2a', 0, 0, -0.05);
    else if (['poke', 'udon'].includes(kind)) { b.tube(0.26, 0.15, 0.17, '#41587a', 0, 0.09, 0).tube(0.23, 0.23, 0.03, kind === 'udon' ? '#e8b96b' : '#fffdf4', 0, 0.17, 0); const c = kind === 'udon' ? ['#fff3d2', '#8cbf5a', '#fff3d2', '#f58a5b'] : ['#f58a5b', '#8cbf5a', '#f2d064', '#d8434a']; c.forEach((k, i) => b.ball(0.075, k, Math.cos(i * 1.57) * 0.1, 0.2, Math.sin(i * 1.57) * 0.1, { sy: 0.6 })); }
    else {
      b.box(0.62, 0.04, 0.42, kind === 'katsu' || kind === 'gyoza' ? '#f4efe2' : '#35323b', 0, 0.025, 0, { r: 0.018 });
      if (kind === 'salmon') roll(6, '#f58a5b', '#f58a5b'); if (kind === 'cali') roll(6, '#f58a5b', '#8cbf5a');
      if (kind === 'dragon') { for (let i = 0; i < 6; i++) b.ball(0.085, i % 2 ? '#8cbf5a' : '#a7cf6d', -0.22 + i * 0.088, 0.1, Math.sin(i) * 0.05); b.ball(0.05, '#f58a5b', 0.28, 0.11, 0); }
      if (kind === 'katsu') { for (let i = 0; i < 4; i++) b.box(0.08, 0.08, 0.26, '#d08a3e', -0.05 + i * 0.09, 0.09, 0); b.ball(0.11, '#fffdf4', -0.2, 0.08, 0); }
      if (kind === 'gyoza') for (let i = 0; i < 4; i++) b.ball(0.08, '#efcf94', -0.2 + i * 0.13, 0.08, 0, { sz: 1.6, sy: 0.8 });
      if (kind === 'tempura') for (let i = 0; i < 4; i++) { b.pill(0.045, 0.2, '#eebb5d', -0.18 + i * 0.12, 0.1, 0, { rx: 1.4 }); b.ball(0.03, '#e8643f', -0.18 + i * 0.12, 0.12, 0.17); }
    }
    cache[kind] = b.geometry();
  }
  const m = new THREE.Mesh(cache[kind], toon); m.castShadow = true; return m;
}
