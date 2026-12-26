import { STAFF } from './config.js';
import { SPACE, around, pathTo, slots } from './layout.js';
import { freeSpot, roomFor } from './crowd.js';
import { TASKS } from './tasks.js';
import { clamp, sigmoid } from './rng.js';
import { say } from './lines.js';

/* A staff member. Nobody can see the "true" task list: each person acts on
   what they have noticed, may have forgotten, and believe others are doing.
   Duplicated work, blame and teamwork all come out of that gap.             */
export class Agent {
  constructor(id, save) {
    const p = STAFF[id];
    Object.assign(this, {
      id, isStaff: true, prior: p, name: p.name, look: { type: id }, pos: { x: p.home[0], z: p.home[1] }, rot: 0, path: [], speed: p.speed,
      skill: { ...p.skill, ...save?.skill }, comms: save?.comms ?? p.comms,
      mood: 0, stress: 0, energy: 1, base: 0, temperament: null, carryMood: save?.carryMood ?? 0,
      state: 'idle', task: null, known: new Map(), thinks: new Map(), nextThink: 0, anim: 'idle', carry: null, bubble: null,
      feudUntil: 0, grudge: null, scripted: false, idleSince: 0,
    });
  }
  trait(k) { return clamp(this.prior[k] + (this.temperament?.[k] ?? 0), 0, 1); }
  pace() { return (this.temperament?.speed ?? 1) * (0.8 + 0.28 * this.energy) * (1 + 0.12 * this.mood) * (1 + 0.12 * this.stress); }
}

export function stationSpot(s, a, where) {
  if (where.follow) { const p = where.follow.pos; return freeSpot(s, a, around(p).slice(1).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))) ?? p; }
  return freeSpot(s, a, where.station ? slots(where.station) : where.spots ?? around(where));
}

function setStage(s, a, t, i) {
  const stage = TASKS[t.type].stages[i];
  a.stage = i; a.carry = stage.carry ?? null; a.progress = 0;
  a.target = stationSpot(s, a, stage.at(t));
  a.path = pathTo(a.pos, a.target);
  a.state = 'move'; a.anim = 'idle'; a.repath = s.t + 1.5;
}

export function release(s, a, idle = 0.4) {
  if (a.task) { a.task.crew.delete(a); if (a.task.primary === a) a.task.primary = null; }
  a.task = null; a.state = 'idle'; a.anim = 'idle'; a.carry = null; a.path = []; a.helping = false;
  a.nextThink = s.t + idle; a.idleSince = s.t;
}

function claim(s, a, t) {
  a.task = t; t.crew.add(a);
  const k = a.known.get(t.id);
  if (k?.forgot) { s.icon(a, '😱', 2); if (s.rng.chance(0.3)) say(s, a, 'remembered'); }
  // "Got it!" Did anyone hear?
  for (const b of s.staff) if (b !== a) {
    const heard = clamp(0.15 + 0.6 * a.trait('comms') + 0.25 * b.trait('attention') + 0.12 * a.mood + 0.2 * s.rel(a, b));
    if (s.rng.chance(heard)) b.thinks.set(t.id, { who: a, until: s.t + s.rng.range(16, 30) });
  }
  setStage(s, a, t, 0);
}

function score(s, a, t) {
  const def = TASKS[t.type], k = a.known.get(t.id);
  if (t.dead || !k || k.at > s.t || t.at > s.t) return 0;
  const belief = a.thinks.get(t.id);
  if (belief && belief.until > s.t) return 0;
  if (t.primary && t.primary !== a && t.primary.state === 'work' && s.rng.chance(0.75)) return 0; // can see it being done
  if (def.ready && !def.ready(s, t)) return 0;
  let v = def.base * (a.prior.affinity[t.type] ?? 0) * (1 + (s.t - t.born) / def.urgency);
  if (!s.gary && a.id === 'toby' && t.type === 'sushi') v *= 1.5; // he steps up once Gary goes
  return v * (1 + (s.rng.next() - 0.5) * (0.25 + 0.6 * a.stress));
}

function choose(s, a) {
  // Wander off task: more likely when flat, tired, or named Gary.
  if (s.phase === 'middle' && s.rng.chance(a.trait('slack') * 0.35 * (1 - 0.5 * a.mood))) {
    a.state = 'slack'; a.anim = a.id === 'gary' ? 'admire' : 'phone'; a.until = s.t + s.rng.range(4, 9);
    s.icon(a, a.id === 'gary' ? '💅' : a.id === 'toby' ? '📱' : '💭', 3);
    a.energy = clamp(a.energy + 0.05);
    for (const b of s.staff) if (b !== a && b.stress > 0.45 && s.rng.chance(0.5)) { s.relate(a, b, -0.03); s.mood(b, -0.04); s.icon(b, '😒', 2); }
    return;
  }
  let best = null, top = 0.3;
  for (const t of s.tasks) { const v = score(s, a, t); if (v > top) { top = v; best = t; } }
  if (best) return claim(s, a, best);
  // Nothing on their own list. Look up and see who is drowning.
  const busy = s.staff.filter((b) => b !== a && b.state === 'work' && !b.helping && b.task?.crew.size === 1 && b.stress > 0.3);
  if (busy.length && a.id !== 'gary') {
    const b = s.rng.pick(busy);
    if (s.rng.chance(0.18 * a.trait('empathy') * (1 + s.rel(a, b)))) {
      a.task = b.task; b.task.crew.add(a); setStage(s, a, b.task, b.stage); a.offering = true; return;
    }
  }
  idle(s, a);
}

function idle(s, a) {
  a.nextThink = s.t + s.rng.range(0.6, 1.3);
  a.energy = clamp(a.energy + 0.004);
  const [hx, z] = a.prior.home, near = (x) => Math.hypot(a.pos.x - x, a.pos.z - z) < 0.1;
  const x = [0, 1, -1, 2, -2, 3].map((d) => hx + d * SPACE).filter((v) => v > -3.2 && v < 2.8).find((v) => roomFor(s, a, { x: v, z })) ?? hx; // home, or the nearest gap to it
  if (!a.path.length && !near(x)) a.path = pathTo(a.pos, { x, z });
  else if (!a.path.length) a.rot = 0;
  if (s.t - a.idleSince > 6 && s.rng.chance(0.06)) {
    const b = s.rng.pick(s.staff.filter((b) => b !== a));
    if (!b || b.talk) return;
    if (s.rel(a, b) < 0 && a.grudge === b.id && s.rng.chance(a.trait('empathy'))) makeUp(s, a, b);
    else if (a.mood > 0.1 && s.rng.chance(0.4)) { s.say(a, s.rng.pick(['Why did the tuna...', 'Rice to meet you.', 'That\'s how I roll.', 'Soy sorry.'])); s.mood(b, 0.06); s.relate(a, b, 0.02); s.icon(b, s.rng.pick(['😂', '🙄']), 2.5); }
  }
}

/* Two people meet over a job (same task, a mistake, a slow plate). Mood,
   history, empathy, stress and the buttons decide which way it goes.       */
export function interact(s, a, b, cause) {
  if (a.talk || b.talk || a.scripted || b.scripted) return 'busy';
  const x = 0.45 * (a.mood + b.mood) + 0.75 * s.rel(a, b) + 0.7 * (a.trait('empathy') + b.trait('empathy') - 1) - 0.7 * (a.stress + b.stress) / 2 - 0.22;
  if (s.rng.chance(s.luck.good(sigmoid(x * 2.2)))) return 'help';
  const temper = (a.trait('temper') + b.trait('temper')) / 2;
  if (s.t > a.feudUntil && s.t > b.feudUntil && s.rng.chance(s.luck.bad(clamp(temper * 1.0 + a.stress * 0.25)))) { argue(s, a, b, cause); return 'argue'; }
  s.icon(a, '😑', 2.5); s.mood(a, -0.04); s.relate(a, b, -0.015);
  return 'grumble';
}

export function argue(s, a, b) {
  const dur = s.rng.range(5, 7.5);
  for (const [p, o] of [[a, b], [b, a]]) {
    p.talk = { until: s.t + dur, with: o, anim: 'argue' }; p.feudUntil = s.t + 45; p.grudge = o.id;
    s.mood(p, -0.16 * (1.5 - p.trait('patience')));
    p.stress = clamp(p.stress + 0.1);
  }
  s.relate(a, b, -0.09); s.stats.arguments++;
  s.happen(-1, 'argument', a); s.scene.focus(mid(a, b), dur + 1);
  say(s, a, 'argue'); s.later(dur * 0.45, () => { if (b.talk) { s.say(b, null); say(s, b, 'argue'); } });
  s.icon(b, '💢', dur * 0.45);
  for (const g of s.groups) if (g.people[0].sitting && s.rng.chance(0.5)) { g.sat -= 0.03; s.icon(g.people[0], s.rng.pick(['👀', '😬', '🍿']), 3); }
  s.log(`${a.name} and ${b.name} argued`);
}
export function makeUp(s, a, b) {
  for (const [p, o] of [[a, b], [b, a]]) { p.talk = { until: s.t + 3.5, with: o, anim: 'wave' }; p.grudge = null; s.mood(p, 0.16); }
  s.relate(a, b, 0.12); say(s, a, 'makeup'); s.icon(b, '🥹', 3); s.stats.makeups++;
  s.happen(1, 'makeup', a); s.scene.focus(mid(a, b), 4); s.log(`${a.name} and ${b.name} made up`);
}
const mid = (a, b) => ({ x: (a.pos.x + b.pos.x) / 2, z: (a.pos.z + b.pos.z) / 2 });

function teamUp(s, a, b) {
  a.helping = true; a.state = 'help'; a.anim = b.anim; a.carry = null;
  s.mood(a, 0.09); s.mood(b, 0.12); s.relate(a, b, 0.04); b.stress = clamp(b.stress - 0.12);
  a.comms = clamp(a.comms + 0.004); b.comms = clamp(b.comms + 0.004); // they get better at this
  s.stats.helps++; s.happen(1, 'help', a);
  if (s.rng.chance(0.4)) say(s, a, 'help'); else s.icon(a, '🤝', 2.5);
  s.icon(b, '💛', 2.5);
}

function arrive(s, a) {
  const t = a.task;
  if (a.target.rot !== undefined) a.rot = a.target.rot;
  if (a.stage === 0 && t.primary && t.primary !== a) {
    const b = t.primary;
    if (a.offering) { a.offering = false; if (b.state === 'work' && interact(s, a, b, 'offer') === 'help') return teamUp(s, a, b); return release(s, a); }
    s.stats.duplicates++; // both of them thought it was theirs
    if (s.rng.chance(0.35)) s.say(a, s.rng.pick(['You too?', 'I thought YOU were...', 'Oh. We both...']));
    const r = interact(s, a, b, 'duplicate');
    if (r === 'help' && b.state === 'work') return teamUp(s, a, b);
    a.thinks.set(t.id, { who: b, until: s.t + 20 });
    return release(s, a, 0.8);
  }
  if (a.offering) { a.offering = false; return release(s, a); }
  t.primary = a; a.state = 'work';
  const def = TASKS[t.type];
  a.anim = def.animOf?.(t) ?? def.stages[a.stage].anim;
}

const nearestPenalty = { sushi: 'sushi', hot: 'hot' };
function finish(s, a) {
  const t = a.task, def = TASKS[t.type], skill = a.skill[def.skill];
  const crew = [...t.crew].filter((b) => b.helping);
  const tired = 1 - a.energy;
  let pBad = clamp(0.27 - 0.27 * skill + 0.13 * a.stress - 0.1 * a.mood + 0.09 * tired - crew.length * 0.06 - (s.prepared >= 5 ? 0.02 : 0) + (s.mods.error ?? 0), 0.01, 0.6);
  if (def.fail && s.rng.chance(s.luck.bad(pBad))) {
    const f = s.rng.weighted(def.fail, (x) => x.w);
    s.stats.mistakes++; s.happen(-1, f.id, a);
    s.icon(a, f.icon, 3); if (s.rng.chance(0.45)) say(s, a, f.id);
    f.run(s, t, a); s.mood(a, -0.06);
    a.skill[def.skill] = clamp(a.skill[def.skill] + 0.0012 * (1 - skill)); // mistakes teach too
    if (!f.redo) t.dead = true;
    else { t.primary = null; t.born = s.t - def.urgency * 0.6; }
    const crewCopy = [...t.crew]; for (const b of crewCopy) release(s, b);
    // Somebody noticed.
    const w = s.staff.filter((b) => b !== a && !b.talk && b.state !== 'slack');
    if (w.length && s.rng.chance(0.4)) {
      const b = s.rng.pick(w), r = interact(s, b, a, 'mistake');
      if (r === 'help') { s.icon(b, s.rng.pick(['💪', '🫶']), 2.5); s.mood(a, 0.08); s.relate(a, b, 0.025); }
    }
    return;
  }
  const great = nearestPenalty[t.type] && s.rng.chance(s.luck.good(clamp(0.03 + 0.12 * skill + 0.05 * a.mood)));
  const q = great ? 1 : clamp(0.42 + 0.4 * skill + 0.08 * a.mood + s.rng.range(-0.1, 0.1));
  def.done(s, t, a, q); t.dead = true;
  a.skill[def.skill] = clamp(a.skill[def.skill] + 0.0022 * (1 - skill));
  a.energy = clamp(a.energy - 0.006);
  s.mood(a, 0.008);
  if (great) { s.happen(1, 'perfect', a); s.icon(a, '✨', 3); s.mood(a, 0.12); if (s.rng.chance(0.5)) say(s, a, 'perfect'); s.effect('sparkle', a.pos); }
  for (const b of [...t.crew]) release(s, b, s.rng.range(0.2, 0.7));
}

export function updateAgent(s, a, dt) {
  // Feelings drift back to how the day began; stress follows the workload.
  a.mood += (a.base - a.mood) * dt * 0.006;
  const load = s.tasks.reduce((n, t) => n + (t.dead ? 0 : (a.prior.affinity[t.type] ?? 0) > 0.6 ? 1 : 0.12), 0);
  a.stress += (clamp(load / 7 - 0.1) - a.stress) * dt * 0.06;
  a.energy = clamp(a.energy - dt * 0.0005);

  if (a.talk) {
    const o = a.talk.with;
    if (o) a.rot = Math.atan2(o.pos.x - a.pos.x, o.pos.z - a.pos.z);
    a.talkAnim = a.talk.anim;
    if (s.t > a.talk.until) { a.talk = null; a.talkAnim = null; if (a.target?.rot !== undefined && a.state === 'work') a.rot = a.target.rot; }
    return;
  }
  if (a.scripted) { s.walk(a, dt); return; }
  // Things slip out of people's heads.
  if (s.rng.chance(dt * 0.004 * a.trait('forget') * (0.6 + a.stress) * 4)) {
    const k = [...a.known.entries()].filter(([id, k]) => id !== a.task?.id && k.at <= s.t);
    if (k.length) { const [, v] = s.rng.pick(k); v.at = s.t + s.rng.range(10, 24); v.forgot = true; s.stats.forgotten++; }
  }
  if (a.task?.dead) { s.icon(a, '🤷', 1.5); release(s, a); return; }
  switch (a.state) {
    case 'idle': s.walk(a, dt); if (s.t >= a.nextThink) choose(s, a); break;
    case 'slack': if (s.t > a.until) release(s, a); break;
    case 'move': {
      if (TASKS[a.task.type].stages[a.stage].at(a.task).follow && s.t > a.repath) { a.path = pathTo(a.pos, stationSpot(s, a, { follow: a.task.ref })); a.repath = s.t + 1; }
      s.walk(a, dt);
      if (!a.path.length) arrive(s, a);
      break;
    }
    case 'work': {
      const def = TASKS[a.task.type], stage = def.stages[a.stage];
      let rate = a.pace() * (0.75 + 0.5 * a.skill[def.skill]) * (s.mods.speed ?? 1) * (s.t < (s.mods.boostUntil ?? 0) ? 1.35 : 1);
      for (const b of a.task.crew) if (b.helping) rate += 0.7;
      if (s.dishes > 14 && (a.task.type === 'sushi' || a.task.type === 'hot')) rate *= 0.7; // no clean bowls
      a.progress += dt * rate; a.task.progress = a.progress / stage.work;
      if (a.progress >= stage.work) {
        def.leave?.(s, a.task, a.stage);
        if (a.stage + 1 < def.stages.length) { for (const b of [...a.task.crew]) if (b !== a) release(s, b); setStage(s, a, a.task, a.stage + 1); }
        else finish(s, a);
      }
      break;
    }
    case 'help': if (!a.task?.primary || a.task.primary.state !== 'work') release(s, a); break;
  }
}
