import { STORY_DAYS, OPEN } from './config.js';
import { argue, release } from './agent.js';
import { AISLE, GALLEY, STREET, TABLES, pathTo } from './layout.js';
import { spawnGroup } from './customers.js';
import { clamp } from './rng.js';

const who = (s, id) => s.staff.find((a) => a.id === id);
export function walkTo(s, a, x, z, rot, anim = 'idle') {
  release(s, a); a.talk = null; a.talkAnim = null; a.scripted = true; a.path = pathTo(a.pos, { x, z }); a.endRot = rot; a.scriptAnim = anim;
}
const free = (s) => s.staff.forEach((a) => { a.scripted = false; a.scriptAnim = null; release(s, a); });

/* The falling out. WHEN it happens depends on how badly Mum and Gary have been
   getting along; it always happens by lunchtime on day 3.                    */
export function garyShouldLeave(s) {
  if (!s.gary || s.busyScene || s.t < 230 || s.t > 560) return false;
  if (who(s, 'mum').talk || who(s, 'gary').talk) return false;
  const r = s.relations['gary|mum'];
  return (s.day === 2 && r < -0.35 && s.t > 330) || (s.day >= 3 && (r < -0.3 || s.t > 330));
}
export function garyLeaves(s) {
  const mum = who(s, 'mum'), dan = who(s, 'dan'), toby = who(s, 'toby'), gary = who(s, 'gary');
  s.busyScene = true; s.headline('The falling out', '💔');
  walkTo(s, mum, -0.75, -1.75, Math.PI / 2, 'argue'); walkTo(s, gary, 0.25, -1.75, -Math.PI / 2, 'argue');
  walkTo(s, dan, -1.9, -1.6, Math.PI / 2, 'idle'); walkTo(s, toby, 1.35, -1.6, -Math.PI / 2, 'idle');
  s.scene.focus({ x: -0.25, z: -1.6 }, 25, 1);
  const beats = [
    [2.5, () => s.say(gary, 'I can\'t work like this.')],
    [5.5, () => s.say(mum, 'You haven\'t worked at all.')],
    [8.5, () => s.say(gary, 'I am an ARTIST.')],
    [11, () => { s.say(mum, 'You are LATE. Every day.'); s.groups.forEach((g) => s.icon(g.people[0], s.rng.pick(['👀', '🍿', '😬']), 5)); }],
    [14, () => { s.say(gary, 'Then roll your own sushi!'); gary.look = { type: 'gary', noApron: true }; s.effect('crash', gary.pos); }],
    [17, () => {
      s.staff = s.staff.filter((a) => a !== gary); s.gary = false;
      gary.scripted = true; gary.path = pathTo(gary.pos, STREET); gary.speed = 2; gary.carry = 'knife'; gary.gone = true; s.extras.push(gary);
      s.icon(gary, '😤', 6);
    }],
    [20, () => { s.scene.focus({ x: -0.7, z: -1.6 }, 9, 1); mum.scriptAnim = 'sulk'; dan.scriptAnim = 'idle'; }],
    [22, () => s.say(toby, 'He took the good knife.')],
    [25, () => { s.say(mum, '...Table two needs a dragon roll.'); }],
    [28, () => {
      s.mood(mum, -0.3); s.mood(dan, 0.08); s.mood(toby, 0.05); s.relate(mum, dan, 0.08); s.relate(mum, toby, 0.08);
      s.flags.garyLeft = s.day; s.busyScene = false; s.log('Gary walked out'); s.happen(-1, 'garyLeft', mum); free(s);
    }],
  ];
  beats.forEach(([t, f]) => s.later(t, f));
}

// Fixed beats of the 20 days. Everything between them is emergent.
export const MILESTONES = {
  1: { at: 130, name: 'First day of the rest of it', run: (s) => { s.say(who(s, 'gary'), 'Nobody touch my station.'); } },
  5: { at: 300, name: 'Toby rolls his first dragon roll', if: (s) => !s.gary, run: (s) => { const t = who(s, 'toby'); t.skill.sushi = clamp(t.skill.sushi + 0.08); s.mood(t, 0.2); s.say(t, 'It\'s... mostly a circle.'); s.scene.focus(t.pos, 6); } },
  7: { at: 150, name: 'Rent day', run: (s) => rent(s, 600) },
  8: { at: 60, name: 'Dan makes a roster', run: (s) => { s.staff.forEach((a) => { a.comms = clamp(a.comms + 0.12); s.icon(a, '📋', 4); }); s.say(who(s, 'dan'), 'It is colour-coded.'); s.flags.roster = true; } },
  10: { at: 260, name: 'Health inspector', run: (s) => {
    s.addCritter('inspector', [{ x: -3.8, z: AISLE }, { x: 0.6, z: AISLE, wait: 6, icon: '📋' }, { x: 3.3, z: GALLEY, wait: 9, icon: '🔍', do: () => {
      const mess = s.spills.length * 2 + s.tables.filter((t) => t.dirty).length + s.dishes / 6, pass = s.rng.chance(s.luck.good(clamp(0.8 - mess * 0.09, 0.1, 0.9)));
      s.later(7, () => { const m = who(s, 'mum'); if (pass) { s.say(m, 'We PASSED!'); s.staff.forEach((a) => s.mood(a, 0.25)); s.effect('confetti', m.pos); s.happen(1, 'inspection', m); } else { s.money -= 220; s.say(m, 'Two hundred for a SPONGE?'); s.staff.forEach((a) => s.mood(a, -0.18)); s.happen(-1, 'inspection', m); } });
    } }]); } },
  12: { at: 350, name: 'Gary is back (for his other knife)', run: (s) => {
    s.addCritter('gary', [{ x: -3.8, z: AISLE }, { x: 0.3, z: 0.25, rot: Math.PI, wait: 9, icon: '🔪', do: () => {
      const m = who(s, 'mum'), t = who(s, 'toby'); s.scene.focus({ x: 0.3, z: -0.5 }, 9);
      if (s.rng.chance(s.luck.good(clamp(0.5 + m.mood * 0.5)))) { s.say(m, 'We\'re doing fine, Gary.'); s.later(3, () => s.icon(t, '😎', 4)); s.staff.forEach((a) => s.mood(a, 0.18)); s.happen(1, 'garyBack', m); }
      else { s.say(m, 'Take it. And the poster.'); s.mood(m, -0.25); s.later(3, () => s.icon(t, '🫂', 4)); s.relate(m, t, 0.06); s.happen(-1, 'garyBack', m); }
    } }]); } },
  14: { at: 150, name: 'Rent day. It went up.', run: (s) => rent(s, 800) },
  16: { at: 330, name: 'The function order: forty rolls', run: (s) => { s.say(who(s, 'dan'), 'So... I said yes.'); for (let i = 0; i < 6; i++) s.later(i * 7, () => spawnGroup(s, 'takeaway', { type: 'suit', traits: { patience: 0.7, fussy: 0.4, tip: 0.5 }, items: 3 })); } },
  18: { at: 420, name: 'Mum\'s birthday (they forgot)', run: (s) => {
    const m = who(s, 'mum'), d = who(s, 'dan'), t = who(s, 'toby'); s.icon(m, '🎂', 4); s.scene.focus(m.pos, 12);
    s.later(4, () => { s.icon(d, '😱', 3); s.icon(t, '😱', 3); });
    s.later(8, () => { s.say(t, 'We made you a... sushi cake.'); s.mood(m, 0.4); s.mood(d, 0.2); s.mood(t, 0.2); s.relate(m, d, 0.1); s.relate(m, t, 0.1); s.relate(d, t, 0.1); s.effect('confetti', m.pos); s.happen(1, 'birthday', m); }); } },
  19: { at: 150, name: 'Rent is due tomorrow', run: (s) => { const m = who(s, 'mum'); s.icon(m, '🧮', 6); s.mood(m, -0.12); s.scene.focus(m.pos, 5); } },
  20: { at: 280, name: 'The critic from the paper', run: (s) => { const g = spawnGroup(s, 'dine', { type: 'critic', size: 1, traits: { patience: 0.6, fussy: 0.9, tip: 0.2 } }); g.critic = true; s.scene.focus({ x: -3.8, z: 0.6 }, 7); s.staff.forEach((a) => s.icon(a, '😳', 4)); } },
};
function rent(s, amount) {
  s.addCritter('landlord', [{ x: -4, z: AISLE }, { x: 0.8, z: 0.4, wait: 6, icon: '🏠', do: () => { s.money -= amount; s.effect('coin', { x: 2, z: 0.5 }, `-$${amount}`); const m = who(s, 'mum'); s.mood(m, s.money > 500 ? -0.05 : -0.2); s.icon(m, s.money > 500 ? '😮‍💨' : '😰', 5); } }]);
}

/* End of the day: they eat together. Who sits where depends on who is still
   speaking to whom.                                                          */
export function familyMeal(s) {
  s.gathering = true;
  const [t, u] = [TABLES[1], TABLES[2]], seats = [t.seats[0], u.seats[0], t.seats[1], u.seats[1]], alone = 4; // two little tables, side by side
  s.scene.focus({ x: (t.x + u.x) / 2, z: t.z - 0.4 }, 60, 1);
  const warmth = (a) => s.staff.filter((b) => b !== a).reduce((n, b) => n + s.rel(a, b), 0) / (s.staff.length - 1);
  s.staff.forEach((a, i) => {
    const apart = a.grudge && warmth(a) < 0.1 && !s.sulker; if (apart) s.sulker = a;
    const seat = apart ? TABLES[alone].seats[0] : seats[i];
    walkTo(s, a, seat.x, seat.z, seat.rot, 'eat'); a.sitWhenThere = true;
  });
  for (const i of [1, 2, ...(s.sulker ? [alone] : [])]) Object.assign(s.tables[i], { dirty: false, food: s.rng.pick([['katsu', 'gyoza'], ['udon', 'salmon'], ['gyoza', 'poke']]) });
  s.later(17, () => {
    const mood = s.staff.reduce((n, a) => n + a.mood, 0) / s.staff.length, profit = s.stats.take - s.fixed;
    const good = mood > 0.12, bad = mood < -0.12;
    const line = {
      good: { mum: ['Good boys.', 'Tomorrow, same again.'], dan: ['We were kind of great?', 'Nobody cried!'], toby: ['Chef Toby. Get used to it.', 'I only burnt three.'] },
      ok: { mum: ['Eat before it\'s cold.', 'We are still open.'], dan: ['Well. That was a day.', 'Could be worse.'], toby: ['Is this MY gyoza?', 'It\'s good, right? Right?'] },
      bad: { mum: ['Eat. We\'ll fix it tomorrow.', 'Everybody is fed. That\'s enough.'], dan: ['Tomorrow, then.', 'I\'m sorry I yelled.'], toby: ['...the rice was good.', 'Can we get pizza?'] },
    }[good ? 'good' : bad ? 'bad' : 'ok'];
    const order = s.rng.shuffle(s.staff.filter((a) => line[a.id])).slice(0, 2);
    order.forEach((a, i) => s.later(i * 4.5, () => s.say(a, s.rng.pick(line[a.id]), 4)));
    if (s.sulker) { const b = s.staff.find((x) => x.id === s.sulker.grudge) ?? order[0]; s.later(9, () => { s.icon(b, '🥟', 4); s.icon(s.sulker, '🥹', 4); s.relate(b, s.sulker, 0.1); s.sulker.grudge = null; }); }
    s.outcome = { good, bad, profit };
  });
}

export function ending(save) {
  const pairs = ['dan|mum', 'mum|toby', 'dan|toby'], love = pairs.reduce((n, k) => n + save.relations[k], 0) / 3;
  const rich = save.money > 1500, broke = save.money < 0, close = love > 0.45;
  if (rich && close) return { title: 'Still open. Still talking.', text: 'They hired a dishwasher. Toby is unbearable about it.' };
  if (rich) return { title: 'The shop is doing great', text: 'The family has booked one (1) day off, to apologise to each other.' };
  if (broke && close) return { title: 'The landlord gave them a month', text: 'Mum paid the first week in dragon rolls. He likes the dragon rolls.' };
  if (broke) return { title: 'It didn\'t quite work', text: 'So they bought a van. The van has no landlord.' };
  if (close) return { title: 'They made rent. Just.', text: 'Nobody got rich. Everybody got dinner.' };
  return { title: 'They made rent. Just.', text: 'Nobody is speaking, but everybody is coming in tomorrow.' };
}
