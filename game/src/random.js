// Quorble Cup — random.js
// One job: a tiny seeded random generator so screenshot presets and the
// crowd render exactly the same way every time they are opened.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandom(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
