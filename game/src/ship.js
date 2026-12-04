// The survey ship: thrust you can see, drift you must manage, fuel that runs out.
import { CONFIG } from './config.js';

export function createShip() {
  return {
    x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false, turning: 0, trail: [], bounce: 0,
  };
}

// Steer with thrust + turn. Returns fuel burned this tick.
export function updateShip(ship, input, dt, fuelBurn) {
  ship.thrusting = false;
  if (input.left) ship.angle -= 3.4 * dt;
  if (input.right) ship.angle += 3.4 * dt;
  let burned = 0;
  if (input.thrust) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * CONFIG.shipThrust * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.shipThrust * dt;
    burned = CONFIG.fuelPerSecondThrust * fuelBurn * dt;
    ship.trail.push({ x: ship.x, y: ship.y, life: 0.45 });
  }
  const drag = Math.exp(-CONFIG.shipDrag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The Veil has an edge: bounce softly back inside.
  const r = Math.hypot(ship.x, ship.y);
  if (r > CONFIG.worldRadius) {
    const nx = ship.x / r, ny = ship.y / r;
    ship.x = nx * CONFIG.worldRadius;
    ship.y = ny * CONFIG.worldRadius;
    const dot = ship.vx * nx + ship.vy * ny;
    if (dot > 0) { ship.vx -= 1.6 * dot * nx; ship.vy -= 1.6 * dot * ny; ship.bounce = 0.4; }
  }
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  if (ship.bounce > 0) ship.bounce -= dt;
  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
