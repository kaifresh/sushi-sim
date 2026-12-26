import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Two flat tones with a soft edge between them: painted-cel shading.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const N = 128, tones = new Uint8Array(N);
for (let i = 0; i < N; i++) { const x = i / (N - 1); tones[i] = 118 + 104 * smooth(0.5, 0.58, x) + 33 * smooth(0.72, 0.9, x); }
const ramp = new THREE.DataTexture(tones, N, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
export { ramp };
export const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
export const cloth = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide });
export const mist = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

// The set: same shading, plus gouache-like brush mottling fixed to the world.
export const paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
paint.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
float wash = n3(vW * 1.3) * 0.5 + n3(vW * vec3(3.0, 9.0, 9.0) + 7.0) * 0.32 + n3(vW * vec3(9.0, 42.0, 42.0)) * 0.18;
diffuseColor.rgb *= mix(vec3(0.86, 0.85, 0.90), vec3(1.09, 1.075, 1.03), wash);`);
};

// Ink lines take a darker shade of whatever they surround, and stay about the
// same thickness on screen whether the camera is near or far.
export const ink = new THREE.MeshBasicMaterial({ color: '#7a5148', vertexColors: true, side: THREE.BackSide });
ink.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `float inkD = length((modelViewMatrix * vec4(position, 1.0)).xyz);
vec3 transformed = position + normal * clamp(inkD * 0.0007, 0.0018, 0.009);`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = min(diffuseColor.rgb, vec3(0.16)) ;');
};

// Collects coloured primitives and bakes them into one mesh.
// Detail follows size: a cherry tomato does not need a melon's triangles.
const round = (r) => Math.max(8, Math.min(32, Math.round(7 + Math.sqrt(Math.abs(r)) * 34)));
export class Build {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.clearGroups?.();
    this.parts.push(g); return this;
  }
  box(w, h, d, color, x, y, z, o = {}) { return this.add(o.r === 0 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 0.5 ? 2 : 1, Math.min(o.r ?? 0.05, w / 2.1, h / 2.1, d / 2.1)), color, x, y, z, o); }
  ball(r, color, x, y, z, o) { return this.add(new THREE.SphereGeometry(r, round(r), Math.round(round(r) * 0.66)), color, x, y, z, o); }
  tube(r0, r1, h, color, x, y, z, o) { return this.add(new THREE.CylinderGeometry(r0, r1, h, round(Math.max(r0, r1))), color, x, y, z, o); }
  pill(r, h, color, x, y, z, o) { return this.add(new THREE.CapsuleGeometry(r, h, Math.round(round(r) / 4), round(r)), color, x, y, z, o); }
  ring(r, t, color, x, y, z, o) { return this.add(new THREE.TorusGeometry(r, t, Math.max(6, round(t) - 4), round(r) + 8), color, x, y, z, o); }
  wire(points, r, color) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 22, r, 8), color); }
  geometry() { return mergeVertices(mergeGeometries(this.parts), 1e-3); }
  mesh({ mat = toon, cast = true, receive = true, outline = false } = {}) {
    const geo = this.geometry(), m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = receive;
    if (outline) { const o = new THREE.Mesh(geo, ink); o.userData.ink = true; m.add(o); }
    return m;
  }
}
export { THREE };
