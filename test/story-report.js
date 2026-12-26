// Fast-forward whole 20-day stories and print what emerged: npm run story [luck] [seeds]
import { Sim, newStory } from '../src/sim/sim.js';
export function runStory(seed, press = 0) {
  let save = newStory(seed), sim;
  for (let d = 0; d < 20; d++) {
    sim = new Sim(save); let n = 0;
    while (!sim.over) { sim.step(1 / 20); if (press && n++ % 100 === 0) sim.press(press); if (sim.fx.length) sim.fx.length = 0; }
    save = sim.next;
  }
  return { save, finale: sim.finale };
}
if (process.argv[1].endsWith('story-report.js')) {
  const press = +(process.argv[2] ?? 0), seeds = +(process.argv[3] ?? 1);
  for (let k = 1; k <= seeds; k++) {
    const { save, finale } = runStory(k * 101, press);
    if (seeds === 1) console.table(save.history.map((h) => ({ day: h.day, profit: h.profit, served: h.served, walk: h.walkouts, stars: +h.rating.toFixed(2), mood: +h.mood.toFixed(2), help: h.stats.helps, argue: h.stats.arguments, up: h.stats.makeups, dup: h.stats.duplicates, err: h.stats.mistakes, forgot: h.stats.forgotten, good: h.stats.good, bad: h.stats.bad })));
    console.log(k, 'Gary left day', save.flags.garyLeft, '$', save.money, Object.entries(save.relations).map(([a, v]) => `${a} ${v.toFixed(2)}`).join('  '), '→', finale.title);
  }
}
