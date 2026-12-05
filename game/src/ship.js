// The reaper's ship: one hull, swapped by the shipyard, flown with thrust
// and drift. Hull, shield and fuel live here; money and crew live in the
// run state in main.js.
import { CONFIG, SHIPS } from './config.js';

export function createShip() {
  const hull = SHIPS[0];
  return {
    classId: hull.id, name: hull.name, color: hull.color, shape: hull.shape,
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    hull: hull.hull, hullMax: hull.hull,
    shield: CONFIG.shieldMax, shieldMax: CONFIG.shieldMax,
    fuel: CONFIG.fuelMax, fuelMax: CONFIG.fuelMax,
    thrusting: false, trail: [], bounce: 0, invuln: 0,
    lastHitAt: -99, fireCooldown: 0,
  };
}

export function refitShip(ship, classDef) {
  const hullFrac = ship.hull / ship.hullMax;
  ship.classId = classDef.id;
  ship.name = classDef.name;
  ship.color = classDef.color;
  ship.shape = classDef.shape;
  ship.hullMax = classDef.hull;
  ship.hull = Math.max(1, Math.round(classDef.hull * hullFrac));
}

// Thrust + turn. Returns fuel burned this tick. Mouse aim turns the nose
// directly; keys turn it at a fixed rate.
export function updateShip(ship, input, dt, speedMul) {
  ship.thrusting = false;
  if (input.mouseAim) {
    // Nose follows the cursor: handled in main.js where the camera lives.
  } else {
    if (input.left) ship.angle -= 3.6 * dt;
    if (input.right) ship.angle += 3.6 * dt;
  }
  let burned = 0;
  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    const acc = CONFIG.thrust * speedMul;
    ship.vx += Math.cos(ship.angle) * acc * dt;
    ship.vy += Math.sin(ship.angle) * acc * dt;
    burned = CONFIG.fuelBurn * dt;
    ship.trail.push({ x: ship.x, y: ship.y, life: 0.4 });
  }
  ship.vx *= CONFIG.drag;
  ship.vy *= CONFIG.drag;
  const top = CONFIG.maxSpeed * speedMul;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > top) {
    ship.vx = (ship.vx / speed) * top;
    ship.vy = (ship.vy / speed) * top;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const hw = CONFIG.worldW / 2;
  const hh = CONFIG.worldH / 2;
  if (ship.x < -hw || ship.x > hw || ship.y < -hh || ship.y > hh) {
    ship.x = Math.max(-hw, Math.min(hw, ship.x));
    ship.y = Math.max(-hh, Math.min(hh, ship.y));
    ship.vx *= -0.4;
    ship.vy *= -0.4;
    ship.bounce = 0.4;
  }
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  if (ship.bounce > 0) ship.bounce -= dt;
  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.fireCooldown > 0) ship.fireCooldown -= dt;
  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Damage hits the shield first, then the hull. Returns hull damage taken.
export function damageShip(ship, amount, now) {
  if (ship.invuln > 0) return 0;
  let left = amount;
  if (ship.shield > 0) {
    const absorbed = Math.min(ship.shield, left);
    ship.shield -= absorbed;
    left -= absorbed;
  }
  ship.hull = Math.max(0, ship.hull - left);
  ship.lastHitAt = now;
  ship.invuln = 0.12;
  return left;
}

export function regenShip(ship, dt, now, hullRate, shieldRate) {
  if (hullRate > 0 && ship.hull > 0) ship.hull = Math.min(ship.hullMax, ship.hull + hullRate * dt);
  if (now - ship.lastHitAt > CONFIG.shieldRegenDelay && shieldRate > 0) {
    ship.shield = Math.min(ship.shieldMax, ship.shield + shieldRate * dt);
  }
}
