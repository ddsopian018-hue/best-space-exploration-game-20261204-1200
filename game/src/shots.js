// Deterministic screenshot setups: ?shot=title|combat|salvage|boss&seed=N
// puts the game into a fixed, readable state so the cover shows the game
// at its best — ship, pirates, station, fuel/credits/crew and the log all
// visible. The frame loop is frozen for shots, so the tableau holds.
import { buildSector } from './world.js';
import { makePirate, makeBoss } from './enemies.js';
import { addLog } from './log.js';
import { addCrewMember } from './crew.js';
import { explode } from './combat.js';

export function applyShot(state, shot, seed) {
  const { world, ship, log } = state;
  if (shot === 'title') {
    state.mode = 'title';
    ship.x = -900; ship.y = -650; ship.angle = -0.4;
    // Camera offset puts the ship down-right of centre, clear of the
    // title banner, instead of sitting on top of it.
    state.camera = { x: ship.x - 320, y: ship.y - 180 };
    state.enemies.push(makePirate(state.rng, world, -500, -300, 'drone'));
    state.enemies.push(makePirate(state.rng, world, -650, -800, 'marauder'));
    addLog(log, 'VOID REAPERS — hunt pirates, strip wrecks, crew the Rim.', '');
    addLog(log, 'Five sectors. Six hulls. Three bosses. One last job.', '');
    addLog(log, 'Click or press Enter to launch · A for autopilot demo.', '');
    return;
  }
  if (shot === 'combat') {
    // Mid-fight in sector 1: three pirates closing, tracers out, one kill
    // bursting, loot drifting, hull already scratched.
    state.credits = 340;
    state.parts = 9;
    state.kills = 5;
    world.piratesLeft = 3; // 8 quota minus 5 kills, so HUD and log agree
    ship.hull = 72;
    ship.shield = 20;
    ship.fuel = 61;
    ship.x = 120; ship.y = 60; ship.angle = -0.5;
    addCrewMember(state.crew, 'Gunner', 'Mara Voss');
    addCrewMember(state.crew, 'Engineer', 'Bram Irons');
    addCrewMember(state.crew, 'Scavenger', 'Kess Quill');
    addCrewMember(state.crew, 'Navigator', 'Yuna Hale');
    state.stats = state.rebuildStats();
    const e1 = makePirate(state.rng, world, 420, -120, 'marauder');
    const e2 = makePirate(state.rng, world, -160, 260, 'drone');
    const e3 = makePirate(state.rng, world, 300, 330, 'reaver');
    state.enemies.push(e1, e2, e3);
    state.bullets.push(
      { x: 240, y: -20, vx: 500, vy: -180, damage: 12, life: 1, color: '#ffe9a8', radius: 4 },
      { x: 300, y: 40, vx: 520, vy: -60, damage: 12, life: 1, color: '#ffe9a8', radius: 4 },
    );
    state.ebullets.push(
      { x: -40, y: 160, vx: -160, vy: 260, damage: 9, life: 2, color: '#ff8a7a', radius: 4 },
    );
    explode(state, 480, -180, '#ff8a5c', 22, 200);
    state.loot.push(
      { kind: 'credit', x: 460, y: -140, value: 26, taken: false },
      { kind: 'part', x: 500, y: -200, value: 2, taken: false },
    );
    addLog(log, 'Destroyed Marauder — +26 cr, 2 parts drifting.', 'found');
    addLog(log, 'Reaver on your six — break left, guns hot.', 'alert');
    addLog(log, 'Rust Drone down. 5 kills — 3 pirates left in this sector.', 'found');
    addLog(log, 'Salvaged the Wreck of the Meridian — black-box recorder.', 'found');
    addLog(log, 'Haven Ring sells railguns. You can almost afford one.', '');
    state.camera = { x: ship.x, y: ship.y };
    return;
  }
  if (shot === 'salvage') {
    // The other half of the loop: ship beamed onto a wreck, pod nearby.
    state.credits = 210;
    state.parts = 14;
    ship.fuel = 48;
    ship.x = 240; ship.y = 180; ship.angle = 0.9;
    const wreck = world.wrecks[0];
    ship.x = wreck.x + 120;
    ship.y = wreck.y + 30;
    state.salvage = { target: wreck, progress: 0.6 };
    const pod = world.pods[0];
    pod.x = wreck.x + 300;
    pod.y = wreck.y - 170;
    addCrewMember(state.crew, 'Scavenger', 'Kess Quill');
    addCrewMember(state.crew, 'Medic', 'Nia Fenn');
    state.stats = state.rebuildStats();
    addLog(log, 'Salvaging Wreck of the Halcyon… 60% — hold E.', 'found');
    addLog(log, 'Escape pod on scopes — press E to rescue the crew.', 'alert');
    addLog(log, 'Found a black-box recorder in the last wreck. +38 cr.', 'found');
    addLog(log, 'Scavenger aboard: salvage pays +20%. Strip it all.', '');
    state.camera = { x: ship.x, y: ship.y };
    return;
  }
  if (shot === 'boss') {
    // Sector 2, boss fight: RUSTMAW at 60% with drones and a radial burst.
    state.sector = 2;
    state.world = buildSector(seed, 1);
    state.world.piratesLeft = 0;
    state.world.bossSpawned = true;
    state.credits = 620;
    state.parts = 21;
    state.kills = 18;
    ship.hull = 88;
    ship.shield = 34;
    ship.fuel = 55;
    ship.x = -260; ship.y = 140; ship.angle = 0.1;
    addCrewMember(state.crew, 'Gunner', 'Mara Voss');
    addCrewMember(state.crew, 'Gunner', 'Pike Rook');
    addCrewMember(state.crew, 'Engineer', 'Bram Irons');
    addCrewMember(state.crew, 'Medic', 'Nia Fenn');
    addCrewMember(state.crew, 'Navigator', 'Yuna Hale');
    state.stats = state.rebuildStats();
    const boss = makeBoss('rustmaw', 220, -60);
    boss.hp = Math.round(boss.hpMax * 0.6);
    state.enemies.push(boss);
    state.enemies.push(makePirate(state.rng, state.world, 60, -260, 'drone'));
    state.enemies.push(makePirate(state.rng, state.world, 420, 160, 'drone'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      state.ebullets.push({
        x: boss.x + Math.cos(a) * 60, y: boss.y + Math.sin(a) * 60,
        vx: Math.cos(a) * 240, vy: Math.sin(a) * 240,
        damage: 14, life: 3, color: '#ff8a5c', radius: 5,
      });
    }
    state.bullets.push(
      { x: -80, y: 90, vx: 520, vy: -80, damage: 12, life: 1, color: '#ffe9a8', radius: 4 },
      { x: -40, y: 60, vx: 540, vy: -40, damage: 12, life: 1, color: '#ffe9a8', radius: 4 },
    );
    explode(state, 320, -160, '#ff8a5c', 18, 180);
    addLog(log, 'RUSTMAW is here — 60% hull left. Mind the radial bursts.', 'alert');
    addLog(log, 'Boss down to phase 2 — it fires twice as fast now.', 'alert');
    addLog(log, 'Two Gunners aboard: fire rate +30%. Keep shooting.', 'found');
    addLog(log, 'Kill RUSTMAW and the gate to the Hollow Choir opens.', '');
    state.camera = { x: ship.x, y: ship.y };
    return;
  }
}
