// The Reach: one star system, five stations, a sun, planets and the
// drifting things worth finding. Built from a seed, so the same seed
// always deals the same sky — screenshots and replays agree.
import { GAME, STATIONS, GOODS } from './config.js';
import { makeRng, range, randInt, pick } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed * 101 + 7);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: range(rng, -400, GAME.worldWidth + 400),
      y: range(rng, -400, GAME.worldHeight + 400),
      size: range(rng, 0.6, 2.4),
      tw: range(rng, 0, 6.28),
      warm: rng() < 0.22,
    });
  }
  const nebulae = [];
  const nebCols = ['#1b2f5e', '#3a1b5e', '#0e3a3a', '#5e2a1b', '#2a1b4e'];
  for (let i = 0; i < 8; i++) {
    nebulae.push({
      x: range(rng, 0, GAME.worldWidth),
      y: range(rng, 0, GAME.worldHeight),
      radius: range(rng, 300, 580),
      color: nebCols[i % nebCols.length],
    });
  }
  const planets = [
    { x: 2100, y: 1400, radius: 190, color: '#d8a24a', ring: true, name: 'Aurelia Prime' },
    { x: 600, y: 600, radius: 110, color: '#3a7a8c', ring: false, name: 'Tidewater' },
    { x: 3600, y: 2100, radius: 130, color: '#8c3a5c', ring: true, name: 'Vermilion' },
  ];
  const stations = STATIONS.map((s) => ({
    ...s,
    radius: 62,
    // Today's price table: one multiplier per good, drifting each dawn.
    priceMult: Object.fromEntries(GOODS.map((g) => [g.id, 1 + range(rng, -0.12, 0.12)])),
  }));
  // Drifting encounters: a derelict freighter and a wandering merchant.
  const derelicts = [];
  for (let i = 0; i < 3; i++) {
    derelicts.push({
      name: pick(rng, ['Derelict of the Pale Gull', 'Derelict of the Brass Whale', 'Derelict of the Second Dawn']),
      x: range(rng, 400, GAME.worldWidth - 400),
      y: range(rng, 400, GAME.worldHeight - 400),
      radius: 30,
      looted: false,
      value: randInt(rng, 40, 110),
      rot: rng() * 6.28,
    });
  }
  const merchant = {
    name: 'Wandering Merchant Qo',
    x: range(rng, 800, GAME.worldWidth - 800),
    y: range(rng, 800, GAME.worldHeight - 800),
    radius: 34,
    met: false,
    // Qo sells one rare good far below market — once.
    good: pick(rng, ['charts', 'silk', 'parts']),
    qty: randInt(rng, 3, 6),
  };
  return {
    seed, stars, nebulae, planets, stations, derelicts, merchant,
    rumour: null, // { text, good, station, mult, daysLeft }
    embargo: null, // { faction, good, daysLeft }
  };
}

// Roll the dawn: prices drift, one rumour bends a market, the embassy
// pays its dividend, and embargoes tick down.
export function dawn(world, state) {
  const rng = makeRng(world.seed * 1000 + state.day * 77 + 5);
  for (const st of world.stations) {
    for (const g of GOODS) {
      const drift = 1 + range(rng, -0.09, 0.09);
      st.priceMult[g.id] = Math.max(0.4, Math.min(2.4, st.priceMult[g.id] * drift));
    }
  }
  world.rumour = null;
  if (world.embargo) {
    world.embargo.daysLeft -= 1;
    if (world.embargo.daysLeft <= 0) world.embargo = null;
  }
  if (state.modules.embassy) {
    for (const f of ['meridian', 'ember', 'choir']) {
      state.rep[f] = Math.min(100, state.rep[f] + 2);
    }
  }
  return rng;
}

export function nearestStation(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const st of world.stations) {
    const d = Math.hypot(st.x - x, st.y - y);
    if (d < bestD) { best = st; bestD = d; }
  }
  return best;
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
