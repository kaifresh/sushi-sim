import { leave, loseOrder, spawnGroup } from './customers.js';
import { AISLE, CAT, GALLEY, STATIONS, TABLES } from './layout.js';
import { clamp } from './rng.js';

/* The scenario deck. Each day draws some CONDITIONS (true all day) and a hand
   of EVENTS (good +1 / bad -1). When an event slot comes up, the buttons tilt
   whether a good or a bad card is played. Add a card here and it joins in.   */
const everyone = (s, d) => s.staff.forEach((a) => s.mood(a, d));
const one = (s, id) => s.staff.find((a) => a.id === id) ?? s.staff[0];
const someone = (s) => s.rng.pick(s.staff);
const table = (s) => s.rng.pick(s.groups.filter((g) => g.people[0].sitting));
const at = (id) => ({ x: STATIONS[id].x, z: STATIONS[id].z });
const breakIt = (s, id, spot, icon, kind) => {
  if (s.broken[id]) return;
  s.broken[id] = true; s.effect(kind, spot); s.icon({ id: 'st-' + id, pos: { x: spot.x, z: spot.z + 0.9 } }, icon, 5);
  s.addTask('fix', { id, at: { station: id === 'sushi' ? 'fridge' : id } }); s.scene.focus(spot, 6);
};
const visitor = (s, kind, stops, opts) => s.addCritter(kind, stops, opts);
const special = (s, type, traits, o = {}) => { const g = spawnGroup(s, o.mode ?? 'dine', { type, traits: { patience: 0.5, fussy: 0.6, tip: 0.4, ...traits }, size: 1, special: type, ...o }); s.scene.focus({ x: -3.8, z: 0.7 }, 5); return g; };
const eating = (s) => s.groups.filter((g) => g.state === 'eating');
const lostable = (s) => s.groups.filter((g) => g.state === 'waitFood' && !g.order.ready && !g.order.lost);
const burst = (s, n, mode, type, gap = 2.5, o = {}) => { for (let i = 0; i < n; i++) s.later(i * gap, () => spawnGroup(s, mode, type ? { type, traits: { patience: 0.5, fussy: 0.3, tip: 0.2 }, ...o } : o)); };

export const CONDITIONS = [
  { id: 'sunny', name: 'A perfect day', icon: '☀️', weight: 3, start: (s) => { s.mods.arrivals = 1.05; } },
  { id: 'rain', name: 'Raining sideways', icon: '🌧️', weight: 2, start: (s) => { s.weather = 'rain'; s.mods.arrivals = 0.8; s.mods.uber = 1.9; s.mods.muddy = true; } },
  { id: 'heat', name: 'Forty degrees', icon: '🥵', weight: 1.5, start: (s) => { s.mods.speed = 0.92; s.mods.patience = 1.12; } },
  { id: 'holidays', name: 'School holidays', icon: '🎒', weight: 1.2, start: (s) => { s.mods.arrivals = 1.18; s.mods.student = true; } },
  { id: 'footy', name: 'Big game tonight', icon: '🏉', weight: 1, start: (s) => { s.mods.uber = 1.7; s.mods.dine = 0.85; } },
  { id: 'payday', name: 'Payday', icon: '💰', weight: 1, start: (s) => { s.mods.arrivals = 1.12; s.mods.patience = 0.9; } },
  { id: 'roadworks', name: 'Roadworks out front', icon: '🚧', weight: 1, start: (s) => { s.mods.arrivals = 0.82; } },
  { id: 'cheapfish', name: 'Good fish at the market', icon: '🐟', weight: 1, start: (s) => { s.foodCost -= 0.07; } },
  { id: 'dearfish', name: 'Salmon costs WHAT', icon: '📈', weight: 1, start: (s) => { s.foodCost += 0.07; } },
  { id: 'windy', name: 'Very windy', icon: '🍃', weight: 1, start: (s) => { s.mods.arrivals = 0.95; } },
  { id: 'fullmoon', name: 'Full moon', icon: '🌕', weight: 0.8, start: (s) => { s.mods.odd = 2; } },
  { id: 'dull', name: 'An ordinary Tuesday', icon: '😐', weight: 2, start: () => {} },
];

export const EVENTS = [
  // --- good -----------------------------------------------------------------
  { id: 'catVisit', v: 1, name: 'The neighbourhood cat drops in', run: (s) => visitor(s, 'cat', [{ x: -4, z: AISLE }, { x: -1.4, z: 0.7, wait: 7, icon: '💛', do: () => everyone(s, 0.1) }]) },
  { id: 'regularGift', v: 1, name: 'A regular brings lemons', run: (s) => { const g = special(s, 'nonna', { patience: 1, tip: 1 }, { sat: 0.25 }); s.later(9, () => { s.icon(g.people[0], '🍋', 4); s.mood(one(s, 'mum'), 0.2); s.icon(one(s, 'mum'), '🥰', 4); }); } },
  { id: 'bigTip', v: 1, name: 'Someone tips like a movie star', if: (s) => table(s), run: (s) => { const g = table(s); s.money += 45; s.effect('coin', g.people[0].pos, '+$45'); s.icon(g.people[0], '💵', 4); s.mood(one(s, 'dan'), 0.22); s.scene.focus(g.people[0].pos, 5); } },
  { id: 'influencer', v: 1, name: 'Somebody is filming their lunch', if: (s) => table(s), run: (s) => { const g = table(s); s.icon(g.people[0], '🤳', 6); s.scene.focus(g.people[0].pos, 6); s.later(30, () => burst(s, 3, 'dine', 'foodie', 6)); } },
  { id: 'goodSong', v: 1, name: 'The good song comes on', run: (s) => { s.effect('music', { x: 0, z: 0 }); everyone(s, 0.14); s.mods.dance = s.t + 14; s.staff.forEach((a) => s.icon(a, '🎵', 4)); } },
  { id: 'neighbourHelp', v: 1, name: 'The baker next door washes up', run: (s) => { s.dishes = 0; s.cancelType('wash'); visitor(s, 'baker', [{ x: STATIONS.sink.x, z: STATIONS.sink.z, wait: 8, icon: '🫧', anim: 'wash', rot: 0 }]); everyone(s, 0.06); } },
  { id: 'secondWind', v: 1, name: 'Second wind', run: (s) => { const a = someone(s); a.energy = 1; a.stress *= 0.3; s.mood(a, 0.25); s.icon(a, '⚡', 4); s.scene.focus(a.pos, 4); } },
  { id: 'cateringSmall', v: 1, name: 'The office upstairs orders lunch', run: (s) => burst(s, 3, 'takeaway', 'suit', 3) },
  { id: 'kidDrawing', v: 1, name: 'A kid draws the shop', if: (s) => table(s), run: (s) => { const g = table(s); s.icon(g.people[0], '🖍️', 5); s.drawings++; everyone(s, 0.08); s.scene.focus(g.people[0].pos, 5); } },
  { id: 'mumHum', v: 1, name: 'Mum is humming', run: (s) => { const a = one(s, 'mum'); s.mood(a, 0.2); s.icon(a, '🎶', 5); s.staff.forEach((b) => b !== a && s.mood(b, 0.08)); s.scene.focus(a.pos, 5); } },
  { id: 'fruitPlate', v: 1, name: 'Mum cuts fruit for the boys', run: (s) => { const a = one(s, 'mum'); s.say(a, 'Eat. You look thin.'); ['dan', 'toby'].forEach((id) => { const b = one(s, id); b.energy = Math.min(1, b.energy + 0.15); s.mood(b, 0.14); s.relate(a, b, 0.05); s.icon(b, '🍉', 5); }); s.scene.focus(a.pos, 5); } },
  { id: 'brothersBit', v: 1, name: 'The brothers have a bit', run: (s) => { const a = one(s, 'dan'), b = one(s, 'toby'); s.relate(a, b, 0.09); s.say(a, 'Yes, chef.'); s.later(2.2, () => s.say(b, 'Don\'t call me chef.')); s.later(4.4, () => s.say(a, 'Yes, chef.')); s.mood(a, 0.15); s.mood(b, 0.15); s.scene.focus(b.pos, 7); } },
  { id: 'coldDrinks', v: 1, name: 'Free drinks from the supplier', run: (s) => { s.staff.forEach((a) => { a.energy = Math.min(1, a.energy + 0.12); s.icon(a, '🧋', 4); s.mood(a, 0.08); }); } },
  { id: 'proposal', v: 1, name: 'He is getting down on one knee', if: (s) => s.groups.some((g) => g.people.length === 2 && g.people[0].sitting), run: (s) => { const g = s.groups.find((g) => g.people.length === 2 && g.people[0].sitting); s.icon(g.people[1], '💍', 5); s.later(4, () => { s.icon(g.people[0], '😭', 5); s.effect('hearts', g.people[0].pos); g.sat = 1; everyone(s, 0.15); }); s.scene.focus(g.people[0].pos, 9); } },
  { id: 'luckyCatWink', v: 1, name: 'Did the lucky cat just wink?', run: (s) => { s.catWink = s.t + 4; s.scene.focus(CAT, 5); const a = one(s, 'dan'); s.icon(a, '👁️', 3); a.energy = 1; } },
  { id: 'dogInWindow', v: 1, name: 'A dog in the window', run: (s) => { visitor(s, 'dog', [{ x: -4.1, z: 0.6, wait: 9, icon: '🐶', do: () => { s.mood(one(s, 'dan'), 0.2); s.groups.forEach((g) => { g.sat += 0.05; }); } }]); } },
  { id: 'perfectRice', v: 1, name: 'The rice is perfect today', run: (s) => { s.rice = 30; s.cancelType('rice'); s.mood(one(s, 'mum'), 0.18); s.icon(one(s, 'mum'), '🍚', 4); s.say(one(s, 'mum'), 'Look at this rice.'); s.scene.focus(one(s, 'mum').pos, 5); } },
  { id: 'polite', v: 1, name: 'Everyone is being very patient', run: (s) => { s.groups.forEach((g) => { g.sat = Math.min(1, g.sat + 0.15); g.warned = false; s.icon(g.people[0], '😊', 3); }); } },
  { id: 'knifeSharp', v: 1, name: 'The knife man came', run: (s) => { s.mods.speed = (s.mods.speed ?? 1) * 1.1; s.icon(one(s, 'mum'), '🔪', 4); s.mood(one(s, 'mum'), 0.1); } },
  { id: 'foundMoney', v: 1, name: 'Fifty dollars in the old apron', run: (s) => { s.money += 50; const a = one(s, 'toby'); s.icon(a, '🤑', 4); s.effect('coin', a.pos, '+$50'); s.mood(a, 0.15); s.scene.focus(a.pos, 4); } },
  { id: 'broomPost', v: 1, name: 'The post arrives by broom', run: (s) => visitor(s, 'broompost', [{ x: -4, z: AISLE }, { x: 0.3, z: 0.25, rot: 0.6, wait: 7, icon: '📮', anim: 'wave', do: () => { const a = one(s, 'mum'); s.later(1.5, () => s.say(a, 'You flew here? Have a gyoza.')); s.money += 35; s.effect('coin', a.pos, '+$35'); s.mood(a, 0.18); s.icon(one(s, 'toby'), '🧹', 4); } }], { fly: 0.55, speed: 2 }) },
  { id: 'grandmaRecipe', v: 1, name: 'Grandma\'s recipe was behind the fridge', run: (s) => { const m = one(s, 'mum'), t = one(s, 'toby'); s.icon(m, '📜', 4); s.scene.focus(m.pos, 7); s.later(2, () => s.say(m, 'She wrote "more ginger". Twice.')); t.skill.hot = clamp(t.skill.hot + 0.04); s.mood(m, 0.2); s.mood(t, 0.12); s.relate(m, t, 0.06); } },
  { id: 'violinist', v: 1, name: 'A violinist stops at the door', run: (s) => visitor(s, 'busker', [{ x: -3.9, z: 0.85, rot: 0.7, wait: 13, icon: '🎻', anim: 'violin', do: () => { s.effect('music', { x: 0, z: 0 }); s.groups.forEach((g) => { g.sat = clamp(g.sat + 0.12); }); everyone(s, 0.1); } }]) },
  { id: 'birthdayTable', v: 1, name: 'It is somebody\'s birthday', if: (s) => table(s), run: (s) => { const g = table(s), p = g.people[0]; s.icon(p, '🎂', 7); s.scene.focus(p.pos, 8); s.later(2, () => { s.effect('confetti', p.pos); g.sat = 1; s.groups.forEach((o) => o !== g && o.people[0].sitting && s.icon(o.people[0], '👏', 3)); s.staff.forEach((a) => s.icon(a, '👏', 3)); everyone(s, 0.08); }); } },
  { id: 'fisherman', v: 1, name: 'A fisherman with too much tuna', run: (s) => visitor(s, 'fisher', [{ x: -4, z: AISLE }, { x: -0.2, z: 0.25, rot: 0.5, wait: 7, icon: '🐟', carry: 'fish', do: () => { const a = one(s, 'mum'); s.say(a, 'For US? For FREE?'); s.foodCost = Math.max(0.1, s.foodCost - 0.05); s.mods.error = (s.mods.error ?? 0) - 0.03; s.mood(a, 0.2); } }]) },
  { id: 'flowers', v: 1, name: 'The florist had leftovers', run: (s) => { visitor(s, 'florist', [{ x: -0.2, z: 0.25, rot: 0.4, wait: 5, icon: '💐', carry: 'flowers', do: () => { s.decor.flowers = true; s.effect('petals', { x: -0.5, z: -0.7 }); s.mods.patience = (s.mods.patience ?? 1) * 0.85; everyone(s, 0.07); } }]); } },
  { id: 'tidyTables', v: 1, name: 'The customers stacked their own plates', run: (s) => { s.tables.forEach((t) => { if (!t.group) { t.dirty = false; t.food = null; } }); s.cancelType('clear'); const d = one(s, 'dan'); d.stress *= 0.5; s.mood(d, 0.2); s.say(d, 'I could cry. In a good way.'); s.scene.focus(d.pos, 5); } },
  { id: 'inSync', v: 1, name: 'For one minute, it all just works', run: (s) => { s.mods.boostUntil = s.t + 45; const [a, b, c] = ['mum', 'dan', 'toby'].map((id) => one(s, id)); s.staff.forEach((p) => { p.stress *= 0.4; p.feudUntil = Math.max(p.feudUntil, s.t + 45); s.icon(p, '✨', 4); s.effect('sparkle', p.pos); }); s.relate(a, b, 0.04); s.relate(a, c, 0.04); s.relate(b, c, 0.04); s.caption('Nobody said a word'); } },
  { id: 'schoolChoir', v: 1, name: 'The school choir wants snacks', run: (s) => { burst(s, 4, 'takeaway', 'student', 2.2, { sat: 0.2, items: 1 }); s.later(10, () => { s.effect('music', { x: 0, z: 0 }); s.groups.filter((g) => g.type.id === 'student').forEach((g) => s.icon(g.people[0], '🎶', 4)); everyone(s, 0.08); }); } },
  { id: 'oldPhoto', v: 1, name: 'A photo of the shop from 1987', run: (s) => { const g = special(s, 'nonna', { patience: 1, tip: 0.8 }, { sat: 0.25 }), m = one(s, 'mum'); s.later(10, () => { s.icon(g.people[0], '📷', 4); s.decor.photo = true; s.say(m, 'Look at my HAIR.'); s.icon(one(s, 'dan'), '😂', 4); s.icon(one(s, 'toby'), '😂', 4); s.mood(m, 0.22); ['dan', 'toby'].forEach((id) => { s.relate(m, one(s, id), 0.05); s.mood(one(s, id), 0.1); }); s.scene.focus(m.pos, 6); }); } },
  // --- bad ------------------------------------------------------------------
  { id: 'ibis', v: -1, name: 'A bin chicken has entered the shop', run: (s) => visitor(s, 'ibis', [{ x: -4, z: AISLE }, { x: -1.4, z: 0.6, wait: 2 }, { x: 1.25, z: 0.75, wait: 5, icon: '🍣', do: () => { s.money -= 12; s.groups.forEach((g) => s.rng.chance(0.4) && s.icon(g.people[0], '😱', 3)); } }], { shoo: true, speed: 1.3 }) },
  { id: 'cockroach', v: -1, name: 'We do not talk about what that was', run: (s) => visitor(s, 'roach', [{ x: 2.2, z: AISLE }, { x: -1.2, z: 0.2 }, { x: -1.35, z: 0.95 }, { x: -3.6, z: AISLE, do: () => { const g = table(s); if (g) { g.sat -= 0.15; s.icon(g.people[0], '😱', 4); } } }], { shoo: true, speed: 3.2, from: { x: 1.5, z: GALLEY } }) },
  { id: 'fridge', v: -1, name: 'The fridge is making The Noise', run: (s) => breakIt(s, 'sushi', at('fridge'), '🧊', 'spark') },
  { id: 'gasOut', v: -1, name: 'The stove has given up', run: (s) => breakIt(s, 'hot', at('hot'), '💨', 'smoke') },
  { id: 'riceGone', v: -1, name: 'Nobody put the rice on', run: (s) => { s.rice = 0; s.staff.forEach((a) => s.icon(a, '🍚', 2)); s.say(one(s, 'mum'), 'WHO was on rice?'); s.scene.focus(at('rice'), 5); } },
  { id: 'eftpos', v: -1, name: 'The card machine is "updating"', run: (s) => { const a = one(s, 'dan'); s.icon(a, '⏳', 6); s.mood(a, -0.12); s.say(a, 'Do you have... cash?'); s.mods.billSlow = s.t + 40; s.groups.forEach((g) => { if (g.state === 'bill' || g.state === 'queue') g.sat -= 0.12; }); s.scene.focus(a.pos, 5); } },
  { id: 'rush', v: -1, name: 'A whole bus just pulled up', run: (s) => burst(s, 5, 'dine', null, 3) },
  { id: 'uberStorm', v: -1, name: 'Ding. Ding. Ding. Ding.', run: (s) => burst(s, 5, 'uber', null, 1.6) },
  { id: 'spillDrink', v: -1, name: 'Miso everywhere', if: (s) => table(s), run: (s) => { const g = table(s), p = g.people[0]; s.spill({ x: p.pos.x - 0.6, z: 0.9 }, 'soup'); s.icon(p, '😳', 4); g.sat -= 0.05; s.scene.focus(p.pos, 5); } },
  { id: 'allergy', v: -1, name: 'Is there fish in the sushi?', if: (s) => table(s), run: (s) => { const g = table(s), a = one(s, 'dan'); s.say(g.people[0], 'Is there FISH in this?'); s.later(2.6, () => s.say(a, '...')); s.mood(a, -0.12); s.scene.focus(g.people[0].pos, 6); } },
  { id: 'badReview', v: -1, name: 'One star: "too much rice"', run: (s) => { s.review(1); const a = one(s, 'dan'); s.icon(a, '⭐', 4); s.say(a, '"Too much rice."'); s.mood(a, -0.18); s.scene.focus(a.pos, 5); } },
  { id: 'landlord', v: -1, name: 'The landlord is "just passing"', run: (s) => { visitor(s, 'landlord', [{ x: -4, z: AISLE }, { x: 1.2, z: 0.4, wait: 7, icon: '🧐', do: () => { const a = one(s, 'mum'); s.mood(a, -0.2); s.icon(a, '😰', 5); } }]); } },
  { id: 'powerCut', v: -1, name: 'Lights out', run: (s) => { s.dark = s.t + 14; everyone(s, -0.05); s.staff.forEach((a) => s.icon(a, '🔦', 4)); s.mods.slowUntil = s.t + 14; } },
  { id: 'cutFinger', v: -1, name: 'A very small cut', run: (s) => { const a = one(s, 'toby'); s.icon(a, '🩹', 6); s.say(a, 'Tell my story.'); a.talk = { until: s.t + 6, with: null, anim: 'sulk' }; s.mood(a, -0.08); s.scene.focus(a.pos, 6); } },
  { id: 'phoneStorm', v: -1, name: 'Everyone is calling at once', run: (s) => { for (let i = 0; i < 3; i++) s.later(i * 9, () => s.addTask('phone', { n: i })); } },
  { id: 'fussy', v: -1, name: 'A man who has been to Japan once', run: (s) => { const g = special(s, 'suit', { patience: 0.1, fussy: 1 }); s.later(12, () => s.say(g.people[0], 'In KYOTO, they...')); } },
  { id: 'wrongDelivery', v: -1, name: 'Forty kilos of the wrong fish', run: (s) => { s.money -= 60; visitor(s, 'courier', [{ x: 0.6, z: AISLE, wait: 5, icon: '📦', do: () => { const a = one(s, 'mum'); s.say(a, 'I ordered FOUR.'); s.mood(a, -0.15); } }]); } },
  { id: 'exCall', v: -1, name: 'Toby gets a text', run: (s) => { const a = one(s, 'toby'); s.icon(a, '💔', 6); s.mood(a, -0.28); s.scene.focus(a.pos, 5); } },
  { id: 'kidsRun', v: -1, name: 'Zoomies', run: (s) => { visitor(s, 'kid', [{ x: 3.9, z: AISLE }, { x: -3.6, z: 0.8 }, { x: 3.9, z: 0.7 }, { x: -3.8, z: AISLE }, { x: 3.7, z: 0.9 }], { speed: 3.2, shoo: true }); one(s, 'dan').stress += 0.15; } },
  { id: 'plateTower', v: -1, name: 'The plate tower was too tall', run: (s) => { s.effect('crash', at('sink')); s.money -= 25; s.dishes += 3; s.spill({ x: STATIONS.sink.x - 1, z: GALLEY }, 'plates'); s.staff.forEach((a) => s.icon(a, '😬', 3)); s.scene.focus(at('sink'), 5); } },
  { id: 'greaseFire', v: -1, name: 'A small, manageable fire', run: (s) => { s.effect('fire', { x: STATIONS.hot.x, z: -0.95 }); breakIt(s, 'hot', at('hot'), '🔥', 'smoke'); s.say(one(s, 'toby'), 'It\'s fine! It\'s FINE.'); } },
  { id: 'parking', v: -1, name: 'Dan\'s car is getting a ticket', run: (s) => { const a = one(s, 'dan'); s.money -= 40; s.say(a, 'Is that MY car?'); s.mood(a, -0.2); s.scene.focus(a.pos, 5); } },
  { id: 'seagull', v: -1, name: 'A seagull has chosen table service', if: (s) => eating(s).length > 0, run: (s) => { const g = s.rng.pick(eating(s)), t = TABLES[g.table]; visitor(s, 'seagull', [{ x: t.x, z: t.z - 0.05, rot: -0.5, wait: 3, icon: '🍣', do: () => { if (g.state !== 'eating') return; s.tables[g.table].food = 'empty'; g.sat = clamp(g.sat - 0.15); g.eatFor = Math.min(g.eatFor, s.t - g.since + 6); g.people.forEach((p) => s.icon(p, '😱', 4)); s.effect('feathers', t); s.money -= 8; } }], { fly: 0.78, speed: 4, shoo: true }); } },
  { id: 'sinkBurst', v: -1, name: 'The tap came off in someone\'s hand', run: (s) => { breakIt(s, 'sink', at('sink'), '🚿', 'splash'); s.spill({ x: STATIONS.sink.x - 0.5, z: GALLEY }, 'soup'); const a = one(s, 'toby'); s.say(a, 'It was like that!'); s.mood(a, -0.08); } },
  { id: 'coffeeSoy', v: -1, name: 'That was not soy sauce. That was coffee.', if: (s) => eating(s).length > 0, run: (s) => { const hit = s.rng.shuffle(eating(s)).slice(0, 2); hit.forEach((g) => { g.sat = clamp(g.sat - 0.14); g.people.forEach((p) => { s.icon(p, '🤢', 5); p.shake = s.t + 2; }); }); s.later(2.5, () => s.say(one(s, 'dan'), 'Who filled the little fish?')); s.mood(one(s, 'dan'), -0.1); s.scene.focus(hit[0].people[0].pos, 6); } },
  { id: 'smokeAlarm', v: -1, name: 'The smoke alarm has opinions', run: (s) => { const a = one(s, 'toby'); s.staff.forEach((b) => { b.stress = clamp(b.stress + 0.15); s.icon(b, '🚨', 4); }); s.groups.forEach((g) => { g.sat -= 0.04; if (g.people[0].sitting) s.icon(g.people[0], '🙉', 5); }); s.effect('smoke', a.pos); a.talk = { until: s.t + 6, with: null, anim: 'fan' }; s.say(a, 'It\'s STEAM. It\'s just STEAM.'); s.scene.focus(a.pos, 7); } },
  { id: 'dineDash', v: -1, name: 'They left without paying', if: (s) => eating(s).length > 0, run: (s) => { const g = s.rng.pick(eating(s)), d = one(s, 'dan'), lost = g.wants.reduce((n, i) => n + i.menu.price, 0); s.scene.focus(g.people[0].pos, 6); g.sat = 0.5; leave(s, g); g.people.forEach((p) => { p.speed = 2.9; s.icon(p, '💨', 4); }); s.money -= Math.round(lost * s.foodCost); s.later(2, () => s.say(d, 'HEY! ...they even took the soy fish.')); s.mood(d, -0.18); } },
  { id: 'docketsBlown', v: -1, name: 'The wind took the dockets', if: (s) => lostable(s).length > 0, run: (s) => { s.rng.shuffle(lostable(s)).slice(0, 2).forEach((g) => loseOrder(s, g)); s.effect('paper', at('pass')); s.staff.forEach((a) => s.icon(a, '🧾', 3)); s.say(one(s, 'mum'), 'Who ordered WHAT?'); everyone(s, -0.05); s.scene.focus(at('pass'), 6); } },
  { id: 'wobblyTable', v: -1, name: 'The wobbly table finally wobbled', if: (s) => table(s), run: (s) => { const g = table(s), t = TABLES[g.table], p = g.people[0]; s.effect('crash', t); s.spill({ x: t.x + 0.4, z: 0.9 }, 'soup'); g.sat = clamp(g.sat - 0.1); g.people.forEach((q) => s.icon(q, '😳', 4)); s.addTask('fix', { id: `table${g.table}`, at: { spots: t.stands } }); s.scene.focus(p.pos, 6); } },
  { id: 'doubleBooked', v: -1, name: 'Two bookings, one table', run: (s) => { burst(s, 2, 'dine', 'suit', 1.2, { size: 2, traits: { patience: 0.15, fussy: 0.6, tip: 0.1 } }); const d = one(s, 'dan'); s.later(7, () => { s.say(d, 'Seven o\'clock. Both of you. Great.'); d.stress = clamp(d.stress + 0.2); s.mood(d, -0.12); }); s.scene.focus({ x: -4.2, z: 0.9 }, 9); } },
  { id: 'rivalShop', v: -1, name: 'Half price sushi across the road', run: (s) => { s.mods.rivalUntil = s.t + 70; s.groups.filter((g) => ['door', 'queue'].includes(g.state)).slice(0, 2).forEach((g) => { s.icon(g.people[0], '👋', 3); leave(s, g, true); }); const m = one(s, 'mum'); s.say(m, 'Half price. Half FISH.'); everyone(s, -0.08); s.scene.focus(m.pos, 5); } },
  { id: 'onions', v: -1, name: 'Toby is chopping onions', run: (s) => { s.mods.slowUntil = s.t + 16; s.staff.forEach((a) => s.icon(a, '😭', 6)); const t = one(s, 'toby'); s.say(t, 'I\'m not crying. It\'s art.'); s.later(4, () => s.groups.filter((g) => g.people[0].sitting).slice(0, 3).forEach((g) => { s.icon(g.people[0], '😢', 4); g.sat -= 0.04; })); s.scene.focus(t.pos, 7); } },
];
