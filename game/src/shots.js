// Deterministic screenshot setups: ?shot=title|trade|diplomacy|build&seed=N
// puts the game into a fixed, readable state so the cover shows the game
// at its best — ship, stations, prices, rep and the log all visible.
// The frame loop is frozen for shots, so the tableau holds.
import { GOODS } from './config.js';
import { addLog } from './log.js';
import { unitPrice } from './trade.js';

export function applyShot(state, shot, seed) {
  const { world, ship, log } = state;
  const haven = world.stations.find((s) => s.home);
  const spire = world.stations.find((s) => s.id === 'spire');
  const foundry = world.stations.find((s) => s.id === 'foundry');
  if (shot === 'title') {
    state.mode = 'title';
    ship.x = 1500; ship.y = 1150; ship.angle = -0.5;
    state.camera = { x: ship.x - 260, y: ship.y - 160 };
    state.credits = 1280;
    state.cargo = { grain: 12, meds: 4, ice: 8 };
    state.fuel = 78;
    state.day = 9;
    state.rep = { meridian: 24, ember: -6, choir: 41 };
    state.treaties = { choir: true };
    addLog(log, 'STARLIGHT BAZAAR — trade the Reach, charm the factions.', '');
    addLog(log, 'Sold 12 Grain at the Spire for 402 cr. The Choir pays well.', 'found');
    addLog(log, 'Pact signed with the Hollow Choir — +12% on their sales.', 'found');
    addLog(log, 'Click or press Enter to launch · A for autopilot demo.', '');
    return;
  }
  if (shot === 'trade') {
    // Docked at the Spire mid-deal: price table, cargo and the log agree.
    state.mode = 'playing';
    state.docked = spire;
    state.credits = 642;
    state.cargo = { charts: 3, silk: 5, grain: 10 };
    state.fuel = 64;
    state.day = 12;
    state.rep = { meridian: 18, ember: 4, choir: 36 };
    state.treaties = { choir: true };
    ship.x = spire.x;
    ship.y = spire.y + spire.radius + 90;
    ship.angle = -Math.PI / 2;
    const charts = GOODS.find((g) => g.id === 'charts');
    const sell = unitPrice(state, spire, charts, 'sell');
    addLog(log, `Star Charts sell at the Spire for ${sell} cr each — the Choir pays for scripture.`, 'found');
    addLog(log, 'Bought 5 Luxury Silk at the Foundry for 412 cr. Sell high at the Gate.', 'found');
    addLog(log, 'Shortage! Meds are scarce at Rust Anchorage — prices spike.', 'alert');
    addLog(log, 'Day 12 — the charter wants 10,000 cr by Day 30.', '');
    state.camera = { x: ship.x, y: ship.y };
    state.panelMode = 'trade';
    return;
  }
  if (shot === 'diplomacy') {
    // Mid-negotiation: three factions, one pact signed, one embargo live.
    state.mode = 'playing';
    state.credits = 980;
    state.cargo = { meds: 6, parts: 4 };
    state.fuel = 71;
    state.day = 16;
    state.rep = { meridian: 42, ember: -18, choir: 55 };
    state.treaties = { meridian: true, choir: true };
    state.world.embargo = { faction: 'ember', good: 'meds', daysLeft: 2 };
    ship.x = 2100; ship.y = 900; ship.angle = 0.3;
    addLog(log, 'Pact signed with the Meridian Compact — +12% on their sales.', 'found');
    addLog(log, 'The Ember Cartel embargo Meds for 2 more days — do not sell them there.', 'alert');
    addLog(log, 'Gifted 100 cr to the Hollow Choir — rep now 55.', 'found');
    addLog(log, 'Day 16 — two pacts signed, one more faction to win over.', '');
    // Camera sits between the ship and the Spire so both read in frame.
    state.camera = { x: ship.x, y: ship.y - 160 };
    state.panelMode = 'diplomacy';
    return;
  }
  if (shot === 'build') {
    // Home at last: Haven Market half-built, officers aboard, hold full.
    state.mode = 'playing';
    state.credits = 1150;
    state.cargo = { ice: 14, grain: 6, parts: 3 };
    state.fuel = 88;
    state.day = 21;
    state.rep = { meridian: 58, ember: 12, choir: 47 };
    state.treaties = { meridian: true, choir: true };
    state.modules = { market: true, refinery: true };
    state.officers = { broker: true, navigator: true };
    ship.x = haven.x;
    ship.y = haven.y + haven.radius + 90;
    ship.angle = -Math.PI / 2;
    addLog(log, 'Built the Market Hall — Haven sells 15% better now.', 'found');
    addLog(log, 'Built the Refinery — 2 Water Ice becomes 1 Machine Part.', 'found');
    addLog(log, 'Broker Vex aboard — +8% on every sale in the Reach.', 'found');
    addLog(log, 'Day 21 — two modules left, then the charter is in reach.', '');
    state.camera = { x: ship.x, y: ship.y };
    state.panelMode = 'build';
    return;
  }
  // Unknown shot: play from the title like a normal launch.
  state.mode = 'title';
}
