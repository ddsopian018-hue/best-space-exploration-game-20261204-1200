// Lumen Drift — game loop, HUD, autopilot and win/lose.
// Fly the survey ship SS Lumen across the Veil, scan twelve sites, manage
// fuel against the clock, and chart the whole sector before Sol 12 ends.
import { CONFIG, SITE_DEFS } from './config.js';
import { buildWorld, nearestSite, chartedCount, chartPercent } from './world.js';
import { createShip, updateShip, shipSpeed } from './ship.js';
import { createScanner, updateScanner } from './scan.js';
import { createEconomy, applyDiscoveryBonus, payChartReward, buyFuel, canAffordFuel } from './economy.js';
import { createLog, addLog, renderLog } from './log.js';
import { drawScene } from './render.js';
import { createInput, bindInput } from './input.js';
import { createAudio, playBlip, playDiscovery, playScanTick, playWarning, updateMusic } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = buildWorld(seed);
const ship = createShip();
const scanner = createScanner();
const economy = createEconomy();
const log = createLog();
const input = createInput();
const audio = createAudio();
bindInput(input, canvas);

const state = {
  world, ship, economy, log, scanner,
  mode: 'title', // title | playing | won | stranded
  sol: 1, clockMin: 6 * 60,
  camera: { x: 0, y: 0 },
  particles: [],
  autopilot: false,
  autopilotTarget: null,
  time: 0,
  warnedLowFuel: false,
  won: false,
};

const hud = {
  fuel: document.getElementById('st-fuel'),
  credits: document.getElementById('st-credits'),
  time: document.getElementById('st-time'),
  chart: document.getElementById('st-chart'),
  sites: document.getElementById('st-sites'),
  hold: document.getElementById('st-hold'),
};
const logEl = document.getElementById('log-lines');
const bannerEl = document.getElementById('banner');
const panelTitle = document.getElementById('panel-title');
const panelBody = document.getElementById('panel-body');
const toastEl = document.getElementById('toast');
const statusEl = document.getElementById('status');

let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.style.display = 'block';
  toastTimer = 3;
}

addLog(log, 'SS Lumen on station. Twelve sites in the Veil. Chart them all.', '');
addLog(log, 'WASD / arrows — thrust · mouse — aim · Space / click — scan.', '');
addLog(log, 'Fuel burns when you thrust. Stations sell fuel. Sol 12 ends the run.', '');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function startGame() {
  if (state.mode !== 'title') return;
  state.mode = 'playing';
  bannerEl.innerHTML = '';
  addLog(log, 'Expedition under way. Nearest site: Ember Reef, 420m out.', '');
  playBlip(audio, 660, 0.15, 'triangle', 0.1);
}

function endRun(won) {
  state.mode = won ? 'won' : 'stranded';
  state.won = won;
  const pct = chartPercent(world);
  if (won) {
    bannerEl.innerHTML = `<h1>SECTOR CHARTED</h1><p>All twelve sites of the Veil, mapped by the SS Lumen.<br>${economy.credits} credits banked · Sol ${state.sol} · ${pct}% charted</p><p class="keys">Press R to fly again</p>`;
    addLog(log, 'THE VEIL IS CHARTED. The Lumen flies home a legend.', 'found');
    playDiscovery(audio);
  } else {
    bannerEl.innerHTML = `<h1>STRANDED</h1><p>The tanks ran dry ${pct}% through the chart.<br>${chartedCount(world)} of 12 sites charted · ${economy.credits} credits banked</p><p class="keys">Press R to try a tighter route</p>`;
    addLog(log, 'Out of fuel, adrift in the Veil. The chart stays unfinished.', 'alert');
    playWarning(audio);
  }
}

function restart() {
  location.search = shot ? `?shot=${shot}&seed=${seed}` : `?seed=${seed}`;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' || e.code === 'Space') startGame();
  if (e.code === 'KeyR' && (state.mode === 'won' || state.mode === 'stranded')) restart();
  if (e.code === 'KeyP' && state.mode === 'playing') { state.mode = 'paused'; bannerEl.innerHTML = '<h1>PAUSED</h1><p class="keys">Press P to resume</p>'; }
  else if (e.code === 'KeyP' && state.mode === 'paused') { state.mode = 'playing'; bannerEl.innerHTML = ''; }
  if (e.code === 'KeyM') { audio.muted = !audio.muted; toast(audio.muted ? 'Sound off' : 'Sound on'); }
  if (e.code === 'KeyA' && state.mode === 'title') { state.autopilot = !state.autopilot; }
  if (e.code === 'KeyF' && state.mode === 'playing') tryRefuel();
  if (e.code === 'KeyE' && state.mode === 'playing') tryWarp();
});
canvas.addEventListener('click', () => { if (state.mode === 'title') startGame(); });

function tryRefuel() {
  const station = world.sites.find((s) => s.kind === 'station' && Math.hypot(s.x - ship.x, s.y - ship.y) < 160);
  if (!station) { toast('No station in range — fly to Marrow Station to refuel.'); return; }
  const bought = buyFuel(economy, CONFIG.maxFuel);
  if (bought > 0) {
    addLog(log, `Refuelled ${bought} units at Marrow Station. Tanks full.`, 'found');
    toast(`Refuelled ${bought} units of fuel.`);
    playBlip(audio, 440, 0.2, 'triangle', 0.1);
  } else {
    toast('Not enough credits to refuel — chart a site first.');
  }
}

function tryWarp() {
  if (!economy.warpUnlocked) { toast('Warp lanes open after you chart a ruin — the Choir Stones sing the way.'); return; }
  const charted = world.sites.filter((s) => s.charted);
  if (charted.length < 2) return;
  const here = nearestSite(world, ship.x, ship.y, 400);
  const idx = charted.indexOf(here);
  const next = charted[(idx + 1) % charted.length];
  if (!next || next === here) return;
  if (economy.fuel < CONFIG.fuelPerWarp) { toast('Warp needs 12 fuel.'); return; }
  economy.fuel -= CONFIG.fuelPerWarp;
  ship.x = next.x + 120; ship.y = next.y + 40; ship.vx = 0; ship.vy = 0;
  burst(next.x, next.y, '#7ee0ff');
  addLog(log, `Warped to ${next.name} (−12 fuel). The lanes remember the way.`, 'found');
  playBlip(audio, 990, 0.25, 'sine', 0.1);
}

function burst(x, y, color) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * 6.283;
    const sp = 40 + Math.random() * 160;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.9, max: 0.9, size: 2 + Math.random() * 3, color });
  }
}

function autopilotStep(dt) {
  // Demo pilot: fly to the nearest uncharted site, scan it, move on.
  const target = world.sites.find((s) => !s.charted) || null;
  state.autopilotTarget = target;
  if (!target) return;
  const dx = target.x - ship.x, dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  ship.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, diff));
  if (Math.abs(diff) < 0.6 && dist > 90) input.thrust = true;
  else input.thrust = false;
  input.scan = dist < CONFIG.scanRange;
}

function update(dt) {
  state.time += dt;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.style.display = 'none'; }
  if (state.mode === 'title' || state.mode === 'paused') {
    if (state.mode === 'title' && state.autopilot) { state.mode = 'playing'; bannerEl.innerHTML = ''; }
    if (state.mode !== 'playing') return;
  }
  if (state.mode !== 'playing') return;

  // The clock: one sol is 24 minutes of game time; Sol 12 ends the run.
  state.clockMin += dt * (CONFIG.solMinutes / 60) * 60 / 60 * 4;
  if (state.clockMin >= 24 * 60) { state.clockMin -= 24 * 60; state.sol += 1; }
  if (state.sol > CONFIG.solsToChart && !state.won) { endRun(chartedCount(world) === world.sites.length); return; }

  if (state.autopilot) autopilotStep(dt);
  else state.autopilotTarget = null;

  const burned = updateShip(ship, input, dt, economy.fuelBurnFactor);
  economy.fuel = Math.max(0, economy.fuel - burned);
  if (economy.fuel <= 0 && shipSpeed(ship) < 8) { endRun(false); return; }
  if (economy.fuel < 20 && !state.warnedLowFuel) {
    state.warnedLowFuel = true;
    addLog(log, 'LOW FUEL — reach a station or chart a site to earn refuel credits.', 'alert');
    playWarning(audio);
    toast('LOW FUEL — Marrow Station sells fuel.');
  }
  if (economy.fuel > 25) state.warnedLowFuel = false;

  // Mouse aim: the nose follows the cursor when the mouse moves.
  if (input.mouseX || input.mouseY) {
    const wx = input.mouseX - canvas.width / 2 + state.camera.x;
    const wy = input.mouseY - canvas.height / 2 + state.camera.y;
    if (Math.hypot(wx - ship.x, wy - ship.y) > 60 && input.mouseAim) {
      ship.angle = Math.atan2(wy - ship.y, wx - ship.x);
    }
  }

  const near = nearestSite(world, ship.x, ship.y, CONFIG.scanRange + 60);
  const scanTarget = near && !near.charted && Math.hypot(near.x - ship.x, near.y - ship.y) < CONFIG.scanRange ? near : null;
  const evt = updateScanner(scanner, scanTarget, input.scan && !!scanTarget, dt, (p) => {
    if (Math.floor(p * 10) !== Math.floor((p - dt / 1.6) * 10)) playScanTick(audio);
  });
  if (evt) {
    const site = evt.site;
    const amount = payChartReward(economy, site);
    economy.fuel = Math.max(0, economy.fuel - CONFIG.fuelPerScan);
    const bonus = applyDiscoveryBonus(economy, site);
    burst(site.x, site.y, site.color);
    playDiscovery(audio);
    addLog(log, `Charted ${site.name} — ${site.blurb} +${amount} cr`, 'found');
    if (bonus) addLog(log, `Discovery: ${bonus.label}. ${bonus.effect}`, 'found');
    if (chartedCount(world) >= 3 && !economy.warpUnlocked) {
      // Warp opens on the first ruin charted; the Choir Stones are the usual one.
      const ruin = world.sites.find((s) => s.kind === 'ruin' && s.charted);
      if (ruin) economy.warpUnlocked = true;
    }
    if (chartedCount(world) === world.sites.length) { endRun(true); return; }
    if (chartedCount(world) === 6) addLog(log, 'Half the Veil charted. The outer ring pays double — go further.', '');
  }

  // Asteroid bump: a glancing hit costs a little fuel, never a life.
  for (const a of world.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.radius + 14) {
      const nx = (ship.x - a.x) / d, ny = (ship.y - a.y) / d;
      ship.vx += nx * 120; ship.vy += ny * 120;
      ship.x += nx * 6; ship.y += ny * 6;
      economy.fuel = Math.max(0, economy.fuel - 1);
      if (!a.hit) { a.hit = true; addLog(log, 'Hull scrape on an asteroid — 1 fuel lost. Mind the rocks.', 'alert'); playWarning(audio); setTimeout(() => { a.hit = false; }, 3000); }
    }
  }
  for (const a of world.asteroids) a.rot += a.spin * dt;

  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);

  // Camera eases onto the ship.
  state.camera.x += (ship.x - state.camera.x) * Math.min(1, dt * 3);
  state.camera.y += (ship.y - state.camera.y) * Math.min(1, dt * 3);

  updateMusic(audio, dt);
  updateHud(near);
}

function updateHud(near) {
  const fuel = Math.round(economy.fuel);
  hud.fuel.innerHTML = `FUEL <b>${fuel}</b>`;
  hud.fuel.className = 'stat' + (fuel < 20 ? ' warn' : '');
  hud.credits.innerHTML = `CREDITS <b>${economy.credits}</b>`;
  const hh = String(Math.floor(state.clockMin / 60)).padStart(2, '0');
  const mm = String(Math.floor(state.clockMin % 60)).padStart(2, '0');
  hud.time.innerHTML = `SOL <b>${state.sol}</b> · ${hh}:${mm}`;
  hud.chart.innerHTML = `CHART <b>${chartPercent(world)}%</b>`;
  hud.sites.innerHTML = `SITES <b>${chartedCount(world)}/12</b>`;
  hud.hold.innerHTML = `HOLD <b>${economy.bonuses.length ? economy.bonuses.join(' · ') : 'empty'}</b>`;
  renderLog(log, logEl);
  const target = near || world.sites.find((s) => !s.charted);
  if (target) {
    panelTitle.textContent = target.charted ? 'CHARTED SITE' : 'NEAREST SITE';
    const d = Math.round(Math.hypot(target.x - ship.x, target.y - ship.y));
    panelBody.innerHTML = `<p><b>${target.name}</b> — ${d}m away</p><p>${target.blurb}</p>` +
      (target.charted ? '<p>Charted. Reward banked.</p>' :
        `<p>Reward: <b>${target.reward} cr</b> · Fly within ${CONFIG.scanRange}m, hold <b>Space</b> / click to scan.</p>`) +
      (economy.warpUnlocked ? '<p>Warp ready — press <b>E</b> to jump between charted sites.</p>' : '') +
      (world.sites.find((s) => s.kind === 'station') ? '<p>Refuel: <b>F</b> near Marrow Station (1 cr/unit).</p>' : '');
  }
  statusEl.textContent = `Fuel ${fuel}, credits ${economy.credits}, ${chartedCount(world)} of 12 sites charted, Sol ${state.sol}.`;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  // Screenshot setups are frozen tableaux: the loop must not drift the ship
  // or cancel the scan before the screenshot is taken.
  if (!shot) update(dt);
  drawScene(ctx, canvas.width, canvas.height, world, ship, scanner, state.camera, state.time, state.particles, state.autopilotTarget);
  if (state.mode === 'title') {
    bannerEl.innerHTML = `<h1>LUMEN DRIFT</h1><p>Chart the Veil — twelve sites, one ship, twelve sols.</p><p class="keys">WASD / arrows — thrust · mouse — aim · Space / click — scan · E — warp · F — refuel · P — pause · M — mute</p><p class="keys">Click or press Enter to launch · Press A for autopilot demo</p>`;
  }
}

if (shot) {
  state.mode = 'playing';
  bannerEl.innerHTML = '';
  applyShot(state, shot);
  state.camera = { x: ship.x, y: ship.y };
  updateHud(nearestSite(world, ship.x, ship.y, 2000));
}
requestAnimationFrame(frame);
