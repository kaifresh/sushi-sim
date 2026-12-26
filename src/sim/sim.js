import { CUSTOMER_TYPES, DAY, ECONOMY, GATHER, LAST_ORDERS, OPEN, RELATIONS, STORY_DAYS, TEMPERAMENTS, chapterFor } from './config.js';
import { STATIONS, STREET, TABLES, around, onFloor, pathTo } from './layout.js';
import { Agent, updateAgent, release } from './agent.js';
import { CONDITIONS, EVENTS } from './scenarios.js';
import { MILESTONES, ending, familyMeal, garyLeaves, garyShouldLeave, walkTo } from './story.js';
import { TASKS } from './tasks.js';
import { leave, spawnGroup, updateCustomers } from './customers.js';
import { crowd, freeSpot } from './crowd.js';
import { Luck } from './luck.js';
import { Rng, clamp } from './rng.js';

const pair = (a, b) => [a.id ?? a, b.id ?? b].sort().join('|');
export const newStory = (seed = (Math.random() * 1e9) | 0) => ({
  seed, day: 1, money: ECONOMY.start, rating: 3.8, reviews: 30, relations: { ...RELATIONS }, staff: {}, flags: {}, luck: 0, drawings: 0, history: [],
});

/* One day in the shop. Pure logic, no graphics: `step(dt)` moves time on. */
export class Sim {
  constructor(save) {
    this.save = save; this.day = save.day;
    this.rng = new Rng(save.seed + save.day * 7919);
    this.luck = new Luck(save.luck);
    this.t = 0; this.phase = 'beginning'; this.chapter = chapterFor(save.day);
    this.money = save.money; this.rating = save.rating; this.reviews = save.reviews; this.drawings = save.drawings;
    this.relations = { ...save.relations }; this.flags = { ...save.flags };
    this.gary = !save.flags.garyLeft; this.fixed = ECONOMY.fixedPerDay - (this.gary ? 0 : 170); // no more Gary wages
    this.foodCost = ECONOMY.foodCost;
    this.staff = ['mum', 'dan', 'toby', ...(this.gary ? ['gary'] : [])].map((id) => new Agent(id, save.staff[id]));
    this.tables = TABLES.map(() => ({ group: null, dirty: false, food: null }));
    this.groups = []; this.critters = []; this.extras = []; this.shelf = []; this.spills = []; this.tasks = [];
    this.rice = 10; this.fish = 9; this.packs = 7; this.dishes = 0; this.prepared = 0; this.broken = {}; this.mods = {}; this.decor = {}; this.weather = 'clear'; this.dark = 0;
    this.timers = []; this.fx = []; this.feed = []; this.taskId = 1; this.announcement = null;
    this.stats = { sales: 0, take: 0, served: 0, walkouts: 0, orders: 0, helps: 0, arguments: 0, makeups: 0, duplicates: 0, mistakes: 0, forgotten: 0, good: 0, bad: 0, events: [] };
    this.scene = { focus: (pos, dur = 5, priority = 0) => { if (!this.focusOn || this.t > this.focusOn.until || priority >= this.focusOn.priority) this.focusOn = { x: pos.x, z: pos.z, until: this.t + dur, priority }; } };
    this.setup();
  }

  // --- beginning: deal temperaments, conditions and the day's hand ----------
  setup() {
    const r = this.rng;
    this.staff.forEach((a, i) => {
      const lean = clamp(a.carryMood * 0.9 + this.luck.value * 0.5 + 0.05, -0.85, 0.85);
      const taken = this.staff.map((b) => b.temperament?.id);
      a.temperament = r.weighted(TEMPERAMENTS.filter((x) => !taken.includes(x.id)), (x) => (x.lean > 0 ? 1 + lean : x.lean < 0 ? 1 - lean : 1));
      a.base = clamp((a.temperament.mood ?? 0) * 0.8 + a.carryMood * 0.4, -0.6, 0.6); a.mood = a.base;
      a.energy = clamp(0.85 + (a.temperament.energy ?? 0));
      a.speed *= a.temperament.speed ?? 1;
      const home = a.prior.home;
      Object.assign(a.pos, STREET); a.hidden = true; a.scripted = true;
      this.later(9 + i * 6, () => {
        a.hidden = false; a.path = pathTo(a.pos, { x: home[0], z: home[1] });
        this.later(2.5, () => { this.icon(a, a.temperament.icon, 6); this.caption(`${a.name} ${a.temperament.label}`); });
        this.later(8.5, () => { a.scripted = false; release(this, a); });
      });
    });
    this.conditions = [r.weighted(CONDITIONS)];
    if (r.chance(0.45)) this.conditions.push(r.weighted(CONDITIONS.filter((c) => c !== this.conditions[0] && !(c.id === 'sunny' && this.conditions[0].id === 'rain') && !(c.id === 'rain' && ['sunny', 'heat'].includes(this.conditions[0].id)) && c.id !== 'dull')));
    this.conditions.forEach((c) => c.start(this));
    this.hand = { good: r.shuffle(EVENTS.filter((e) => e.v > 0)), bad: r.shuffle(EVENTS.filter((e) => e.v < 0)) };
    const slots = 9;
    this.slots = Array.from({ length: slots }, (_, i) => OPEN + 25 + (i + r.range(0.1, 0.8)) * ((LAST_ORDERS - OPEN - 40) / slots));
    // opening jobs
    this.later(22, () => {
      [['sushi', 'chop'], ['hot', 'wok'], ['fridge', 'rummage'], ['sink', 'wash']].forEach(([id, anim]) => this.addTask('prep', { at: { station: id }, anim }));
      [0, 2, 4].forEach((i) => this.addTask('prep', { at: { spots: TABLES[i].stands }, anim: 'wipe' }));
      this.addTask('rice', {});
    });
    this.later(OPEN - 3, () => this.announce('Open', this.conditions.map((c) => c.name).join('. '), this.conditions[0].icon));
  }

  // --- helpers used by every module ------------------------------------------
  later(dt, fn) { this.timers.push({ at: this.t + dt, fn }); }
  rel(a, b) { return this.relations[pair(a, b)] ?? 0; }
  relate(a, b, d) { const k = pair(a, b); if (d > 0) d *= 1 - 0.75 * Math.max(0, this.relations[k] ?? 0); // closeness is harder to deepen than to start
    this.relations[k] = clamp((this.relations[k] ?? 0) + d, -1, 1); }
  mood(a, d) { if (d < 0 && a.trait) d *= 1.4 - 0.8 * a.trait('patience'); a.mood = clamp((a.mood ?? 0) + d, -1, 1); }
  say(p, text, dur = 3.2) { p.bubble = text ? { kind: 'say', text, until: this.t + Math.max(dur, text.length / 11 + 0.7), host: p } : null; if (text) this.lastBubble = p; }
  icon(p, text, dur = 2.5) {
    const b = { kind: 'icon', text, until: this.t + dur, host: p };
    if (p.path === undefined) { this.floaters = (this.floaters ?? []).filter((f) => f.host.id !== p.id); this.floaters.push(b); return; }
    if (p.bubble?.kind === 'say' && p.bubble.until > this.t) return; // don't talk over a line
    p.bubble = b;
  }
  effect(kind, pos, text) { this.fx.push({ kind, x: pos.x, z: pos.z, text }); }
  log(text) { this.feed.push({ t: this.t, text }); if (this.feed.length > 40) this.feed.shift(); }
  announce(title, sub = '', icon = '') { this.announcement = { title, sub, icon, until: this.t + 5 }; this.log(title); }
  headline(title, icon) { this.announce(title, '', icon); }
  caption(text) { this.log(text); this.captionText = { text, until: this.t + 4.5 }; }
  // Something good or bad just happened: the luck counter steps back to zero.
  happen(v, kind) { this.stats[v > 0 ? 'good' : 'bad']++; this.luck.settle(); this.lastHappening = { v, kind, t: this.t }; }
  press(sign) {
    this.luck.press(sign);
    // Bring the next event forward so the press feels connected to something.
    if (this.phase === 'middle' && this.slots.length) this.slots[0] = Math.min(this.slots[0], Math.max(this.t + 5, (this.lastEventAt ?? 0) + 14));
  }
  addTask(type, ref, extra = {}) {
    if (this.t > GATHER) return null;
    const t = { id: this.taskId++, type, ref, born: this.t, at: 0, crew: new Set(), primary: null, dead: false, ...extra };
    this.tasks.push(t);
    for (const a of this.staff) {
      const cares = a.prior.affinity[type] ?? 0;
      a.known.set(t.id, { at: this.t + this.rng.next() * (0.6 + 5 * (1 - a.trait('attention'))) / (0.35 + cares) });
    }
    return t;
  }
  cancel(ref, type) { for (const t of this.tasks) if (t.ref === ref && (!type || t.type === type)) t.dead = true; }
  cancelType(type) { for (const t of this.tasks) if (t.type === type) t.dead = true; }
  hasTask(type) { return this.tasks.some((t) => !t.dead && t.type === type); }
  freeTable() { // from the door along
    return this.tables.findIndex((t) => !t.group && !t.dirty && !this.hasClearFor(t));
  }
  hasClearFor(tb) { return this.tasks.some((t) => !t.dead && t.type === 'clear' && t.ref.state === tb && tb.dirty); }
  spill(pos, kind) {
    const p = { ...onFloor(pos.x, pos.z), kind, slipped: false }; // never under the counter
    this.spills.push(p); this.addTask('mop', p);
  }
  review(stars, g) {
    const w = g?.critic ? 25 : 1;
    this.rating = (this.rating * this.reviews + stars * w) / (this.reviews + w); this.reviews = Math.min(80, this.reviews + w);
    if (g?.critic) { this.flags.critic = stars; this.announce(stars >= 4 ? 'The critic smiled' : stars >= 3 ? 'The critic wrote something down' : 'The critic sighed', '', '📰'); }
  }
  addCritter(kind, stops, o = {}) {
    const c = { id: `k${this.taskId++}`, kind, look: { type: kind, seed: this.rng.int(0, 40) }, pos: { ...(o.from ?? STREET) }, rot: 0, path: [], speed: o.speed ?? 1.8, anim: 'idle', fly: o.fly ?? 0, stops: [...stops], wait: 0, bubble: null, born: this.t };
    if (stops.some((n) => n.carry)) c.carry = stops.find((n) => n.carry).carry;
    this.critters.push(c); this.scene.focus(stops[stops.length > 1 ? 1 : 0], 9);
    if (o.shoo) this.later(3, () => this.addTask('shoo', c));
    return c;
  }
  walk(p, dt) {
    if (!p.path.length) {
      if (p.scripted && p.endRot !== undefined) p.rot = p.endRot;
      if (p.sitWhenThere) p.sitting = true;
      return;
    }
    let left = p.speed * dt * (p.slow ?? 1);
    while (left > 0 && p.path.length) {
      const n = p.path[0], dx = n.x - p.pos.x, dz = n.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.01) p.rot = Math.atan2(dx, dz);
      if (d <= left) { p.pos.x = n.x; p.pos.z = n.z; p.path.shift(); left -= d; }
      else { p.pos.x += (dx / d) * left; p.pos.z += (dz / d) * left; left = 0; }
    }
  }

  // --- the clock -------------------------------------------------------------
  step(dt) {
    this.t += dt;
    const due = this.timers.filter((x) => x.at <= this.t);
    if (due.length) { this.timers = this.timers.filter((x) => x.at > this.t); due.sort((a, b) => a.at - b.at).forEach((x) => x.fn()); }
    if (this.phase === 'beginning' && this.t >= OPEN) this.phase = 'middle';
    if (this.phase === 'middle' && this.t >= LAST_ORDERS) { this.phase = 'end'; this.announce('Last orders', '', '🌙'); }

    if (this.phase === 'middle') { this.arrivals(dt); this.runEvents(); }
    if (this.phase === 'end') this.windDown();
    this.housekeeping(dt);
    updateCustomers(this, dt);
    for (const a of this.staff) updateAgent(this, a, dt);
    this.updateCritters(dt);
    crowd(this, dt);
    this.tasks = this.tasks.filter((t) => {
      if (!t.dead && TASKS[t.type].life && this.t - t.born > TASKS[t.type].life && !t.primary) { t.dead = true; TASKS[t.type].expire?.(this, t); }
      if (!t.dead) return true;
      if (!t.crew.size) { for (const a of this.staff) { a.known.delete(t.id); a.thinks.delete(t.id); } return false; }
      return true;
    });
    for (const p of [...this.staff, ...this.critters, ...this.extras, ...this.groups.flatMap((g) => g.people)]) if (p.bubble && p.bubble.until < this.t) p.bubble = null;
    if (this.floaters) this.floaters = this.floaters.filter((f) => f.until > this.t);
    if (this.t >= DAY && !this.over) this.finishDay();
  }

  arrivals(dt) {
    const x = (this.t - OPEN) / (LAST_ORDERS - OPEN), hump = (c, w) => Math.exp(-(((x - c) / w) ** 2));
    const curve = 0.45 + 1.0 * hump(0.27, 0.13) + 1.15 * hump(0.76, 0.15); // lunch and dinner
    const rate = 0.054 * curve * (this.mods.arrivals ?? 1) * (this.t < (this.mods.rivalUntil ?? 0) ? 0.4 : 1) * (0.7 + 0.3 * (this.rating - 2.5) / 1.5);
    if (!this.busyScene && this.rng.chance(rate * dt)) {
      const w = [['dine', 0.5 * (this.mods.dine ?? 1)], ['takeaway', 0.28], ['uber', 0.22 * (this.mods.uber ?? 1)]];
      const [mode] = this.rng.weighted(w, (m) => m[1]);
      if (mode !== 'uber' && this.groups.filter((g) => g.state === 'door' || g.state === 'queue').length > 5) return; // looks too busy, keeps walking
      const g = spawnGroup(this, mode, this.mods.student && this.rng.chance(0.4) ? { type: 'student', traits: CUSTOMER_TYPES[2] } : {});
      if (this.mods.muddy && mode === 'dine' && this.rng.chance(0.12)) this.later(6, () => this.spill({ x: -3.6, z: 0.5 }, 'soup'));
      if (this.rng.chance(0.03)) this.addTask('phone', {});
      return g;
    }
  }
  runEvents() {
    const m = MILESTONES[this.day];
    if (m && !this.didMilestone && this.t >= m.at && !this.busyScene) {
      this.didMilestone = true;
      if (!m.if || m.if(this)) { this.announce(m.name, '', '📖'); this.stats.events.push(m.name); m.run(this); this.lastEventAt = this.t; }
    }
    if (garyShouldLeave(this)) { this.stats.events.push('The falling out'); garyLeaves(this); }
    if (this.busyScene || !this.slots.length || this.t < this.slots[0]) return;
    this.slots.shift();
    const good = this.rng.chance(this.luck.good(0.5)), hand = good ? this.hand.good : this.hand.bad;
    const i = hand.findIndex((e) => !e.if || e.if(this));
    if (i < 0) return;
    const [e] = hand.splice(i, 1);
    this.lastEventAt = this.t; this.stats.events.push(e.name);
    this.announce(e.name, '', good ? '🌤️' : '⛈️'); e.run(this); this.happen(e.v, e.id);
  }
  housekeeping(dt) {
    if (this.rice <= 4 && !this.hasTask('rice') && this.phase !== 'end') this.addTask('rice', {});
    if (this.fish <= 3 && !this.hasTask('fetch') && this.phase !== 'end') this.addTask('fetch', {});
    if (this.packs <= 2 && !this.hasTask('restock') && this.phase !== 'end') this.addTask('restock', {});
    if (this.dishes >= 6 && !this.hasTask('wash')) this.addTask('wash', {});
    this.mods.speed0 ??= this.mods.speed ?? 1;
    if (this.mods.slowUntil) { this.mods.speed = this.t < this.mods.slowUntil ? 0.5 : this.mods.speed0; if (this.t >= this.mods.slowUntil) this.mods.slowUntil = 0; }
    // Unmopped floors eventually win.
    for (const sp of this.spills) if (!sp.slipped) for (const a of this.staff) {
      if (a.path.length && !a.talk && !a.scripted && Math.hypot(a.pos.x - sp.x, a.pos.z - sp.z) < 0.35 && a.task?.ref !== sp && this.rng.chance(0.25 * dt * 30 * 0.2)) {
        sp.slipped = true; a.talk = { until: this.t + 2.6, with: null, anim: 'slip' }; this.icon(a, '💫', 2.6); this.happen(-1, 'slip', a); this.mood(a, -0.06);
        this.scene.focus(a.pos, 4); if (a.carry === 'plate') { this.effect('crash', a.pos); }
      }
    }
  }
  windDown() {
    if (this.t > GATHER - 22) for (const g of [...this.groups]) if (!['leaving', 'eating', 'bill'].includes(g.state)) { g.sat = Math.max(0.3, g.sat); leave(this, g); } 
    if (this.t > GATHER - 6 && !this.gathering) {
      for (const g of [...this.groups]) if (g.state !== 'leaving') { if (!g.paid && g.order?.ready) { g.paid = true; const p = g.wants.reduce((n, i) => n + i.menu.price, 0); this.stats.sales += p; this.stats.take += p * (1 - this.foodCost); this.money += p * (1 - this.foodCost); } leave(this, g); }
      this.tasks.forEach((t) => { t.dead = true; });
      familyMeal(this);
    }
    if (this.t > DAY - 24 && !this.summary) this.summary = this.summarise();
  }
  updateCritters(dt) {
    for (const c of [...this.critters]) {
      this.walk(c, dt);
      if (c.shooed && !c.leaving) { c.leaving = true; c.stops = []; c.wait = 0; c.speed *= 1.6; this.icon(c, '💨', 2); c.path = pathTo(c.pos, STREET); }
      if (c.path.length) continue;
      if (c.next && !c.leaving && c.fired !== c.next) { // just arrived: do the thing they came for
        const n = c.fired = c.next; c.wait = n.wait ?? 0; c.anim = n.anim ?? 'idle';
        if (n.icon) this.icon(c, n.icon, 4); if (n.rot !== undefined) c.rot = n.rot;
        n.do?.();
      }
      if (c.wait > 0) { c.wait -= dt; if (c.wait <= 0 && c.next?.carry) c.carry = null; continue; }
      const n = c.stops.shift(); c.anim = 'idle';
      if (n) { c.path = pathTo(c.pos, n.wait && !c.fly ? freeSpot(this, c, around(n)) : n); c.next = n; continue; }
      if (c.next && !c.leaving) { c.leaving = true; c.path = pathTo(c.pos, STREET); this.cancel(c); continue; }
      this.cancel(c); this.critters.splice(this.critters.indexOf(c), 1);
    }
    for (const e of [...this.extras]) { this.walk(e, dt); if (!e.path.length) this.extras.splice(this.extras.indexOf(e), 1); }
  }

  summarise() {
    const s = this.stats, profit = Math.round(s.take - this.fixed), mood = this.staff.reduce((n, a) => n + a.mood, 0) / this.staff.length;
    const notes = [];
    if (this.flags.garyLeft === this.day) notes.push('Gary quit');
    if (s.helps) notes.push(`${s.helps} time${s.helps > 1 ? 's' : ''} someone helped`);
    if (s.arguments) notes.push(`${s.arguments} argument${s.arguments > 1 ? 's' : ''}`);
    if (s.duplicates) notes.push(`${s.duplicates} double-up${s.duplicates > 1 ? 's' : ''} on one job`);
    if (s.mistakes) notes.push(`${s.mistakes} culinary incident${s.mistakes > 1 ? 's' : ''}`);
    return { day: this.day, profit, served: s.served, walkouts: s.walkouts, rating: this.rating, mood, notes };
  }
  finishDay() {
    this.over = true;
    const sum = this.summary ?? this.summarise();
    const staff = { ...this.save.staff };
    for (const a of this.staff) staff[a.id] = { skill: a.skill, comms: a.comms, carryMood: clamp(a.mood * 0.6, -0.6, 0.6) };
    const relations = {}; // sleep takes the edge off
    for (const [k, v] of Object.entries(this.relations)) relations[k] = k.includes('gary') ? clamp(v - 0.04, -1, 1) : v + (RELATIONS[k] - v) * 0.16;
    const save = { ...this.save, day: this.day + 1, money: Math.round(this.money - this.fixed), rating: this.rating, reviews: this.reviews, relations, staff, flags: this.flags, luck: this.luck.value, drawings: this.drawings, history: [...this.save.history, { ...sum, stats: this.stats }] };
    if (this.day >= STORY_DAYS) this.finale = ending(save);
    this.next = save;
  }
}
