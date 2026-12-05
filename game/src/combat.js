// Combat resolution: the player's guns, every bullet, every collision,
// and the explosions and floating loot they leave behind. No DOM here —
// main.js turns the events this returns into log lines and sounds.
import { CONFIG, SHIPS, WEAPONS } from './config.js';
import { damageShip } from './ship.js';

export function fireWeapon(state) {
  const ship = state.ship;
  if (ship.fireCooldown > 0) return false;
  const weapon = WEAPONS[state.weaponTier];
  const stats = state.stats;
  const hullDef = SHIPS.find((s) => s.id === ship.classId) || SHIPS[0];
  const cooldown = CONFIG.fireCooldownBase / (weapon.rate * hullDef.fireRate * stats.fireRate);
  ship.fireCooldown = cooldown;
  const base = hullDef.damage * stats.damage;
  for (let i = 0; i < weapon.shots; i++) {
    const off = weapon.shots === 1 ? 0 : (i - (weapon.shots - 1) / 2) * weapon.spread;
    const a = ship.angle + off;
    state.bullets.push({
      x: ship.x + Math.cos(a) * 20, y: ship.y + Math.sin(a) * 20,
      vx: Math.cos(a) * CONFIG.bulletSpeed + ship.vx * 0.4,
      vy: Math.sin(a) * CONFIG.bulletSpeed + ship.vy * 0.4,
      damage: weapon.damage * base, life: 1.4, color: '#ffe9a8', radius: 4,
    });
  }
  return true;
}

export function explode(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (speed || 160) * (0.3 + Math.random() * 0.9);
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.6, max: 1.1,
      size: 2 + Math.random() * 3.5, color,
    });
  }
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#ffe9a8', life: 1.4, max: 1.4 });
}

// One combat tick. Returns a list of events for main.js to log and sound.
export function updateCombat(state, dt) {
  const events = [];
  const ship = state.ship;
  const now = state.time;

  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  for (const b of state.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  state.bullets = state.bullets.filter((b) => b.life > 0 && Math.abs(b.x) < 2200 && Math.abs(b.y) < 2200);
  state.ebullets = state.ebullets.filter((b) => b.life > 0 && Math.abs(b.x) < 2200 && Math.abs(b.y) < 2200);

  // Player bullets vs enemies and bosses.
  for (const b of state.bullets) {
    if (b.life <= 0) continue;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.radius + b.radius) {
        e.hp -= b.damage;
        e.flash = 0.12;
        b.life = 0;
        explode(state, b.x, b.y, e.color, 4, 120);
        if (e.hp <= 0) events.push(killEnemy(state, e));
        break;
      }
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);

  // Enemy bullets vs the player.
  for (const b of state.ebullets) {
    if (b.life <= 0) continue;
    const d = Math.hypot(ship.x - b.x, ship.y - b.y);
    if (d < 16 + b.radius) {
      b.life = 0;
      const hullHit = damageShip(ship, b.damage, now);
      events.push({ type: 'player-hit', damage: b.damage, hullHit });
      explode(state, ship.x, ship.y, '#ff5c7a', 6, 140);
    }
  }
  state.ebullets = state.ebullets.filter((b) => b.life > 0);

  // Rams: reavers and bosses that touch the hull hurt both ways.
  for (const e of state.enemies) {
    const d = Math.hypot(ship.x - e.x, ship.y - e.y);
    if (d < e.radius + 16) {
      const nx = (ship.x - e.x) / (d || 1);
      const ny = (ship.y - e.y) / (d || 1);
      ship.vx += nx * 160;
      ship.vy += ny * 160;
      e.vx -= nx * 120;
      e.vy -= ny * 120;
      const hullHit = damageShip(ship, e.damage, now);
      e.hp -= 8;
      events.push({ type: 'ram', damage: e.damage, hullHit, enemy: e });
      explode(state, ship.x, ship.y, '#ffb84d', 8, 160);
      if (e.hp <= 0) events.push(killEnemy(state, e));
    }
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);

  // Asteroid bumps cost hull, never a life outright.
  for (const a of state.world.asteroids) {
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.radius + 15) {
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx += nx * 130;
      ship.vy += ny * 130;
      ship.x += nx * 5;
      ship.y += ny * 5;
      const hullHit = damageShip(ship, 4, now);
      if (!a.hit) {
        a.hit = true;
        events.push({ type: 'asteroid', hullHit });
        setTimeout(() => { a.hit = false; }, 2500);
      }
    }
  }
  for (const a of state.world.asteroids) a.rot += a.spin * dt;

  // Loot drifts: pickups magnet toward the ship, then bank.
  for (const p of state.loot) {
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d < state.stats.magnet + 60) {
      const pull = 320 * dt;
      p.x += ((ship.x - p.x) / (d || 1)) * pull;
      p.y += ((ship.y - p.y) / (d || 1)) * pull;
    }
    if (d < 26) {
      p.taken = true;
      if (p.kind === 'credit') {
        state.credits += p.value;
        events.push({ type: 'loot-credit', value: p.value });
      } else {
        state.parts += p.value;
        events.push({ type: 'loot-part', value: p.value });
      }
      addFloater(state, ship.x, ship.y - 24, p.kind === 'credit' ? `+${p.value} cr` : `+${p.value} parts`, '#8dff9e');
    }
  }
  state.loot = state.loot.filter((p) => !p.taken);

  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= 34 * dt; f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  return events;
}

function killEnemy(state, e) {
  explode(state, e.x, e.y, e.color, e.boss ? 90 : 26, e.boss ? 260 : 200);
  const creditValue = e.reward;
  const partValue = e.parts;
  state.loot.push({
    kind: 'credit', x: e.x + 14, y: e.y, value: creditValue, taken: false,
  });
  state.loot.push({
    kind: 'part', x: e.x - 14, y: e.y + 8, value: partValue, taken: false,
  });
  addFloater(state, e.x, e.y - 20, e.boss ? `${e.name} DOWN  +${creditValue} cr` : `+${creditValue} cr`, '#ffd166');
  if (!e.boss) state.world.piratesLeft = Math.max(0, state.world.piratesLeft - 1);
  state.kills += 1;
  return { type: e.boss ? 'boss-kill' : 'kill', enemy: e, credits: creditValue, parts: partValue };
}
