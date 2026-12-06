// The trader's freighter: the SS Long Ledger. A fat, honest hull that
// flies on thrust and drift — fuel is money here, so every burn is a
// decision. No guns: this ship talks, trades and runs.
import { GAME } from './config.js';

export function createShip() {
  return {
    name: 'SS LONG LEDGER',
    x: 700, y: 1280, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrust: 300, drag: 0.982, maxSpeed: 380,
    thrusting: false, trail: [],
  };
}

// Thrust + turn. Fuel burns only while thrusting; coasting is free.
// Click-to-fly sets a target the ship steers toward on its own.
export function updateShip(ship, input, dt, target) {
  ship.thrusting = false;
  let wantThrust = input.thrust;
  if (target && !input.thrust) {
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 24) {
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
      wantThrust = Math.abs(diff) < 0.7 && dist > 120;
    }
  } else {
    if (input.left) ship.angle -= 3.4 * dt;
    if (input.right) ship.angle += 3.4 * dt;
  }
  let burned = 0;
  if (wantThrust) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * ship.thrust * dt;
    ship.vy += Math.sin(ship.angle) * ship.thrust * dt;
    burned = 0.55 * dt;
    ship.trail.push({ x: ship.x, y: ship.y, life: 0.4 });
  }
  ship.vx *= ship.drag;
  ship.vy *= ship.drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > ship.maxSpeed) {
    ship.vx = (ship.vx / speed) * ship.maxSpeed;
    ship.vy = (ship.vy / speed) * ship.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const hw = GAME.worldWidth;
  const hh = GAME.worldHeight;
  if (ship.x < 0 || ship.x > hw || ship.y < 0 || ship.y > hh) {
    ship.x = Math.max(0, Math.min(hw, ship.x));
    ship.y = Math.max(0, Math.min(hh, ship.y));
    ship.vx *= -0.4;
    ship.vy *= -0.4;
  }
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  return burned;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// A jump between stations costs a day and fuel, and always lands the
// ship just outside the destination's dock ring.
export function jumpCost(state) {
  let cost = GAME.jumpFuel;
  if (state.officers.navigator) cost -= 4;
  return Math.max(4, cost);
}

export function jumpTo(state, station) {
  const cost = jumpCost(state);
  if (state.fuel < cost) return { ok: false, msg: `A jump needs ${cost} fuel — you hold ${Math.floor(state.fuel)}.` };
  state.fuel -= cost;
  state.ship.x = station.x;
  state.ship.y = station.y + station.radius + 90;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = -Math.PI / 2;
  state.day += 1;
  return { ok: true, msg: `Jumped to ${station.name} — Day ${state.day} of ${GAME.maxDays}, ${Math.floor(state.fuel)} fuel left.` };
}
