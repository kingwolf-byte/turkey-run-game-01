// Gobble Run — a tiny seeded random generator (mulberry32) so the screenshot
// scenes and the autopilot always play the same run from the same seed.
// Gameplay uses one of these too; nothing in the game reads Math.random.

/** Make a generator that returns a float in [0, 1) from a 32-bit seed. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `list` with the generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** A float between `low` and `high` (inclusive of low). */
export function range(rng, low, high) {
  return low + rng() * (high - low);
}
