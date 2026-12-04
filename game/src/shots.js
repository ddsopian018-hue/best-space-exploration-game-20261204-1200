// Deterministic screenshot setups: ?shot=title|survey|scan|chart&seed=N
// puts the game into a fixed, readable state so the cover shows the game
// at its best — ship, planets, fuel/credits and the log all visible.
import { chartedCount } from './world.js';
import { addLog } from './log.js';
import { applyDiscoveryBonus, payChartReward } from './economy.js';

export function applyShot(state, shot) {
  const { world, ship, economy, log, scanner } = state;
  if (shot === 'title') {
    state.mode = 'title';
    ship.x = 0; ship.y = 0; ship.angle = -0.6;
    return;
  }
  if (shot === 'survey') {
    // Mid-run: three inner sites charted, ship cruising toward the Choir Stones.
    const done = ['ember', 'tidepool', 'marrow'];
    for (const s of world.sites) {
      if (done.includes(s.id)) { s.charted = true; applyDiscoveryBonus(economy, s); }
    }
    economy.credits += 56;
    economy.fuel = 62;
    ship.x = 350; ship.y = 430; ship.vx = 0; ship.vy = 0; ship.angle = -0.9;
    ship.trail.push({ x: 300, y: 440, life: 0.4 }, { x: 250, y: 470, life: 0.3 });
    addLog(log, 'Charted Marrow Station — depot codes secured. Refuel half price.', 'found');
    addLog(log, 'Charted Tidepool of Glass — the sea rang like a bell. +16 cr', 'found');
    addLog(log, 'Charted Ember Reef — helium rigs online. Fuel burn −25%.', 'found');
    addLog(log, 'Warp lanes open after the Choir Stones. Push outward.', '');
    addLog(log, 'Sol 4 — 3 of 12 sites charted. The middle ring pays better.', '');
    state.sol = 4; state.clockMin = 9 * 60 + 20;
    return;
  }
  if (shot === 'scan') {
    // The scan answers: ship parked at the Choir Stones, scan ring at 78%.
    const done = ['ember', 'tidepool', 'marrow'];
    for (const s of world.sites) {
      if (done.includes(s.id)) { s.charted = true; applyDiscoveryBonus(economy, s); }
    }
    economy.credits += 56; economy.fuel = 48;
    const target = world.sites.find((s) => s.id === 'choir');
    ship.x = target.x - 110; ship.y = target.y + 60; ship.angle = 0.5;
    scanner.active = true; scanner.target = target; scanner.progress = 0.78;
    addLog(log, 'Scanning The Choir Stones… the stones are singing.', 'alert');
    addLog(log, 'Charted Marrow Station — depot codes secured. Refuel half price.', 'found');
    state.sol = 5; state.clockMin = 14 * 60 + 40;
    state.camera = { x: ship.x, y: ship.y };
    return;
  }
  if (shot === 'chart') {
    // Late run: nine sites charted, ship at the Monolith of Nine, warp open.
    const done = ['ember', 'tidepool', 'marrow', 'choir', 'verdant', 'salt', 'wreck', 'spire', 'maelstrom'];
    for (const s of world.sites) {
      if (done.includes(s.id)) {
        s.charted = true;
        economy.credits += Math.round(s.reward * economy.salvageFactor);
        applyDiscoveryBonus(economy, s);
      }
    }
    economy.fuel = 34;
    const target = world.sites.find((s) => s.id === 'monolith');
    ship.x = target.x - 140; ship.y = target.y + 40; ship.angle = 0.3; ship.vx = 40; ship.vy = -20;
    addLog(log, 'Charted Maelstrom Gate — relics in the calm eye. +52 cr', 'found');
    addLog(log, 'Charted The Pale Spire — a kilometre of ice, silent. +46 cr', 'found');
    addLog(log, 'Charted Wreck of the Halcyon — manifest found. Salvage ×2!', 'found');
    addLog(log, 'Warp lanes open — press E to jump between charted sites.', '');
    addLog(log, 'Sol 9 — 9 of 12 charted. The Heart of the Veil waits.', '');
    state.sol = 9; state.clockMin = 18 * 60 + 5;
    state.camera = { x: ship.x, y: ship.y };
    return;
  }
}
