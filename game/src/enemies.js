// Pirates and bosses: spawn picks, steering behaviours and boss attacks.
// An enemy is a plain object; its kind def in config.js sets the numbers
// and its behaviour string picks the steering below.
import { CONFIG, ENEMIES, BOSSES } from './config.js';
import { pick, range } from './random.js';

const PIRATE_KINDS = ['drone', 'drone', 'marauder', 'marauder', 'reaver', 'gunboat'];

export function makePirate(rng, world, x, y, kindId) {
  const id = kindId || pick(rng, PIRATE_KINDS);
  const def = ENEMIES[id];
  return {
    kind: id, boss: false, name: def.name,
    x, y, vx: 0, vy: 0, angle: range(rng, 0, 6.28),
    hp: def.hp, hpMax: def.hp, speed: def.speed, damage: def.damage,
    reward: def.reward, parts: def.parts, radius: def.radius, color: def.color,
    behavior: def.behavior, fireTimer: range(rng, 1, 2.5), strafeDir: rng() < 0.5 ? 1 : -1,
    strafeTimer: range(rng, 1, 3), flash: 0,
  };
}

export function makeBoss(bossId, x, y) {
  const def = BOSSES[bossId];
  return {
    kind: bossId, boss: true, name: def.name,
    x, y, vx: 0, vy: 0, angle: Math.PI,
    hp: def.hp, hpMax: def.hp, speed: def.speed, damage: def.damage,
    reward: def.reward, parts: def.parts, radius: def.radius, color: def.color,
    behavior: def.behavior, fireTimer: 2, strafeDir: 1, strafeTimer: 3,
    flash: 0, spawnTimer: 4, phase: 1,
  };
}

function spawnEdgePosition(rng, world, px, py) {
  // Appear off-screen relative to the player, inside the sector.
  const angle = range(rng, 0, Math.PI * 2);
  const dist = range(rng, 700, 1000);
  const hw = CONFIG.worldW / 2;
  const hh = CONFIG.worldH / 2;
  return {
    x: Math.max(-hw + 80, Math.min(hw - 80, px + Math.cos(angle) * dist)),
    y: Math.max(-hh + 80, Math.min(hh - 80, py + Math.sin(angle) * dist)),
  };
}

export function spawnTick(state, dt) {
  const world = state.world;
  if (world.piratesLeft <= 0) return;
  const alive = state.enemies.filter((e) => !e.boss).length;
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0 || alive >= CONFIG.maxAlivePirates) return;
  world.spawnTimer = CONFIG.spawnInterval;
  const pos = spawnEdgePosition(state.rng, world, state.ship.x, state.ship.y);
  state.enemies.push(makePirate(state.rng, world, pos.x, pos.y));
  world.piratesSpawned += 1;
}

function steerToward(e, tx, ty, dt, speedMul) {
  const want = Math.atan2(ty - e.y, tx - e.x);
  let diff = want - e.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  e.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
  e.vx += Math.cos(e.angle) * e.speed * speedMul * dt * 2;
  e.vy += Math.sin(e.angle) * e.speed * speedMul * dt * 2;
}

function fireAt(state, e, speed, damage, spread) {
  const a = Math.atan2(state.ship.y - e.y, state.ship.x - e.x) + (spread || 0);
  state.ebullets.push({
    x: e.x + Math.cos(a) * (e.radius + 6), y: e.y + Math.sin(a) * (e.radius + 6),
    vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
    damage, life: 3.2, color: e.color, radius: 4,
  });
}

export function updateEnemies(state, dt) {
  const ship = state.ship;
  for (const e of state.enemies) {
    if (e.flash > 0) e.flash -= dt;
    const dist = Math.hypot(ship.x - e.x, ship.y - e.y);
    const dx = ship.x - e.x;
    const dy = ship.y - e.y;
    if (e.boss) {
      updateBoss(state, e, dt, dist, dx, dy);
    } else if (e.behavior === 'chase') {
      steerToward(e, ship.x, ship.y, dt, 1);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && dist < 520) {
        e.fireTimer = 1.7;
        fireAt(state, e, 300, e.damage, 0);
      }
    } else if (e.behavior === 'strafe') {
      e.strafeTimer -= dt;
      if (e.strafeTimer <= 0) { e.strafeTimer = range(state.rng, 1.5, 3); e.strafeDir *= -1; }
      const side = Math.atan2(dy, dx) + (Math.PI / 2) * e.strafeDir;
      const tx = e.x + Math.cos(side) * 120;
      const ty = e.y + Math.sin(side) * 120;
      steerToward(e, dist > 420 ? ship.x : tx, dist > 420 ? ship.y : ty, dt, 1);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && dist < 560) {
        e.fireTimer = 2.1;
        for (let i = -1; i <= 1; i++) fireAt(state, e, 320, e.damage, i * 0.12);
      }
    } else if (e.behavior === 'ram') {
      steerToward(e, ship.x, ship.y, dt, 1.5);
      if (dist < e.radius + 18) {
        e.vx *= 0.4; e.vy *= 0.4;
      }
    } else if (e.behavior === 'siege') {
      if (dist > 480) steerToward(e, ship.x, ship.y, dt, 1);
      else {
        e.angle = Math.atan2(dy, dx);
        e.vx *= 0.94; e.vy *= 0.94;
      }
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && dist < 620) {
        e.fireTimer = 2.6;
        for (let i = -2; i <= 2; i++) fireAt(state, e, 280, e.damage, i * 0.16);
      }
    }
    e.vx *= 0.98;
    e.vy *= 0.98;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    const hw = CONFIG.worldW / 2;
    const hh = CONFIG.worldH / 2;
    e.x = Math.max(-hw, Math.min(hw, e.x));
    e.y = Math.max(-hh, Math.min(hh, e.y));
  }
}

function updateBoss(state, e, dt, dist, dx, dy) {
  const ship = state.ship;
  const frac = e.hp / e.hpMax;
  e.phase = frac < 0.5 ? 2 : 1;
  if (e.behavior === 'radial') {
    if (dist > 380) steerToward(e, ship.x, ship.y, dt, 1);
    else { e.angle += dt * 0.5; e.vx *= 0.96; e.vy *= 0.96; }
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      e.fireTimer = e.phase === 2 ? 1.4 : 2.0;
      const n = e.phase === 2 ? 12 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + e.angle;
        state.ebullets.push({
          x: e.x + Math.cos(a) * (e.radius + 8), y: e.y + Math.sin(a) * (e.radius + 8),
          vx: Math.cos(a) * 240, vy: Math.sin(a) * 240,
          damage: e.damage, life: 4, color: e.color, radius: 5,
        });
      }
    }
  } else if (e.behavior === 'spawn') {
    if (dist > 420) steerToward(e, ship.x, ship.y, dt, 1);
    else { e.vx *= 0.96; e.vy *= 0.96; }
    e.spawnTimer -= dt;
    if (e.spawnTimer <= 0 && state.enemies.filter((x) => !x.boss).length < 5) {
      e.spawnTimer = 5;
      const a = range(state.rng, 0, Math.PI * 2);
      state.enemies.push(makePirate(state.rng, state.world, e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90, 'drone'));
    }
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < 600) {
      e.fireTimer = e.phase === 2 ? 1.2 : 1.8;
      for (let i = -1; i <= 1; i++) fireAt(state, e, 300, e.damage, i * 0.14);
    }
  } else if (e.behavior === 'barrage') {
    if (dist > 460) steerToward(e, ship.x, ship.y, dt, 1);
    else {
      e.angle = Math.atan2(dy, dx);
      e.vx *= 0.95; e.vy *= 0.95;
    }
    e.fireTimer -= dt;
    if (e.fireTimer <= 0) {
      e.fireTimer = e.phase === 2 ? 0.9 : 1.5;
      const base = Math.atan2(dy, dx);
      const n = e.phase === 2 ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * 0.13;
        state.ebullets.push({
          x: e.x + Math.cos(a) * (e.radius + 8), y: e.y + Math.sin(a) * (e.radius + 8),
          vx: Math.cos(a) * 380, vy: Math.sin(a) * 380,
          damage: e.damage, life: 3.4, color: e.color, radius: 5,
        });
      }
    }
  }
}
