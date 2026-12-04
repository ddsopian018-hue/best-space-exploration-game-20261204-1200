// The sector: starfield, asteroid hazards, and the twelve chartable sites.
import { CONFIG, SITE_DEFS } from './config.js';
import { makeRng, range } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * (CONFIG.worldRadius + 700);
    stars.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, size: range(rng, 0.6, 2.2), tw: range(rng, 0, 6.28), warm: rng() < 0.25 });
  }
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2;
    const r = range(rng, 600, CONFIG.worldRadius);
    asteroids.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, radius: range(rng, 14, 42), rot: rng() * 6.28, spin: range(rng, -0.3, 0.3) });
  }
  const sites = SITE_DEFS.map((def) => ({
    ...def,
    x: Math.cos(def.angle) * def.dist,
    y: Math.sin(def.angle) * def.dist,
    radius: def.kind === 'station' || def.kind === 'wreck' ? 30 : 52,
    charted: false,
    scanned: 0,
    visited: false,
  }));
  return { seed, stars, asteroids, sites, nebulae: buildNebulae(rng) };
}

function buildNebulae(rng) {
  const cols = ['#1b2f5e', '#3a1b5e', '#0e3a3a', '#5e2a1b'];
  const out = [];
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const r = range(rng, 300, 2200);
    out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, radius: range(rng, 260, 520), color: cols[i % cols.length] });
  }
  return out;
}

// A site is chartable when the ship is close and the scan finishes.
export function nearestSite(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

export function chartedCount(world) {
  return world.sites.filter((s) => s.charted).length;
}

export function chartPercent(world) {
  return Math.round((chartedCount(world) / world.sites.length) * 100);
}
