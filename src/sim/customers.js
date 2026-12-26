import { CUSTOMER_TYPES, MENU, LAST_ORDERS } from './config.js';
import { STATIONS, STREET, TABLES, doorSpot, pickupSpot, queueSpot, waitSpot, pathTo } from './layout.js';
import { clamp } from './rng.js';
import { LINES, say } from './lines.js';

let uid = 1;
const LOOKS = 40;

class Order {
  constructor(items) { this.items = items; this.lost = false; this.wrong = false; this.ready = false; this.quality = 0; this.start = 0; }
  remake(s) { // floor got it: cook one item again
    const it = s.rng.pick(this.items);
    it.done = false; this.ready = false;
    s.addTask(it.menu.station, this.group, { item: it });
  }
}

export function makePerson(s, look, pos) {
  return { id: `c${uid++}`, look, pos: { ...pos }, rot: Math.PI / 2, path: [], speed: 1.35 + s.rng.range(-0.18, 0.22), anim: 'idle', sitting: false, carry: null, bubble: null };
}

export function spawnGroup(s, mode, opts = {}) {
  const type = opts.type ? { ...CUSTOMER_TYPES[0], id: opts.type, ...opts.traits } : s.rng.weighted(CUSTOMER_TYPES);
  const size = opts.size ?? (mode === 'dine' ? (s.rng.chance(0.62) ? 2 : 1) : 1);
  const g = {
    id: `g${uid++}`, mode, type, people: [], table: -1, state: 'arriving', since: s.t, born: s.t,
    patience: clamp(type.patience + s.rng.range(-0.2, 0.2), 0.05, 1),
    fussy: clamp(type.fussy + s.rng.range(-0.15, 0.15)), sat: clamp(0.68 + s.rng.range(-0.1, 0.12) + (opts.sat ?? 0)),
    order: null, paid: false, special: opts.special, bill: 0,
  };
  for (let i = 0; i < size; i++) {
    const p = makePerson(s, { seed: s.rng.int(0, LOOKS), type: mode === 'uber' ? 'rider' : type.id }, { x: STREET.x - i * 0.8, z: STREET.z });
    p.group = g; g.people.push(p);
  }
  const n = opts.items ?? (mode === 'dine' ? size + (s.rng.chance(type.hungry ? 0.5 : 0.15) ? 1 : 0) : s.rng.chance(0.4) ? 2 : 1);
  g.wants = Array.from({ length: n }, () => ({ menu: s.rng.pick(MENU), done: false, q: 0 }));
  s.groups.push(g);
  if (mode === 'uber') { // docket first, rider later
    g.state = 'ordered'; g.away = true; g.riderAt = s.t + s.rng.range(38, 62);
    for (const p of g.people) p.hidden = true;
    s.icon({ id: 'tablet', pos: { x: STATIONS.tablet.x, z: STATIONS.tablet.z + 0.6 }, bubbleHost: true }, '📲', 3);
    s.addTask('uber', g);
  } else if (mode === 'dine') { setState(s, g, 'door'); s.addTask('seat', g); }
  else { setState(s, g, 'queue'); s.addTask('counter', g); }
  return g;
}

const setState = (s, g, state) => { g.state = state; g.since = s.t; };
const send = (g, spot, i = 0) => { const p = g.people[i]; if (!p) return; p.sitting = false; p.path = pathTo(p.pos, spot); p.dest = spot; };
const sameSpot = (p, spot) => p.dest && p.dest.x === spot.x && p.dest.z === spot.z;

export function seatGroup(s, g) {
  const i = s.freeTable();
  if (i < 0) return;
  g.table = i; s.tables[i].group = g;
  setState(s, g, 'toTable');
  g.people.forEach((p, k) => send(g, TABLES[i].seats[k], k));
}

export function takeOrder(s, g, a) {
  if (g.order && g.order.lost) { // second attempt
    g.order.lost = false; g.sat -= 0.05;
  } else if (g.order) return;
  else { g.order = new Order(g.wants); g.order.group = g; }
  g.order.start = s.t;
  s.cancel(g, 'seat');
  s.stats.orders++;
  if (g.mode === 'takeaway' && !g.paid) { g.paid = true; earn(s, g, a); setState(s, g, 'waitBag'); }
  else if (g.mode === 'dine') { setState(s, g, 'waitFood'); s.icon(g.people[0], g.wants[0].menu.icon, 2.5); }
  for (const it of g.wants) if (!it.done) s.addTask(it.menu.station, g, { item: it });
}

export function loseOrder(s, g) { // nobody will cook this until the customer complains
  g.order.lost = true; g.order.lostAt = s.t; g.chasing = false;
  for (const t of s.tasks) if (t.ref === g && (t.type === 'sushi' || t.type === 'hot')) t.dead = true;
}

export function completeItem(s, t, a, q) {
  const g = t.ref, o = g.order;
  t.item.done = true; t.item.q = q;
  if (g.order && o.items.every((i) => i.done) && !o.ready) {
    o.ready = true;
    o.quality = o.items.reduce((n, i) => n + i.q, 0) / o.items.length;
    s.addTask(g.mode === 'dine' ? 'serve' : 'pack', g);
  }
}

export function serveOrder(s, g, a) {
  s.tables[g.table].food = g.order.items.map((i) => i.menu.id);
  setState(s, g, 'eating');
  g.eatFor = s.rng.range(26, 42);
  taste(s, g);
}
export function packOrder(s, g, a) { g.order.packed = true; s.shelf.push(g); }

function taste(s, g) {
  const o = g.order, p = g.people[0];
  let d = (o.quality - 0.5) * (0.35 + g.fussy * 0.5);
  if (o.wrong) d -= 0.1 + g.fussy * 0.2;
  g.sat = clamp(g.sat + d);
  if (g.wasabi) { s.icon(p, '🥵', 4); p.shake = s.t + 3; s.scene.focus(p.pos, 5); }
  else if (o.wrong) s.icon(p, '🤨', 3);
  else if (o.quality > 0.85) { s.icon(p, '🤩', 3); }
  else s.icon(p, d > 0 ? '😋' : '😕', 2.5);
}

function earn(s, g, a) {
  const price = g.wants.reduce((n, i) => n + i.menu.price, 0);
  g.bill = price;
  let take = price * (1 - s.foodCost);
  if (g.mode === 'uber') take -= price * 0.25; // the app takes its cut
  const tip = g.mode === 'dine' && g.sat > 0.7 && s.rng.chance(g.type.tip) ? Math.round(price * 0.12) : 0;
  s.money += take + tip; s.stats.sales += price + tip; s.stats.take += take + tip;
  s.effect('coin', a ? a.pos : STATIONS.register, `+$${price + tip}`);
}

export function payBill(s, g, a) {
  earn(s, g, a); g.paid = true;
  if (a && g.sat > 0.75) s.mood(a, 0.04);
  leave(s, g);
}

export function leave(s, g, angry = false) {
  if (g.state === 'leaving') return;
  s.cancel(g);
  if (g.table >= 0) {
    const tb = s.tables[g.table];
    tb.group = null; tb.food = null;
    if (g.order && ['eating', 'bill'].includes(g.state) || g.paid) { tb.dirty = true; s.addTask('clear', { table: g.table, state: tb }); }
  }
  s.shelf = s.shelf.filter((x) => x !== g);
  const wasServed = !angry;
  setState(s, g, 'leaving'); g.angry = angry;
  g.people.forEach((p, i) => { p.bubble = null; p.carry = g.mode !== 'dine' && wasServed ? 'bag' : null; send(g, { x: STREET.x - i, z: STREET.z }, i); });
  if (g.away) return;
  const score = angry ? 1 : clamp(Math.round(1 + g.sat * 4.6), 1, 5);
  s.review(score, g);
  const p = g.people[0];
  if (angry) {
    s.stats.walkouts++; s.happen(-1, 'walkout', p);
    s.icon(p, '😡', 4);
    if (s.rng.chance(0.35)) s.say(p, s.rng.pick(LINES.leave));
    const near = s.staff.find((a) => a.id === 'dan'); if (near) s.mood(near, -0.07);
  } else { s.stats.served++; if (score === 5) { s.icon(p, '⭐', 3); if (s.rng.chance(0.4)) s.happen(1, 'fiveStar', p); } }
}

export function answerPhone(s, t, a) {
  const r = s.rng.next();
  if (s.luck.good(0.6) > r) { s.say(a, 'Yes! Pick up in ten!'); const g = spawnGroup(s, 'takeaway', { items: 2 }); s.happen(1, 'phoneOrder', a); return g; }
  s.say(a, s.rng.pick(['No, this is not Domino\'s.', 'Hello? ...He hung up.', 'We don\'t need solar panels.']));
  s.mood(a, -0.04);
}

export function updateCustomers(s, dt) {
  let q = 0, w = 0, d = 0;
  for (const g of [...s.groups]) {
    const lead = g.people[0], wait = s.t - g.since;
    const arrived = lead.path.length === 0;
    let drain = 0;
    switch (g.state) {
      case 'door': {
        const i = d; d += g.people.length;
        g.people.forEach((p, k) => { const sp = doorSpot(i + k); if (!sameSpot(p, sp)) send(g, sp, k); if (!p.path.length) p.rot = Math.PI / 2; });
        drain = arrived ? 1 : 0;
        if (arrived && wait > 26 && s.freeTable() >= 0) { s.cancel(g, 'seat'); g.sat -= 0.05; s.icon(lead, '🤷', 2.5); seatGroup(s, g); }
        break;
      }
      case 'toTable':
        g.people.forEach((p, k) => { if (!p.path.length) { p.sitting = true; p.rot = TABLES[g.table].seats[k].rot; } });
        if (g.people.every((p) => p.sitting)) { setState(s, g, 'waitOrder'); s.addTask('order', g); }
        break;
      case 'waitOrder': drain = 0.8; break;
      case 'waitFood': drain = 0.62; break;
      case 'queue': {
        const i = q++, sp = queueSpot(i);
        if (!sameSpot(lead, sp)) send(g, sp);
        if (arrived) lead.rot = i ? -Math.PI / 2 : Math.PI;
        drain = arrived ? 1 : 0; break;
      }
      case 'waitBag': {
        if (g.order.packed) {
          const sp = pickupSpot;
          if (!sameSpot(lead, sp)) send(g, sp);
          else if (arrived) { taste(s, g); leave(s, g); }
        } else {
          const sp = waitSpot(w++);
          if (!sameSpot(lead, sp)) send(g, sp);
          if (arrived) lead.rot = 0.5;
          drain = 0.6;
        }
        break;
      }
      case 'ordered':
        if (s.t > g.riderAt) {
          g.away = false; lead.hidden = false; setState(s, g, 'waitBag'); s.cancel(g, 'uber');
          if (!g.order) { takeOrder(s, g, null); setState(s, g, 'waitBag'); s.icon(lead, '❓', 3); }
          if (!g.paid) { g.paid = true; earn(s, g, null); }
        }
        break;
      case 'eating':
        for (const p of g.people) p.anim = 'eat';
        if (wait > g.eatFor * (s.t > LAST_ORDERS ? 0.6 : 1)) {
          for (const p of g.people) p.anim = 'idle';
          s.tables[g.table].food = 'empty';
          setState(s, g, 'bill'); s.addTask('bill', g);
        }
        break;
      case 'bill': drain = 0.7; break;
      case 'leaving':
        if (g.people.every((p) => !p.path.length)) s.groups.splice(s.groups.indexOf(g), 1);
        break;
    }
    // Forgotten dockets surface when the customer finally says something.
    if (g.order?.lost && s.t - g.order.lostAt > 24 && !g.chasing && !g.away) {
      g.chasing = true; s.icon(lead, '🙋', 5); s.addTask('order', g); g.sat -= 0.06;
    }
    if (drain) {
      g.sat -= drain * dt * 0.0135 * (1.45 - g.patience) * (s.mods.patience ?? 1);
      if (g.sat < 0.28 && !g.warned) { g.warned = true; s.icon(lead, '😠', 4); }
      else if (g.sat < 0.48 && !g.watch) { g.watch = true; s.icon(lead, '⌚', 3); }
      if (g.sat <= 0) leave(s, g, true);
    }
    for (const p of g.people) s.walk(p, dt);
  }
}
