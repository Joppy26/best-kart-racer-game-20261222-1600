// random.js - a tiny seeded generator so staged screenshots are deterministic.
export function makeSeededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function randomRange(rng, lo, hi) { return lo + rng() * (hi - lo); }
export function randomPick(rng, list) { return list[Math.floor(rng() * list.length) % list.length]; }
