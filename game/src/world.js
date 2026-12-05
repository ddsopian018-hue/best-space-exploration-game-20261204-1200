// A sector: starfield, nebulae, asteroids, stations, wrecks, rescue pods
// and the warp gate. Built from a seed, so the same seed always deals
// the same sector — screenshots and replays agree.
import { CONFIG, SECTORS, STATIONS, WRECK_NAMES, SALVAGE_FINDS } from './config.js';
import { makeRng, pick, range, randInt, shuffle } from './random.js';

export function buildSector(seed, index) {
  const rng = makeRng(seed * 31 + index * 977 + 13);
  const def = SECTORS[index];
  const stars = [];
  for (let i = 0; i < 560; i++) {
    stars.push({
      x: range(rng, -CONFIG.worldW / 2 - 500, CONFIG.worldW / 2 + 500),
      y: range(rng, -CONFIG.worldH / 2 - 500, CONFIG.worldH / 2 + 500),
      size: range(rng, 0.6, 2.4), tw: range(rng, 0, 6.28), warm: rng() < 0.22,
    });
  }
  const nebulae = [];
  const nebCols = ['#1b2f5e', '#3a1b5e', '#0e3a3a', '#5e2a1b', '#2a1b4e'];
  for (let i = 0; i < 8; i++) {
    nebulae.push({
      x: range(rng, -CONFIG.worldW / 2, CONFIG.worldW / 2),
      y: range(rng, -CONFIG.worldH / 2, CONFIG.worldH / 2),
      radius: range(rng, 280, 560), color: nebCols[i % nebCols.length],
    });
  }
  const asteroids = [];
  for (let i = 0; i < def.asteroids; i++) {
    asteroids.push({
      x: range(rng, -CONFIG.worldW / 2 + 120, CONFIG.worldW / 2 - 120),
      y: range(rng, -CONFIG.worldH / 2 + 120, CONFIG.worldH / 2 - 120),
      radius: range(rng, 14, 44), rot: rng() * 6.28, spin: range(rng, -0.35, 0.35), hit: false,
    });
  }
  const stations = STATIONS.slice(0, index === 0 ? 1 : 2).map((s, i) => ({
    ...s,
    x: i === 0 ? -CONFIG.worldW / 2 + 320 : CONFIG.worldW / 2 - 320,
    y: i === 0 ? -CONFIG.worldH / 2 + 300 : CONFIG.worldH / 2 - 300,
    radius: 58,
  }));
  const wreckNames = shuffle(rng, WRECK_NAMES);
  const wrecks = [];
  for (let i = 0; i < def.wrecks; i++) {
    wrecks.push({
      name: wreckNames[i % wreckNames.length],
      find: pick(rng, SALVAGE_FINDS),
      x: range(rng, -CONFIG.worldW / 2 + 200, CONFIG.worldW / 2 - 200),
      y: range(rng, -CONFIG.worldH / 2 + 200, CONFIG.worldH / 2 - 200),
      radius: 30, stripped: false, value: randInt(rng, 22, 48), parts: randInt(rng, 2, 5),
      rot: rng() * 6.28,
    });
  }
  const pods = [];
  for (let i = 0; i < def.pods; i++) {
    pods.push({
      name: 'Escape Pod',
      x: range(rng, -CONFIG.worldW / 2 + 240, CONFIG.worldW / 2 - 240),
      y: range(rng, -CONFIG.worldH / 2 + 240, CONFIG.worldH / 2 - 240),
      radius: 16, rescued: false, drift: rng() * 6.28,
    });
  }
  const gate = {
    x: CONFIG.worldW / 2 - 180, y: -CONFIG.worldH / 2 + 180,
    radius: 64, open: false,
  };
  const planets = [
    { x: -CONFIG.worldW / 2 + 700, y: CONFIG.worldH / 2 - 420, radius: 150, color: '#c96a3a', ring: true },
    { x: CONFIG.worldW / 2 - 900, y: -CONFIG.worldH / 2 + 640, radius: 105, color: '#3a7a8c', ring: false },
  ];
  return {
    seed, index, def, stars, nebulae, asteroids, stations, wrecks, pods,
    gate, planets,
    piratesLeft: def.pirates, piratesSpawned: 0, bossSpawned: false,
    bossDefeated: false, spawnTimer: 1.5,
  };
}

export function nearestOf(list, x, y, maxDist, filter) {
  let best = null;
  let bestD = maxDist;
  for (const item of list) {
    if (filter && !filter(item)) continue;
    const d = Math.hypot(item.x - x, item.y - y);
    if (d < bestD) { best = item; bestD = d; }
  }
  return best;
}

export function sectorCleared(world) {
  return world.piratesLeft <= 0 && (world.def.boss === null || world.bossDefeated);
}
