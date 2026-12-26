import { THREE } from './view/kit.js';
import { CAT_SCALE, buildShop } from './view/shop.js';
import { Animal, Person, isAnimal } from './view/people.js';
import { Fx } from './view/fx.js';
import { Sim, newStory } from './sim/sim.js';
import { EVENTS } from './sim/scenarios.js';
import { DAY, SHOP_NAME, STORY_DAYS } from './sim/config.js';
import { BENCH, CAT, COUNTER, TABLES } from './sim/layout.js';
import { body } from './sim/crowd.js';

const q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const KEY = 'half-moon-sushi';
let speed = +(q.get('speed') ?? 1);

// ---- renderer, lights, camera ------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas: $('stage'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe3ee');
const hemi = new THREE.HemisphereLight('#fff4e2', '#b9a0a8', 1.5), sun = new THREE.DirectionalLight('#fff0d6', 2.1);
sun.position.set(-7, 15, 9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun.target);
const warm = [[-3, -0.6], [0.4, 0.2], [3.4, -0.6]].map(([x, z]) => { const l = new THREE.PointLight('#ffb866', 0, 8, 1.3); l.position.set(x, 3.0, z); scene.add(l); return l; });
scene.add(hemi, sun);
const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 120);
const world = buildShop(scene, SHOP_NAME);
let fit = 40;
// Where the camera is: what it looks at, how far away, how high, how far round.
const cam = { x: 0.75, y: 0.5, z: 0, dist: 28, el: 0.76, az: 0 };
let near = { close: 5, scene: 9 };
let quality = q.get('quality') ?? 'high';
function setQuality(v) {
  quality = v; const low = v === 'low';
  renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = !low; sun.castShadow = !low;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; if (o.userData.ink) o.visible = !low; });
  for (const p of people.values()) drop(p); people.clear(); resize();
}
const drop = (p) => { scene.remove(p.root); p.dispose(); };
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const t = Math.tan((camera.fov * Math.PI) / 360);
  fit = Math.max(5.95 / (t * camera.aspect) + 2.1, 3.7 / t); // whole shop and storeroom, wall to wall
  const narrow = Math.max(1, 1.15 / camera.aspect); near = { close: 1.12 / t * narrow, scene: 2.0 / t * narrow };
}
addEventListener('resize', resize);

// ---- story state ---------------------------------------------------------------
const people = new Map(), bubbles = new Map();
const at = (e) => people.get(e.id)?.root.position ?? e.pos; // where they are on screen
let sim, titleUntil = 0, endUntil = 0;
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } } };
const fx = new Fx(scene, (text, x, z) => float(text, x, z));
function begin(save) {
  store.set(save); fx.clear(); for (const p of people.values()) drop(p); people.clear();
  sim = window.sim = new Sim(save); sim.tableSpots = TABLES;
  titleUntil = 5.5; follow = null; shot = { until: time + WIDE }; card('title', `<div><h1>Day ${save.day}</h1><h2>${sim.chapter}</h2></div>`);
}
function card(cls, html) { $('card').className = `${cls} on`; $('card').innerHTML = html; }

// ---- input: two buttons ----------------------------------------------------------
let luckShown = 0;
function press(sign) {
  sim.press(sign); luckShown = 4;
  float(sign > 0 ? '🌤️' : '⛈️', CAT.x, CAT.z, true);
}
$('good').onclick = () => press(1); $('bad').onclick = () => press(-1);
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (['g', 'arrowright', '1'].includes(k)) press(1);
  else if (['b', 'arrowleft', '2'].includes(k)) press(-1);
  else if (k === 'h') { document.body.classList.toggle('testing'); }
  else if (k === 'd') $('debug').classList.toggle('on');
  else if (k === 'f') speed = speed === 1 ? 8 : 1;
  else if (k === 'n') begin(newStory());
  else if (k === 'tab') { e.preventDefault(); const list = sim.staff, i = list.findIndex((a) => a.id === follow?.id); follow = i + 1 < list.length ? { id: list[i + 1].id } : null; if (!follow) shot = { until: time + WIDE }; }
  else if (k === 'escape') { follow = null; shot = { until: time + WIDE }; }
});
// Click or tap somebody to stay with them; click empty space to let go.
$('stage').addEventListener('pointerdown', (e) => {
  let best = null, d = 70;
  for (const p of everyone()) { if (p.hidden) continue; const [x, y] = project(at(p).x, (people.get(p.id)?.height ?? 1) * (p.sitting ? 0.45 : 0.62), at(p).z), h = Math.hypot(x - e.clientX, y - e.clientY); if (h < d) { d = h; best = p; } }
  follow = best && best.id !== follow?.id ? { id: best.id } : null; if (!follow) shot = { until: time + WIDE };
});
if (!q.has('kiosk')) document.body.classList.add('testing');
const awake = () => navigator.wakeLock?.request('screen').catch(() => {});
awake(); document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && awake());

// ---- speech and icon bubbles --------------------------------------------------------
const v3 = new THREE.Vector3();
function project(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight]; }
function float(text, x, z, big) {
  const el = document.createElement('div'); el.textContent = text; $('bubbles').append(el);
  const [px, py] = project(x, big ? 2.6 : 1.9, z);
  Object.assign(el.style, { position: 'absolute', left: 0, top: 0, fontWeight: 900, fontSize: big ? '2.6rem' : '1.4rem', color: '#fff', textShadow: '0 0 .3rem #2b2430, 0 .1rem .1rem #2b2430' });
  el.animate([{ transform: `translate(${px}px,${py}px) translate(-50%,-50%)`, opacity: 1 }, { transform: `translate(${px}px,${py - 70}px) translate(-50%,-50%)`, opacity: 0 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => el.remove();
}
function drawBubbles(ents) {
  const seen = new Set();
  const show = (id, b, x, y, z) => {
    seen.add(id); let el = bubbles.get(id);
    if (!el) { el = document.createElement('div'); el.append(document.createElement('div')); $('bubbles').append(el); bubbles.set(id, el); }
    if (el.b !== b) { el.b = b; el.className = `bub ${b.kind}`; const n = document.createElement('div'); n.textContent = b.text; el.replaceChildren(n); el.half = n.offsetWidth / 2 + 8; }
    const [px, py] = project(x, y, z), off = px < -30 || px > innerWidth + 30 || py < -10 || py > innerHeight + 60; // they're out of shot
    el.style.visibility = off ? 'hidden' : ''; if (off) return;
    el.style.transform = `translate(${Math.max(el.half, Math.min(innerWidth - el.half, px)).toFixed(1)}px,${Math.max(54, py).toFixed(1)}px)`;
  };
  for (const e of ents) if (e.bubble && !e.hidden) show(e.id, e.bubble, at(e).x, (people.get(e.id)?.height ?? 1.7) - (e.sitting ? 0.34 : 0) + 0.16 + (e.fly ?? 0), at(e).z);
  for (const f of sim.floaters ?? []) show(f.host.id, f, f.host.pos.x, 1.7, f.host.pos.z);
  for (const [id, el] of bubbles) if (!seen.has(id)) { el.remove(); bubbles.delete(id); }
}

// ---- light through the day -----------------------------------------------------------
const SKY = [[0, '#f7d9b8', '#ffe2bd', 1.5, 1.25, 0.2], [0.13, '#bfe3ee', '#fff0d6', 2.2, 1.5, 0], [0.5, '#a9dbef', '#fff4e0', 2.3, 1.55, 0], [0.68, '#f4b98c', '#ffc58f', 1.8, 1.25, 7], [0.8, '#7a6796', '#c8a7d8', 0.8, 0.95, 16], [0.9, '#2d3558', '#8f9bd0', 0.5, 0.8, 20], [1, '#232a48', '#8f9bd0', 0.45, 0.75, 20]];
const cA = new THREE.Color(), cB = new THREE.Color();
function lightFor(x) {
  let i = SKY.findIndex(([k]) => k > x); if (i < 1) i = i === 0 ? 1 : SKY.length - 1;
  const a = SKY[i - 1], b = SKY[i], f = Math.min(1, (x - a[0]) / (b[0] - a[0]));
  const mix = (n) => a[n] + (b[n] - a[n]) * f, dark = sim.t < sim.dark, wet = sim.weather === 'rain' ? 0.8 : 1;
  scene.background.lerpColors(cA.set(a[1]), cB.set(b[1]), f); if (wet < 1) scene.background.lerp(cA.set('#7f8c99'), 0.55);
  sun.color.lerpColors(cA.set(a[2]), cB.set(b[2]), f);
  sun.intensity = mix(3) * wet * (dark ? 0.15 : 1); hemi.intensity = mix(4) * (dark ? 0.3 : 1); warm.forEach((l) => { l.intensity = dark ? 0 : mix(5) * 0.55; });
}
const rain = (() => { const n = 700, a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const o = i % 3 === 0, x = o ? -5.0 - Math.random() * 8 : -14 + Math.random() * 28, z = o ? -3 + Math.random() * 7 : -3.5 - Math.random() * 6.5, y = Math.random() * 9; a.set([x, y, z, x - 0.05, y + 0.4, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dcecf5', transparent: true, opacity: 0.95 })); m.frustumCulled = false; scene.add(m); return m; })();

// ---- frame --------------------------------------------------------------------------------
const clockText = (t) => { const m = Math.floor((9.5 + (t / DAY) * 12.5) * 60 / 5) * 5, h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; };
const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
let last = performance.now(), acc = 0, time = 0, slow = 0, frames = 0, newsShown = null;
const TICK = 1 / 30;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw); last = now; time += dt;
  if (raw < 0.2 && ++frames > 120) { slow += ((raw > 1 / 27 ? 1 : 0) - slow) * 0.01; if (slow > 0.7 && quality === 'high' && !q.has('quality')) setQuality('low'); }
  if (endUntil > 0) { endUntil -= dt; if (endUntil <= 0) begin(newStory()); }
  else {
    acc += dt * speed; let n = 0;
    while (acc >= TICK && n++ < 60) { acc -= TICK; remember(); sim.step(TICK); if (sim.over) { acc = 0; nextDay(); break; } }
  }
  between = Math.min(1, acc / TICK); render(dt);
}
// The simulation moves 30 times a second and the screen draws more often than
// that, so people are drawn part-way between where they were and where they are.
let between = 1;
function remember() { for (const e of everyone()) { const b = body(e); if (e.was) { e.was.x = b.x; e.was.z = b.z; } else e.was = b; } }
function place(e) { const b = body(e), w = e.was ?? b; e.view = { x: w.x + (b.x - w.x) * between, z: w.z + (b.z - w.z) * between }; }
function nextDay() {
  if (sim.finale) { endUntil = 40; store.set(newStory()); card('title', `<div><h2>Day ${STORY_DAYS}</h2><h1>${sim.finale.title}</h1><h2>${sim.finale.text}</h2></div>`); }
  else begin(sim.next);
}
const everyone = () => [...sim.staff, ...sim.extras, ...sim.critters, ...sim.groups.flatMap((g) => g.people)];

// ---- the director ---------------------------------------------------------------
// Alternates between the whole shop and one person at work, close enough to see
// their hands and face. Events and anyone you click on come first.
const WIDE = 13, CLOSE = 12;
let follow = null, shot = { until: 0 };
const held = { id: null, rate: 2.1 };
const interesting = (e) => {
  if (e.hidden || e.fly || e.scripted) return 0;
  if (e.isStaff) return e.talk ? 5 : e.state === 'work' ? ({ chop: 5, wok: 5, wash: 4, write: 3, mop: 4, fix: 4 }[e.anim] ?? 2) : e.state === 'help' ? 4 : 0.2;
  return e.group?.state === 'eating' ? 2 : e.sitting ? 0.7 : 0;
};
function direct() {
  const event = sim.focusOn && sim.t < sim.focusOn.until ? sim.focusOn : null, all = everyone();
  let who = follow && all.find((e) => e.id === follow.id);
  if (follow && !who) { follow = null; shot = { until: time + WIDE }; }
  if (!who && event) { shot = { until: time + 5 }; return { x: event.x, y: 0.95, z: event.z, dist: near.scene, el: 0.5, az: 0 }; }
  if (!who && time > shot.until) {
    if (shot.id || titleUntil > 0 || sim.gathering) shot = { until: time + WIDE };
    else {
      const list = all.map((e) => [e, interesting(e) * (e.id === shot.last ? 0.2 : 1) * (0.6 + Math.random())]).sort((a, b) => b[1] - a[1]);
      shot = list[0]?.[1] > 0.5 ? { id: list[0][0].id, last: list[0][0].id, until: time + CLOSE } : { until: time + 3 };
    }
    if (!shot.id) shot.last = direct.last; else direct.last = shot.id;
  }
  who ??= shot.id && all.find((e) => e.id === shot.id);
  if (!who || who.hidden) return { x: 0.75 + Math.sin(time * 0.07) * 0.12, y: 0.5, z: 0, dist: fit, el: 0.76, az: 0 };
  const h = people.get(who.id)?.height ?? 1.7, small = h < 1.2, p = at(who), bench = who.sitting && who.pos.z > BENCH.z - 0.2;
  // Bench seats face away from us, so come round inside the room, from whichever side has more of it.
  const az = bench ? (p.x > 0.5 ? -1.95 : 1.95) : who.talk ? 0 : Math.sin(who.rot) * 0.42;
  return { x: p.x, y: (who.sitting ? 0.98 : small ? h * 0.55 : h * (who.pos.z < COUNTER.z ? 0.75 : 0.66)) + (who.fly ?? 0), z: p.z + (who.sitting ? 0 : 0.12), dist: near.close * (small ? 0.75 : 1), el: bench ? 0.44 : 0.4, az };
}
function moveCamera(dt) {
  const to = direct(), on = follow?.id ?? shot.id ?? null;
  // Glide over to somebody, then hold on tighter so they stay in frame as they walk.
  if (on !== held.id) { held.id = on; held.rate = 2.1; } else if (on) held.rate += (7 - held.rate) * Math.min(1, dt * 0.8);
  for (const n in to) cam[n] += (to[n] - cam[n]) * (1 - Math.exp(-dt * (n === 'x' || n === 'z' ? held.rate : 2.1)));
  const c = Math.cos(cam.el) * cam.dist;
  camera.position.set(cam.x + Math.sin(cam.az) * c, cam.y + Math.sin(cam.el) * cam.dist, cam.z + Math.cos(cam.az) * c); camera.lookAt(cam.x, cam.y, cam.z);
  // Close shots get a tighter, sharper shadow map, moved in whole steps so edges hold still.
  const tight = cam.dist < 11, r = tight ? 5 : 11, x = tight ? Math.round(cam.x) : 0.5, z = tight ? Math.round(cam.z) : 0, sc = sun.shadow.camera;
  sun.target.position.set(x, 0, z); sun.position.set(x - 7, 15, z + 9);
  if (sc.right !== r) { Object.assign(sc, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 42 }); sc.updateProjectionMatrix(); }
}
function render(dt) {
  const ents = everyone(), alive = new Set();
  for (const e of ents) {
    alive.add(e.id); e.now = sim.t; place(e); let p = people.get(e.id);
    if (p && p.key !== JSON.stringify(e.look)) { drop(p); p = null; }
    if (!p) { p = isAnimal(e.look.type) ? new Animal(e.look, quality === 'high') : new Person(e.look, quality === 'high'); people.set(e.id, p); scene.add(p.root); }
    p.update(e, time, dt);
  }
  for (const [id, p] of people) if (!alive.has(id)) { drop(p); people.delete(id); }
  for (const f of sim.fx.splice(0)) fx.play(f);
  fx.update(dt, sim);

  moveCamera(dt);

  lightFor(sim.t / DAY);
  world.lamps.userData.fish.forEach((g, i) => { g.rotation.z = Math.sin(time * 0.9 + i) * 0.05; });
  for (const c of world.cars) { c.position.x += c.userData.v * dt; if (Math.abs(c.position.x) > 26) c.position.x = -Math.sign(c.userData.v) * 26; }
  rain.visible = sim.weather === 'rain'; rain.position.y = -((time * 14) % 3);
  const L = sim.luck.value; // the lucky cat shows the counter
  world.paw.rotation.x = Math.sin(time * (3 + L * 5)) * (L < -0.5 ? 0.08 : 0.45); world.halo.intensity = Math.max(0, L) * 9; world.cat.rotation.z = L < 0 ? Math.sin(time * 30) * 0.03 * -L : 0;
  if (sim.t < sim.catWink) world.cat.scale.setScalar(CAT_SCALE * (1 + Math.sin(time * 9) * 0.12)); else world.cat.scale.setScalar(CAT_SCALE);
  for (const k in world.decor) world.decor[k].visible = !!sim.decor[k];

  // Words on screen.
  setText($('clock').children[0], `Day ${sim.day}`); setText($('clock').children[1], clockText(sim.t));
  const a = sim.announcement, on = a && sim.t < a.until && titleUntil <= 0;
  if (on && newsShown !== a) { newsShown = a; $('news').textContent = `${a.icon} ${a.title}`; if (a.sub) { const s = document.createElement('small'); s.textContent = a.sub; $('news').append(s); } }
  $('news').classList.toggle('on', !!on);
  const c = sim.captionText, con = c && sim.t < c.until; if (con) setText($('caption'), c.text); $('caption').classList.toggle('on', !!con);
  if (endUntil <= 0) {
    if (titleUntil > 0) { titleUntil -= dt * speed; if (titleUntil <= 0) $('card').classList.remove('on'); }
    if (sim.summary && sim.t > DAY - 17 && !sim.shown) { sim.shown = true; card('receipt', receipt(sim.summary)); }
  }
  luckShown -= dt; const i = $('luck').firstChild; i.style.left = `${50 + Math.min(0, L) * 50}%`; i.style.width = `${Math.abs(L) * 50}%`; i.style.background = L < 0 ? '#8d86b8' : '#5cb58c';
  renderer.render(scene, camera);
  drawBubbles(ents);
  if ($('debug').classList.contains('on')) debug();
}
function receipt(s) {
  const row = (a, b, c = '') => `<p class="${c}"><span>${a}</span><b>${b}</b></p>`, face = s.mood > 0.25 ? '😊' : s.mood > 0 ? '🙂' : s.mood > -0.25 ? '😐' : '😞';
  return `<div><h3>Day ${s.day}</h3>${row('Fed', s.served)}${row('Gave up waiting', s.walkouts)}${row('Stars', s.rating.toFixed(1))}<hr>${s.notes.map((n) => `<p>${n}</p>`).join('')}<hr>${row(s.profit >= 0 ? 'Made' : 'Lost', `$${Math.abs(s.profit)}`, 'total')}${row('Family', face)}</div>`;
}
function debug() {
  const n = (x) => (x >= 0 ? ' ' : '') + x.toFixed(2);
  $('debug').textContent = [`t ${sim.t.toFixed(0)}/${DAY} ${sim.phase}  luck ${n(sim.luck.value)}  $${sim.money.toFixed(0)}  stars ${sim.rating.toFixed(2)}  rice ${sim.rice}  dishes ${sim.dishes}  draws ${renderer.info.render.calls}  ${quality}`, '',
    ...sim.staff.flatMap((a) => { const jobs = sim.tasks.filter((t) => !t.dead && (a.known.get(t.id)?.at ?? 1e9) <= sim.t && (a.prior.affinity[t.type] ?? 0) > 0.3).map((t) => t.type); return [`${a.name.padEnd(5)} mood${n(a.mood)} stress${n(a.stress)} energy${n(a.energy)}  ${a.temperament.label}`, `      goal: ${a.prior.goal}`, `      now: ${a.talk ? 'talking' : a.state} ${a.task?.type ?? ''}   queue: ${jobs.slice(0, 7).join(', ') || '-'}`]; }),
    '', ...Object.entries(sim.relations).map(([k, v]) => `${k.padEnd(10)} ${n(v)}`), '', ...sim.feed.slice(-6).map((f) => f.text)].join('\n');
}

// Testing hook: live through `sec` seconds now, drawing `fps` frames for each.
window.advance = (sec, fps = 10) => { for (let i = 0; i < sec * fps; i++) { between = 1; for (let k = 0; k < 30 / fps; k++) { remember(); sim.step(TICK); if (sim.over) { nextDay(); break; } } time += 1 / fps; render(1 / fps); } return [sim.day, sim.t]; };

window.play = (id) => { const e = EVENTS.find((x) => x.id === id); if (e.if && !e.if(sim)) return false; sim.announce(e.name, '', e.v > 0 ? '🌤️' : '⛈️'); e.run(sim); sim.happen(e.v, e.id); return true; };

// ?day=5 jumps ahead by quietly living through the days before it.
let save = q.has('new') || q.has('day') || q.has('seed') ? null : store.get();
if (!save?.relations) save = newStory(q.has('seed') ? +q.get('seed') : undefined);
if (q.has('day')) while (save.day < Math.min(STORY_DAYS, +q.get('day'))) { const s = new Sim(save); while (!s.over) { s.step(1 / 15); s.fx.length = 0; } save = s.next; }
resize(); setQuality(quality); begin(save);
if (q.has('t')) { while (sim.t < +q.get('t')) { sim.step(TICK); sim.fx.length = 0; } titleUntil = 0.01; }
requestAnimationFrame(frame);
