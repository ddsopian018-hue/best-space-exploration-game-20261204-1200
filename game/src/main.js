// VOID REAPERS — game loop, HUD, shop, autopilot and win/lose.
// Hunt pirates, strip wrecks for salvage, rescue and hire crew, buy
// guns, hulls and upgrades at stations, kill three bosses across five
// sectors, and take the gate home a legend.
import { CONFIG, SHIPS, WEAPONS, UPGRADES, SECTORS, BOSSES } from './config.js';
import { makeRng, pick } from './random.js';
import { buildSector, nearestOf, sectorCleared } from './world.js';
import { createShip, updateShip, damageShip, regenShip } from './ship.js';
import { makeBoss, spawnTick, updateEnemies } from './enemies.js';
import { fireWeapon, updateCombat, explode, addFloater } from './combat.js';
import { createCrew, addCrewMember, crewCount, rebuildStats, randomRole } from './crew.js';
import { shopCatalogue, buyItem } from './shop.js';
import { createLog, addLog, renderLog } from './log.js';
import { drawScene } from './render.js';
import { createInput, bindInput } from './input.js';
import {
  createAudio, playLaser, playEnemyLaser, playExplosion, playSalvage,
  playCoin, playAlarm, playRescue, playHit, playBuy, updateMusic,
} from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';
const demo = params.get('demo') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  rng: makeRng(seed),
  world: buildSector(seed, 0),
  ship: createShip(),
  crew: createCrew(),
  stats: null,
  credits: 40,
  parts: 0,
  weaponTier: 0,
  upgrades: [],
  enemies: [],
  bullets: [],
  ebullets: [],
  particles: [],
  floaters: [],
  loot: [],
  salvage: { target: null, progress: 0 },
  mode: 'title', // title | playing | shop | paused | won | dead
  sector: 1,
  kills: 0,
  salvageTotal: 0,
  rescuedTotal: 0,
  camera: { x: 0, y: 0 },
  time: 0,
  autopilot: false,
  autopilotTarget: null,
  bossAnnounced: false,
  gateAnnounced: false,
  warnedLowHull: false,
  score: 0,
};
state.rebuildStats = () => {
  state.stats = rebuildStats(state.crew, state.upgrades, UPGRADES);
  return state.stats;
};
state.rebuildStats();

const log = createLog();
const input = createInput();
const audio = createAudio();
state.log = log; // shots.js reads the log off the run state
bindInput(input, canvas);

const hud = {
  hull: document.getElementById('st-hull'),
  shield: document.getElementById('st-shield'),
  fuel: document.getElementById('st-fuel'),
  credits: document.getElementById('st-credits'),
  parts: document.getElementById('st-parts'),
  sector: document.getElementById('st-sector'),
  crew: document.getElementById('st-crew'),
  ship: document.getElementById('st-ship'),
};
const logEl = document.getElementById('log-lines');
const bannerEl = document.getElementById('banner');
const panelTitle = document.getElementById('panel-title');
const panelBody = document.getElementById('panel-body');
const toastEl = document.getElementById('toast');
const statusEl = document.getElementById('status');
const shopEl = document.getElementById('shop');
const shopListEl = document.getElementById('shop-list');
const bossBarEl = document.getElementById('bossbar');

let toastTimer = 0;
function toast(text) {
  toastEl.textContent = text;
  toastEl.style.display = 'block';
  toastTimer = 3;
}

addLog(log, 'VOID REAPERS on station. Five sectors, three bosses, one last job.', '');
addLog(log, 'WASD — thrust · mouse — aim · click / Space — fire · E — salvage / rescue.', '');
addLog(log, 'Kill pirates, strip wrecks, crew up, and spend it all at Haven Ring.', '');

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
  addLog(log, 'Run started. Nearest pirates are already closing in.', '');
  playBuy(audio);
}

function scoreRun() {
  return state.credits + state.parts * 5 + state.kills * 10
    + state.rescuedTotal * 25 + (state.sector - 1) * 200
    + (state.mode === 'won' ? 500 : 0);
}

function endRun(won) {
  state.mode = won ? 'won' : 'dead';
  state.score = scoreRun();
  if (won) {
    bannerEl.innerHTML = `<h1>RIM RECLAIMED</h1><p>KARGHUL is scrap. Five sectors, ${state.kills} kills, ${crewCount(state.crew)} crew aboard.<br>Score ${state.score} · ${state.credits} credits · ${state.parts} parts · ${state.salvageTotal} wrecks stripped</p><p class="keys">Press R to run it again</p>`;
    addLog(log, 'THE RIM IS RECLAIMED. The Reapers fly home legends.', 'found');
    playRescue(audio);
  } else {
    bannerEl.innerHTML = `<h1>SHIP LOST</h1><p>The hull gave out in sector ${state.sector} — ${state.kills} kills, ${state.credits} credits banked.<br>Score ${state.score}</p><p class="keys">Press R to run it again</p>`;
    addLog(log, 'Hull breach. The Reapers go down fighting.', 'alert');
    playExplosion(audio, true);
  }
}

function restart() {
  const q = shot ? `?shot=${shot}&seed=${seed}` : `?seed=${seed}`;
  location.search = q;
}

function openShop() {
  if (state.mode !== 'playing') return;
  state.mode = 'shop';
  state.shopItems = shopCatalogue(state);
  renderShop();
  shopEl.style.display = 'block';
}

function closeShop() {
  if (state.mode !== 'shop') return;
  state.mode = 'playing';
  shopEl.style.display = 'none';
}

function renderShop() {
  const station = nearestStation();
  shopListEl.innerHTML = state.shopItems.map((item, i) => `
    <button data-i="${i}" ${state.credits < item.price ? 'disabled' : ''}>
      <b>${i + 1}. ${item.name}</b> — ${item.price} cr<br><span>${item.desc}</span>
    </button>`).join('')
    + `<p class="shop-note">Credits ${state.credits} · Parts ${state.parts} · Crew ${crewCount(state.crew)}/${state.crew.slots} · ${station ? station.name : 'Station'}</p>`
    + '<p class="shop-note">Keys 1-9 buy · Esc closes · F refuels are listed above</p>';
  shopListEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => buyShopItem(Number(btn.dataset.i)));
  });
}

function buyShopItem(i) {
  const item = state.shopItems[i];
  if (!item) return;
  const res = buyItem(state, item);
  if (res.ok) {
    addLog(log, res.text, 'found');
    playBuy(audio);
  } else {
    toast(res.reason);
    playHit(audio);
  }
  state.shopItems = shopCatalogue(state);
  renderShop();
}

function nearestStation() {
  return nearestOf(state.world.stations, state.ship.x, state.ship.y, CONFIG.dockRange);
}

function tryRescue() {
  const pod = nearestOf(state.world.pods, state.ship.x, state.ship.y, CONFIG.podRange, (p) => !p.rescued);
  if (!pod) return;
  if (state.crew.members.length >= state.crew.slots) {
    toast('No free berths — buy Crew Quarters at a station.');
    return;
  }
  pod.rescued = true;
  const role = randomRole(state.rng);
  const member = addCrewMember(state.crew, role);
  state.rescuedTotal += 1;
  state.rebuildStats();
  addLog(log, `Rescued ${member.name} from a pod — ${role} joins the crew.`, 'found');
  playRescue(audio);
  addFloater(state, pod.x, pod.y - 24, `${member.name} · ${role}`, '#8dff9e');
}

function tryGate() {
  const gate = state.world.gate;
  if (!gate.open) { toast('The gate is locked — clear the sector first.'); return; }
  if (Math.hypot(gate.x - state.ship.x, gate.y - state.ship.y) > CONFIG.gateRange) {
    toast('Fly to the warp gate to jump on.');
    return;
  }
  nextSector();
}

function nextSector() {
  state.sector += 1;
  state.world = buildSector(seed, state.sector - 1);
  state.enemies = [];
  state.bullets = [];
  state.ebullets = [];
  state.loot = [];
  state.salvage = { target: null, progress: 0 };
  state.bossAnnounced = false;
  state.gateAnnounced = false;
  state.ship.x = state.world.stations[0].x + 140;
  state.ship.y = state.world.stations[0].y;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.camera = { x: state.ship.x, y: state.ship.y };
  addLog(log, `Warped into ${state.world.def.name} — ${state.world.def.flavor}`, 'found');
  playAlarm(audio);
  toast(`SECTOR ${state.sector}/5 — ${state.world.def.name}`);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' || e.code === 'Space') startGame();
  if (e.code === 'KeyR' && (state.mode === 'won' || state.mode === 'dead')) restart();
  if (e.code === 'KeyP' && state.mode === 'playing') {
    state.mode = 'paused';
    bannerEl.innerHTML = '<h1>PAUSED</h1><p class="keys">Press P to resume</p>';
  } else if (e.code === 'KeyP' && state.mode === 'paused') {
    state.mode = 'playing';
    bannerEl.innerHTML = '';
  }
  if (e.code === 'KeyM') { audio.muted = !audio.muted; toast(audio.muted ? 'Sound off' : 'Sound on'); }
  if (e.code === 'KeyA') {
    state.autopilot = !state.autopilot;
    toast(state.autopilot ? 'Autopilot demo on' : 'Autopilot off');
    if (state.autopilot && state.mode === 'title') startGame();
  }
  if (e.code === 'KeyF' && state.mode === 'playing' && nearestStation()) openShop();
  if (e.code === 'KeyG' && state.mode === 'playing') tryGate();
  if (e.code === 'KeyE' && state.mode === 'playing') tryRescue();
  if (e.code === 'Escape' && state.mode === 'shop') closeShop();
  if (state.mode === 'shop' && /^Digit[1-9]$/.test(e.code)) {
    buyShopItem(Number(e.code.slice(5)) - 1);
  }
});
canvas.addEventListener('click', () => { if (state.mode === 'title') startGame(); });

function autopilotStep(dt) {
  const ship = state.ship;
  // Dodge first: a bolt closer than 180m AND on a path that actually
  // crosses the ship means sidestep out of its way for a beat, guns
  // quiet. Radial bursts mostly miss on their own — only the bolts
  // genuinely aimed at the hull trigger a dodge, so the pilot keeps
  // firing instead of burning all its fuel sidestepping.
  let dodge = null;
  for (const b of state.ebullets) {
    const dx = ship.x - b.x;
    const dy = ship.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 180 || d < 1) continue;
    const bl = Math.hypot(b.vx, b.vy) || 1;
    const closing = (dx * b.vx + dy * b.vy) / (d * bl);
    if (closing > 0.96) { dodge = b; break; }
  }
  if (dodge) {
    const boltAngle = Math.atan2(dodge.vy, dodge.vx);
    ship.angle = boltAngle + Math.PI / 2;
    input.thrust = true;
    input.fire = false;
    input.salvage = false;
    state.autopilotTarget = state.enemies.find((e) => e.boss) || null;
  } else {
    // Target priority: a pirate closing in first (adds kill you while you
    // stare at the boss — the Choir sings drones into being), then the
    // boss, then the nearest pirate, then the next wreck.
    const boss = state.enemies.find((e) => e.boss);
    const pirate = nearestOf(state.enemies, ship.x, ship.y, 4000);
    const closePirate = nearestOf(state.enemies, ship.x, ship.y, 420, (e) => !e.boss);
    const wreck = nearestOf(state.world.wrecks, ship.x, ship.y, 4000, (w) => !w.stripped);
    const stationFar = nearestOf(state.world.stations, ship.x, ship.y, 5000);
    let target = closePirate || boss || pirate || wreck || null;
    if (!target && state.credits >= 300 && stationFar) target = stationFar;
    if (!target && state.world.gate.open) target = state.world.gate;
    if (!target && (ship.fuel < 45 || ship.hull < ship.hullMax * 0.4)) target = stationFar;
    state.autopilotTarget = target;
    if (!target) { input.thrust = false; input.fire = false; }
    else {
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const dist = Math.hypot(dx, dy);
      const want = Math.atan2(dy, dx);
      ship.angle = want;
      const isEnemy = (boss && target === boss) || (pirate && target === pirate);
      const inRange = isEnemy ? dist < 520 : dist > 90;
      input.thrust = inRange;
      input.fire = !!isEnemy && dist < 560;
      input.salvage = !isEnemy && wreck && target === wreck && dist < CONFIG.salvageRange;
      if (isEnemy && dist < 200) input.thrust = false;
    }
  }
  // Auto-refuel at a station when broke on fuel.
  const station = nearestStation();
  if (station && ship.fuel < 40 && state.credits > 20) {
    const need = Math.floor(ship.fuelMax - ship.fuel);
    const cost = Math.min(state.credits, need * CONFIG.refuelPrice);
    state.credits -= cost;
    ship.fuel += cost;
    addLog(log, `Autopilot refuelled ${cost} units at ${station.name}.`, 'found');
  }
  // Auto-shop while docked: weapon first, then a better hull, then the
  // next upgrade on the list, keeping a 100 cr reserve. A demo pilot that
  // never spends its 1,000+ credits flies a starter Skiff into boss 2.
  if (station) {
    for (let n = 0; n < 4; n++) {
      const items = shopCatalogue(state).filter((i) => i.price <= state.credits - 100);
      if (!items.length) break;
      const pickItem = items.find((i) => i.kind === 'weapon')
        || items.find((i) => i.kind === 'hull')
        || items[0];
      const res = buyItem(state, pickItem);
      if (!res.ok) break;
      addLog(log, `[Auto] ${res.text}`, 'found');
    }
  }
  // The demo pilot also rescues pods and takes open gates, so a watched
  // demo plays the whole loop instead of stalling at the sector gate.
  const pod = nearestOf(state.world.pods, ship.x, ship.y, CONFIG.podRange, (p) => !p.rescued);
  if (pod) tryRescue();
  if (state.world.gate.open && Math.hypot(state.world.gate.x - ship.x, state.world.gate.y - ship.y) < CONFIG.gateRange) {
    nextSector();
  }
}

function update(dt) {
  state.time += dt;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.style.display = 'none'; }
  if (state.mode === 'title') {
    if (state.autopilot || demo) { state.autopilot = true; startGame(); }
    if (state.mode !== 'playing') return;
  }
  if (state.mode !== 'playing') return;

  if (state.autopilot) autopilotStep(dt);
  else state.autopilotTarget = null;

  // Mouse aim: the nose follows the cursor.
  if (input.mouseAim) {
    const wx = input.mouseX - canvas.width / 2 + state.camera.x;
    const wy = input.mouseY - canvas.height / 2 + state.camera.y;
    if (Math.hypot(wx - state.ship.x, wy - state.ship.y) > 60) {
      state.ship.angle = Math.atan2(wy - state.ship.y, wx - state.ship.x);
    }
  }

  const burned = updateShip(state.ship, input, dt, state.stats.speed * (SHIPS.find((s) => s.id === state.ship.classId) || SHIPS[0]).speed);
  state.ship.fuel = Math.max(0, state.ship.fuel - burned);
  if (!input.thrust) state.ship.fuel = Math.min(state.ship.fuelMax, state.ship.fuel + CONFIG.fuelTrickle * dt);
  regenShip(state.ship, dt, state.time, state.stats.hullRegen, CONFIG.shieldRegenRate + state.stats.shieldRegen);

  if (input.fire && fireWeapon(state)) playLaser(audio);

  spawnTick(state, dt);
  updateEnemies(state, dt);
  const events = updateCombat(state, dt);
  for (const ev of events) handleCombatEvent(ev);

  if (state.ship.hull <= 0) { endRun(false); return; }
  if (state.ship.hull < 30 && !state.warnedLowHull) {
    state.warnedLowHull = true;
    addLog(log, 'HULL CRITICAL — break off and refit at a station.', 'alert');
    playAlarm(audio);
    toast('HULL CRITICAL — dock at a station.');
  }
  if (state.ship.hull > 45) state.warnedLowHull = false;

  // Boss wakes once the pirate quota is cleared.
  const def = state.world.def;
  if (def.boss && state.world.piratesLeft <= 0 && !state.world.bossSpawned) {
    state.world.bossSpawned = true;
    const bossDef = BOSSES[def.boss];
    const a = Math.atan2(state.ship.y, state.ship.x) + Math.PI;
    const boss = makeBoss(def.boss, state.ship.x + Math.cos(a) * 700, state.ship.y + Math.sin(a) * 700);
    state.enemies.push(boss);
    addLog(log, `${bossDef.name} has found you — kill it to open the gate.`, 'alert');
    playAlarm(audio);
    toast(`${bossDef.name} INBOUND`);
  }
  if (sectorCleared(state.world) && !state.world.gate.open) {
    state.world.gate.open = true;
    if (!state.gateAnnounced) {
      state.gateAnnounced = true;
      addLog(log, 'Sector clear — the warp gate is open. Press G at the gate.', 'found');
      playBuy(audio);
    }
  }

  // Salvage: hold E near an unstripped wreck and the beam does the work.
  const wreck = nearestOf(state.world.wrecks, state.ship.x, state.ship.y, CONFIG.salvageRange, (w) => !w.stripped);
  if (wreck && (input.salvage || state.autopilot)) {
    if (state.salvage.target !== wreck) state.salvage = { target: wreck, progress: 0 };
    state.salvage.progress += dt / CONFIG.salvageTime;
    if (state.salvage.progress >= 1) {
      const credits = Math.round(wreck.value * state.stats.salvage);
      const parts = Math.round(wreck.parts * state.stats.salvage);
      wreck.stripped = true;
      state.salvage = { target: null, progress: 0 };
      state.credits += credits;
      state.parts += parts;
      state.salvageTotal += 1;
      addLog(log, `Stripped ${wreck.name} — found ${wreck.find}. +${credits} cr, +${parts} parts.`, 'found');
      playSalvage(audio);
      explode(state, wreck.x, wreck.y, '#8dff9e', 16, 140);
      addFloater(state, wreck.x, wreck.y - 30, `+${credits} cr`, '#8dff9e');
    }
  } else if (state.salvage.target) {
    state.salvage = { target: null, progress: 0 };
  }

  // Camera eases onto the ship.
  state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 3);
  state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 3);

  updateMusic(audio, dt);
  updateHud();
}

function handleCombatEvent(ev) {
  if (ev.type === 'kill') {
    addLog(log, `Destroyed ${ev.enemy.name} — +${ev.credits} cr, ${ev.parts} parts drifting.`, 'found');
    playExplosion(audio, false);
    playCoin(audio);
  } else if (ev.type === 'boss-kill') {
    const boss = ev.enemy;
    state.world.bossDefeated = true;
    addLog(log, `${boss.name} DESTROYED — +${ev.credits} cr, ${ev.parts} parts. The gate opens.`, 'found');
    playExplosion(audio, true);
    if (boss.kind === 'karghul') { endRun(true); return; }
  } else if (ev.type === 'player-hit' || ev.type === 'ram') {
    playHit(audio);
    if (ev.hullHit > 0) addLog(log, `Hull hit — ${ev.damage} damage, ${Math.round(state.ship.hull)} hull left.`, 'alert');
  } else if (ev.type === 'asteroid') {
    if (ev.hullHit > 0) addLog(log, 'Hull scrape on an asteroid — 4 hull lost. Mind the rocks.', 'alert');
    playHit(audio);
  } else if (ev.type === 'loot-credit' || ev.type === 'loot-part') {
    playCoin(audio);
  }
}

function updateHud() {
  const ship = state.ship;
  const hull = Math.round(ship.hull);
  hud.hull.innerHTML = `HULL <b>${hull}/${ship.hullMax}</b>`;
  hud.hull.className = 'stat' + (hull < 30 ? ' warn' : '');
  const shield = Math.round(ship.shield);
  hud.shield.innerHTML = `SHIELD <b>${shield}/${ship.shieldMax}</b>`;
  const fuel = Math.round(ship.fuel);
  hud.fuel.innerHTML = `FUEL <b>${fuel}</b>`;
  hud.fuel.className = 'stat' + (fuel < 20 ? ' warn' : '');
  hud.credits.innerHTML = `CREDITS <b>${state.credits}</b>`;
  hud.parts.innerHTML = `PARTS <b>${state.parts}</b>`;
  hud.sector.innerHTML = `SECTOR <b>${state.sector}/5</b> · ${state.world.def.name}`;
  hud.crew.innerHTML = `CREW <b>${crewCount(state.crew)}/${state.crew.slots}</b>`;
  hud.ship.innerHTML = `SHIP <b>${ship.name}</b> · ${WEAPONS[state.weaponTier].name}`;
  renderLog(log, logEl);
  const boss = state.enemies.find((e) => e.boss);
  if (boss) {
    bossBarEl.style.display = 'block';
    bossBarEl.innerHTML = `<span>${boss.name}</span><div class="boss-fill" style="width:${boss.hpMax > 0 ? Math.max(0, (boss.hp / boss.hpMax) * 100) : 0}%"></div>`;
  } else {
    bossBarEl.style.display = 'none';
  }
  const nearWreck = nearestOf(state.world.wrecks, ship.x, ship.y, CONFIG.salvageRange + 80, (w) => !w.stripped);
  const nearPod = nearestOf(state.world.pods, ship.x, ship.y, CONFIG.podRange + 60, (p) => !p.rescued);
  const station = nearestStation();
  const target = boss || nearestOf(state.enemies, ship.x, ship.y, 3000) || nearWreck || nearPod || station;
  if (target) {
    const isStation = !!station && target === station;
    panelTitle.textContent = boss ? 'BOSS' : (isStation ? 'STATION' : (nearWreck && target === nearWreck ? 'WRECK' : (nearPod && target === nearPod ? 'ESCAPE POD' : 'HOSTILE')));
    const d = Math.round(Math.hypot(target.x - ship.x, target.y - ship.y));
    let body = `<p><b>${target.name || target.kind || 'Target'}</b> — ${d}m away</p>`;
    if (boss) body += `<p>${boss.hp} / ${boss.hpMax} hull. ${boss.behavior === 'radial' ? 'Radial bursts — keep moving.' : boss.behavior === 'spawn' ? 'It sings drones into being.' : 'Aimed barrages — strafe between volleys.'}</p>`;
    else if (target.hp !== undefined) body += `<p>${target.name} — ${target.hp} hull. Reward ${target.reward} cr + ${target.parts} parts.</p>`;
    else if (nearWreck && target === nearWreck) body += `<p>${target.find} inside. Hold <b>E</b> within ${CONFIG.salvageRange}m to strip it.</p>`;
    else if (nearPod && target === nearPod) body += `<p>A survivor is aboard. Press <b>E</b> to rescue them to your crew.</p>`;
    else if (isStation) body += `<p>${target.blurb}</p><p>Press <b>F</b> to dock — shop, shipyard, hiring, refuel.</p>`;
    body += `<p>Pirates left in sector: <b>${state.world.piratesLeft}</b> · Kills: <b>${state.kills}</b></p>`;
    if (state.crew.members.length) {
      body += `<p>Crew: <b>${state.crew.members.map((m) => `${m.name.split(' ')[0]} (${m.role})`).join(', ')}</b></p>`;
    }
    panelBody.innerHTML = body;
  }
  statusEl.textContent = `Hull ${hull}, shield ${shield}, fuel ${fuel}, credits ${state.credits}, sector ${state.sector} of 5, ${crewCount(state.crew)} crew.`;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  // Screenshot setups are frozen tableaux: the loop must not drift the ship
  // or finish the salvage before the screenshot is taken.
  if (!shot) update(dt);
  drawScene(ctx, canvas.width, canvas.height, state);
  if (state.mode === 'title') {
    bannerEl.innerHTML = `<h1>VOID REAPERS</h1><p>Hunt pirates. Strip wrecks. Crew the Rim. — 5 sectors · 6 hulls · 3 bosses · 24 upgrades</p><p class="keys">WASD / arrows — thrust · mouse — aim · click / Space — fire · E — salvage / rescue · F — dock · G — gate · P — pause · M — mute</p><p class="keys">Click or press Enter to launch · Press A for autopilot demo</p>`;
  }
}

if (shot) {
  state.mode = 'playing';
  bannerEl.innerHTML = '';
  const camBefore = { x: state.camera.x, y: state.camera.y };
  applyShot(state, shot, seed);
  // A shot may place its own camera (title keeps the ship off the banner);
  // otherwise centre on the ship.
  if (state.camera.x === camBefore.x && state.camera.y === camBefore.y) {
    state.camera = { x: state.ship.x, y: state.ship.y };
  }
  updateHud();
}
if (demo && !shot) {
  state.autopilot = true;
  startGame();
}
// Debug hook for headless playtests only: ?debug=1 exposes the run state.
if (params.get('debug') === '1') window.__voidReapers = state;
requestAnimationFrame(frame);
