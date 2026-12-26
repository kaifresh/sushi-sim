// Small seeded random generator, so any story can be replayed from its seed.
export class Rng {
  constructor(seed = 1) { this.s = seed >>> 0 || 1; }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  weighted(list, w = (x) => x.weight ?? 1) {
    const total = list.reduce((n, x) => n + w(x), 0);
    let r = this.next() * total;
    for (const x of list) if ((r -= w(x)) <= 0) return x;
    return list[list.length - 1];
  }
  shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sigmoid = (x) => 1 / (1 + Math.exp(-x));
