import { TABLES, around } from './layout.js';
import { completeItem, takeOrder, serveOrder, packOrder, payBill, seatGroup, loseOrder, answerPhone } from './customers.js';

const st = (id) => () => ({ station: id });
const tableStand = (t) => ({ spots: TABLES[t.ref.table].stands });
const beside = (p) => ({ spots: around(p).slice(1).map((q) => ({ ...q, rot: Math.atan2(p.x - q.x, p.z - q.z) })) });

/* Every job in the shop. base = importance, urgency = seconds until it feels
   twice as important, stages = places to go and seconds of work at each.     */
export const TASKS = {
  seat: { icon: '🙋', base: 1.0, urgency: 9, skill: 'service', stages: [{ at: st('door'), work: 1.2, anim: 'wave' }],
    ready: (s) => s.freeTable() >= 0, done: (s, t) => seatGroup(s, t.ref) },
  order: { icon: '📝', base: 1.0, urgency: 14, skill: 'service', stages: [{ at: (t) => t.ref.table >= 0 ? tableStand(t) : beside(t.ref.people[0].pos), work: 3.6, anim: 'write' }],
    done: (s, t, a) => takeOrder(s, t.ref, a), fail: [
      { w: 2, id: 'forgotDocket', icon: '🫠', run: (s, t, a) => { takeOrder(s, t.ref, a); loseOrder(s, t.ref); } },
      { w: 2, id: 'wrongOrder', icon: '❌', run: (s, t, a) => { takeOrder(s, t.ref, a); t.ref.order.wrong = true; } }] },
  counter: { icon: '🧾', base: 1.05, urgency: 12, skill: 'service', stages: [{ at: st('register'), work: 3.6, anim: 'type' }],
    done: (s, t, a) => takeOrder(s, t.ref, a), fail: [
      { w: 2, id: 'forgotDocket', icon: '🫠', run: (s, t, a) => { takeOrder(s, t.ref, a); loseOrder(s, t.ref); } },
      { w: 2, id: 'wrongOrder', icon: '❌', run: (s, t, a) => { takeOrder(s, t.ref, a); t.ref.order.wrong = true; } }] },
  uber: { icon: '📲', base: 0.85, urgency: 14, skill: 'service', stages: [{ at: st('tablet'), work: 1.6, anim: 'type' }],
    done: (s, t, a) => takeOrder(s, t.ref, a) },
  sushi: { icon: '🍣', base: 1.0, urgency: 20, skill: 'sushi', stages: [{ at: st('sushi'), work: 9, anim: 'chop' }],
    ready: (s) => s.rice > 0 && s.fish > 0 && !s.broken.sushi, done: (s, t, a, q) => { s.rice--; s.fish--; completeItem(s, t, a, q); }, fail: [
      { w: 3, id: 'wonkyRoll', icon: '🫣', run: (s, t, a) => { s.rice--; completeItem(s, t, a, 0.25); } },
      { w: 1, id: 'wasabiBomb', icon: '🥵', run: (s, t, a) => { s.rice--; t.ref.wasabi = true; completeItem(s, t, a, 0.35); } },
      { w: 1.5, id: 'droppedFood', icon: '💥', redo: true, run: (s, t, a) => s.spill(a.pos, 'food') }] },
  hot: { icon: '🍳', base: 1.0, urgency: 20, skill: 'hot', stages: [{ at: st('hot'), work: 9, anim: 'wok' }],
    ready: (s) => !s.broken.hot, done: completeItem, fail: [
      { w: 3, id: 'burnt', icon: '🔥', redo: true, run: (s, t, a) => s.effect('smoke', a.pos) },
      { w: 2, id: 'tooSalty', icon: '🧂', run: (s, t, a) => completeItem(s, t, a, 0.3) }] },
  serve: { icon: '🍽️', base: 1.15, urgency: 9, skill: 'service', stages: [
    { at: st('pass'), work: 0.6, anim: 'reach' }, { at: tableStand, work: 0.7, anim: 'reach', carry: 'plate' }],
    done: (s, t, a) => serveOrder(s, t.ref, a), fail: [
      { w: 1, id: 'droppedPlate', icon: '💥', run: (s, t, a) => { s.spill(a.pos, 'food'); s.money -= 6; s.effect('crash', a.pos); t.ref.order.remake(s); } },
      { w: 2, id: 'wrongTable', icon: '🤦', redo: true, run: (s, t) => { t.ref.sat -= 0.06; t.at = s.t + 3; } }] },
  pack: { icon: '🛍️', base: 1.05, urgency: 10, skill: 'service', stages: [
    { at: st('pass'), work: 1.8, anim: 'reach' }, { at: st('shelf'), work: 0.6, anim: 'reach', carry: 'bag' }],
    ready: (s) => s.packs > 0, leave: (s, t, stage) => { if (stage === 0) s.packs--; },
    done: (s, t, a) => packOrder(s, t.ref, a), fail: [
      { w: 2, id: 'noChopsticks', icon: '🥢', run: (s, t, a) => { t.ref.sat -= 0.2; packOrder(s, t.ref, a); } },
      { w: 1, id: 'wrongBag', icon: '🤦', redo: true, run: (s, t) => { t.ref.sat -= 0.1; } }] },
  bill: { icon: '💳', base: 0.95, urgency: 12, skill: 'service', stages: [{ at: tableStand, work: 2.2, anim: 'type' }],
    done: (s, t, a) => payBill(s, t.ref, a), fail: [
      { w: 1, id: 'undercharged', icon: '🫠', run: (s, t, a) => { s.money -= 9; payBill(s, t.ref, a); } }] },
  clear: { icon: '🧽', base: 0.7, urgency: 16, skill: 'clean', stages: [
    { at: tableStand, work: 2.4, anim: 'wipe' }, { at: st('sink'), work: 0.5, anim: 'reach', carry: 'dishes' }],
    leave: (s, t, stage) => { if (stage === 0) { t.ref.state.dirty = false; } },
    done: (s) => { s.dishes += 2; }, fail: [
      { w: 1, id: 'smashed', icon: '💥', run: (s, t, a) => { s.money -= 8; s.effect('crash', a.pos); s.spill(a.pos, 'plates'); } }] },
  wash: { icon: '🫧', base: 0.65, urgency: 25, skill: 'clean', stages: [{ at: st('sink'), work: 7, anim: 'wash' }],
    ready: (s) => !s.broken.sink, done: (s) => { s.dishes = Math.max(0, s.dishes - 9); } },
  rice: { icon: '🍚', base: 1.1, urgency: 14, skill: 'sushi', stages: [{ at: st('rice'), work: 5, anim: 'reach' }],
    done: (s) => { s.rice = 26; }, fail: [
      { w: 1, id: 'mushyRice', icon: '😬', run: (s) => { s.rice = 12; } },
      { w: 1, id: 'forgotSwitch', icon: '🫠', redo: true, run: () => {} }] },
  // Bags, boxes and chopsticks live in the storeroom; fish and greens in the fridges.
  restock: { icon: '📦', base: 1.1, urgency: 12, skill: 'clean', stages: [
    { at: st('store'), work: 3, anim: 'rummage' }, { at: st('shelf'), work: 1, anim: 'reach', carry: 'box' }], done: (s) => { s.packs = 12; } },
  fetch: { icon: '🐟', base: 1.1, urgency: 12, skill: 'sushi', stages: [
    { at: st('fridge'), work: 2.4, anim: 'rummage' }, { at: st('sushi'), work: 0.8, anim: 'reach', carry: 'crate' }], done: (s) => { s.fish = 14; } },
  mop: { icon: '🧹', base: 0.7, urgency: 12, skill: 'clean', stages: [{ at: (t) => t.ref, work: 3.2, anim: 'mop' }],
    done: (s, t) => { s.spills = s.spills.filter((x) => x !== t.ref); } },
  phone: { icon: '☎️', base: 1.0, urgency: 8, skill: 'service', life: 18, stages: [{ at: st('register'), work: 3.5, anim: 'phone' }],
    done: (s, t, a) => answerPhone(s, t, a), expire: (s) => s.happen(-1, 'missedCall') },
  fix: { icon: '🔧', base: 1.15, urgency: 9, skill: 'clean', stages: [{ at: (t) => t.ref.at, work: 8, anim: 'fix' }],
    done: (s, t, a) => { s.broken[t.ref.id] = false; s.happen(1, 'fixed', a); }, fail: [
      { w: 1, id: 'fixedItWorse', icon: '⚡', redo: true, run: (s, t, a) => s.effect('spark', a.pos) }] },
  shoo: { icon: '👋', base: 1.2, urgency: 5, skill: 'service', stages: [{ at: (t) => ({ follow: t.ref }), work: 2, anim: 'wave' }],
    done: (s, t) => { t.ref.shooed = true; } },
  prep: { icon: '🔪', base: 0.8, urgency: 30, skill: 'clean', stages: [{ at: (t) => t.ref.at, work: 7, anim: 'chop' }],
    animOf: (t) => t.ref.anim, done: (s) => { s.prepared++; } },
};
