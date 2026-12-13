// Seeded randomness: the same seed always deals the same day, which keeps
// screenshot scenes and the logic self-test reproducible.

export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const range = (rng, lo, hi) => lo + rng() * (hi - lo);
export const intRange = (rng, lo, hi) => Math.floor(range(rng, lo, hi + 1));
export const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
export const chance = (rng, p) => rng() < p;

// Weighted choice over [{weight, ...}] entries; returns the chosen entry.
export function weightedPick(rng, entries) {
  let total = 0;
  for (const e of entries) total += Math.max(0, e.weight);
  let roll = rng() * total;
  for (const e of entries) {
    roll -= Math.max(0, e.weight);
    if (roll <= 0) return e;
  }
  return entries[entries.length - 1];
}
