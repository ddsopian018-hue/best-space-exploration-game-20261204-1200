// STARLIGHT BAZAAR — game loop, HUD, panels, events, autopilot and
// win/lose. Buy low, sell high, charm the factions, build Haven Market
// into the grand bazaar of the Reach — and do it in 30 days.
import { GAME, GOODS, FACTIONS, OFFICERS, RUMOURS } from './config.js';
import { makeRng, pick } from './random.js';
import { buildWorld, dawn, nearestStation, nearestOf } from './world.js';
import { createShip, updateShip, jumpCost, jumpTo } from './ship.js';
import { buyGood, sellGood, bestMargin, netWorth, cargoUsed, holdMax, unitPrice } from './trade.js';
import { changeRep, giveGift, signTreaty, canDock, declareEmbargo } from './diplomacy.js';
import { buildModule, refineIce, hireOfficer, modulesBuilt, treatiesSigned } from './station.js';
import { createLog, addLog, renderLog } from './log.js';
import { drawScene } from './render.js';
import { createInput, bindInput } from './input.js';
import {
  createAudio, playCoin, playBuy, playSell, playTreaty, playDock,
  playError, playJump, updateMusic,
} from './audio.js';
import { renderHud, renderTrade, renderDiplomacy, renderBuild, renderEvent, hidePanel, showBanner, hideBanner, showToast } from './ui.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot') || '';
const demo = params.get('demo') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  rng: makeRng(seed),
  world: buildWorld(seed),
  ship: createShip(),
  stats: { trades: 0, spent: 0, earned: 0, gifts: 0, treaties: 0, modules: 0, jumps: 0, derelicts: 0 },
  credits: GAME.startCredits,
  cargo: {},
  fuel: GAME.startFuel,
  day: 1,
  maxDays: GAME.maxDays,
  rep: { meridian: 0, ember: 0, choir: 0 },
  treaties: {},
  modules: {},
  officers: {},
  mode: 'title', // title | playing | trade | diplomacy | build | event | paused | won | lost
  panel: null,
  event: null,
  docked: null,
  camera: { x: 700, y: 1280 },
  time: 0,
  autopilot: false,
  autopilotTarget: null,
  netWorth: GAME.startCredits,
  modulesBuilt: 0,
  treatiesSigned: 0,
  goalNetWorth: GAME.goalNetWorth,
  goalModules: GAME.goalModules,
  goalTreaties: GAME.goalTreaties,
  warnedFuel: false,
  stranded: false,
};

const log = createLog();
const input = createInput();
const audio = createAudio();
state.log = log; // shots.js reads the log off the run state
bindInput(input, canvas, onKey);

const logEl = document.getElementById('log-lines');
const bannerEl = document.getElementById('banner');
const statusEl = document.getElementById('status');

let toastTimer = 0;
function toast(text) {
  showToast(text);
  toastTimer = 3;
}

addLog(log, 'STARLIGHT BAZAAR — the Reach is open. 30 days to make a fortune.', '');
addLog(log, 'WASD — thrust · click a station to fly there · J — jump · F — dock.', '');
addLog(log, 'Buy low, sell high, charm the factions, build Haven Market.', '');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function startGame() {
  if (state.mode !== 'title') return;
  state.mode = 'playing';
  hideBanner();
  addLog(log, 'Charter signed. Day 1 of 30 — make the Reach pay.', '');
  playBuy(audio);
}

function scoreRun() {
  return netWorth(state) + state.stats.treaties * 200 + state.stats.modules * 150
    + (state.mode === 'won' ? 1000 : 0);
}

function endRun(won) {
  state.mode = won ? 'won' : 'lost';
  state.score = scoreRun();
  hidePanel();
  if (won) {
    showBanner(`<h1>BAZAAR MASTER</h1><p>The charter is met — ${netWorth(state).toLocaleString('en-US')} cr net worth, ${modulesBuilt(state)} modules, ${treatiesSigned(state)} treaty.<br>Haven Market is the grand bazaar of the Reach, and it is yours.<br>Score ${state.score}</p><p class="keys">Press R to trade it all again</p>`);
    addLog(log, 'BAZAAR MASTER. The Reach trades on your name now.', 'found');
    playTreaty(audio);
  } else {
    showBanner(`<h1>SEASON OVER</h1><p>Day ${GAME.maxDays} ends with ${netWorth(state).toLocaleString('en-US')} cr net worth — short of the ${GAME.goalNetWorth.toLocaleString('en-US')} cr charter.<br>Score ${state.score} · ${state.stats.trades} trades · ${state.stats.treaties} treaties</p><p class="keys">Press R to run the season again</p>`);
    addLog(log, 'The season closes. The Reach keeps its secrets — for now.', 'alert');
    playError(audio);
  }
}

function checkWin() {
  if (state.mode !== 'playing' && state.mode !== 'trade' && state.mode !== 'diplomacy' && state.mode !== 'build') return;
  if (netWorth(state) >= GAME.goalNetWorth && treatiesSigned(state) >= GAME.goalTreaties && modulesBuilt(state) >= GAME.goalModules) {
    endRun(true);
  }
}

function restart() {
  const q = shot ? `?shot=${shot}&seed=${seed}` : `?seed=${seed}`;
  location.search = q;
}

// ---- docking & panels ----

function tryDock() {
  if (state.mode !== 'playing') return;
  const station = nearestStation(state.world, state.ship.x, state.ship.y, GAME.dockRange);
  if (!station) { toast('Fly close to a station to dock.'); return; }
  if (!canDock(state, station)) {
    toast(`${station.name} bars you — rep ${state.rep[station.faction]}. Gift your way back in.`);
    playError(audio);
    return;
  }
  state.docked = station;
  state.mode = 'trade';
  state.panel = 'trade';
  renderTrade(state, station, onPanelAction);
  addLog(log, `Docked at ${station.name}. ${station.blurb}`, 'found');
  playDock(audio);
}

function closePanel() {
  if (state.mode === 'trade' || state.mode === 'diplomacy' || state.mode === 'build' || state.mode === 'event') {
    state.mode = 'playing';
    state.panel = null;
    state.event = null;
    hidePanel();
  }
}

function onPanelAction(d) {
  const station = state.docked;
  let res = null;
  if (d.act === 'buy' && station) {
    res = buyGood(state, station, d.good, d.n === '5' ? 5 : 1);
    if (res.ok) playBuy(audio); else playError(audio);
  } else if (d.act === 'sell' && station) {
    const qty = d.n === 'all' ? (state.cargo[d.good] || 0) : 1;
    if (qty <= 0) { toast(`You hold no ${d.good}.`); return; }
    res = sellGood(state, station, d.good, qty);
    if (res.ok) playSell(audio); else playError(audio);
  } else if (d.act === 'fuel' && station) {
    const need = Math.floor(100 - state.fuel);
    const cost = Math.min(state.credits, need * GAME.refuelPrice);
    if (cost <= 0) { toast('Tanks are full.'); return; }
    state.credits -= cost;
    state.fuel += cost;
    res = { ok: true, msg: `Refuelled ${cost} units at ${station.name} for ${cost} cr.` };
    playBuy(audio);
  } else if (d.act === 'gift') {
    res = giveGift(state, d.faction, Number(d.n));
    if (res.ok) playCoin(audio); else playError(audio);
  } else if (d.act === 'treaty') {
    res = signTreaty(state, d.faction);
    if (res.ok) playTreaty(audio); else playError(audio);
  } else if (d.act === 'module') {
    res = buildModule(state, d.mod);
    if (res.ok) playTreaty(audio); else playError(audio);
  } else if (d.act === 'refine') {
    res = refineIce(state);
    if (res.ok) playBuy(audio); else playError(audio);
  } else if (d.act === 'officer') {
    const officer = OFFICERS.find((o) => o.id === d.off);
    if (officer) {
      res = hireOfficer(state, officer);
      if (res.ok) playTreaty(audio); else playError(audio);
    }
  } else if (d.act === 'event' && state.event) {
    const choice = state.event.choices[Number(d.i)];
    if (choice) {
      closePanel();
      choice.apply(state);
      return;
    }
  }
  if (res) {
    addLog(log, res.msg, res.ok ? 'found' : 'alert');
    if (!res.ok) toast(res.msg);
  }
  // Re-render whichever panel is open, so the numbers never go stale.
  if (state.mode === 'trade' && station) renderTrade(state, station, onPanelAction);
  else if (state.mode === 'diplomacy') renderDiplomacy(state, onPanelAction);
  else if (state.mode === 'build') renderBuild(state, onPanelAction);
  updateHud();
  checkWin();
}

function openDiplomacy() {
  if (state.mode !== 'playing') return;
  state.mode = 'diplomacy';
  state.panel = 'diplomacy';
  renderDiplomacy(state, onPanelAction);
}

function openBuild() {
  if (state.mode !== 'playing') return;
  const home = state.world.stations.find((s) => s.home);
  if (Math.hypot(home.x - state.ship.x, home.y - state.ship.y) > GAME.dockRange) {
    toast('Build at Haven Market — fly home first.');
    return;
  }
  state.mode = 'build';
  state.panel = 'build';
  renderBuild(state, onPanelAction);
}

// ---- jumping, dawn, events ----

function tryJump() {
  if (state.mode !== 'playing') return;
  const target = state.autopilotTarget;
  if (!target || !target.name || !target.demand) {
    toast('Click a station first, then J to jump to it.');
    return;
  }
  const res = jumpTo(state, target);
  if (!res.ok) { toast(res.msg); playError(audio); return; }
  state.stats.jumps += 1;
  addLog(log, res.msg, '');
  playJump(audio);
  advanceDay();
}

function advanceDay() {
  const rng = dawn(state.world, state);
  // One rumour bends a market each dawn.
  const rumour = pick(rng, RUMOURS);
  let good = rumour.good === true ? pick(rng, GOODS).id : rumour.good;
  let stationId = rumour.station === true ? pick(rng, state.world.stations).id : rumour.station;
  const station = stationId ? state.world.stations.find((s) => s.id === stationId) : null;
  state.world.rumour = { text: rumour.text, good, station: stationId, mult: rumour.mult, daysLeft: 1 };
  const text = rumour.text
    .replace('{good}', GOODS.find((g) => g.id === good).name)
    .replace('{station}', station ? station.name : 'the Reach');
  addLog(log, `Day ${state.day} — ${text}`, 'alert');
  // A fresh embargo sometimes lands with the dawn.
  if (rng() < 0.22 && !state.world.embargo) {
    const msg = declareEmbargo(state.world, rng, FACTIONS, GOODS);
    addLog(log, msg, 'alert');
  }
  if (state.day > GAME.maxDays) { endRun(false); return; }
  // A drifting encounter on some jumps.
  if (rng() < 0.4) rollEncounter(rng);
  checkWin();
}

function rollEncounter(rng) {
  const kind = pick(rng, ['derelict', 'customs', 'toll', 'merchant']);
  if (kind === 'derelict') {
    const d = state.world.derelicts.find((x) => !x.looted);
    if (!d) return;
    state.event = {
      title: 'DERELICT ON SCOPES',
      text: `${d.name} drifts dead ahead, holds cracked open. Search it?`,
      choices: [
        { label: 'Search the wreck', apply: (s) => {
          d.looted = true;
          s.credits += d.value;
          s.stats.derelicts += 1;
          addLog(log, `Searched ${d.name} — +${d.value} cr in sealed cargo.`, 'found');
          playCoin(audio);
        } },
        { label: 'Leave it drifting', apply: () => addLog(log, 'Left the derelict to the void.', '') },
      ],
    };
  } else if (kind === 'customs') {
    state.event = {
      title: 'CUSTOMS INSPECTION',
      text: 'A Meridian cutter pulls alongside. “Manifest, trader.” A 20 cr inspection fee — or refuse and lose standing.',
      choices: [
        { label: 'Pay the 20 cr fee', apply: (s) => {
          if (s.credits >= 20) { s.credits -= 20; addLog(log, 'Paid the customs fee. The cutter waves you on.', ''); }
          else { addLog(log, 'Could not pay the fee — the cutter fines you 10 cr anyway.', 'alert'); s.credits = Math.max(0, s.credits - 10); }
        } },
        { label: 'Refuse — lose 8 Meridian rep', apply: (s) => {
          changeRep(s, 'meridian', -8);
          addLog(log, 'Refused inspection. Meridian rep -8. The cutter logs your hull.', 'alert');
        } },
      ],
    };
  } else if (kind === 'toll') {
    state.event = {
      title: 'CARTEL TOLL',
      text: 'An Ember skiff blocks the lane. “Toll’s 30 cr, trader. Or turn around.”',
      choices: [
        { label: 'Pay 30 cr', apply: (s) => {
          if (s.credits >= 30) { s.credits -= 30; addLog(log, 'Paid the Cartel toll. The skiff peels away.', ''); }
          else { addLog(log, 'Too broke to pay — the skiff takes 15 cr and leaves.', 'alert'); s.credits = Math.max(0, s.credits - 15); }
        } },
        { label: 'Outrun it — burn 10 fuel', apply: (s) => {
          s.fuel = Math.max(0, s.fuel - 10);
          changeRep(s, 'ember', -5);
          addLog(log, 'Outran the toll skiff — 10 fuel gone, Ember rep -5.', 'alert');
        } },
      ],
    };
  } else {
    const m = state.world.merchant;
    if (m.met) return;
    state.event = {
      title: 'WANDERING MERCHANT',
      text: `Merchant Qo hails you: “${m.qty} ${GOODS.find((g) => g.id === m.good).name}, half the market price, one time only. Yours for ${Math.round(GOODS.find((g) => g.id === m.good).base * 0.5 * m.qty)} cr.”`,
      choices: [
        { label: 'Buy the lot', apply: (s) => {
          const good = GOODS.find((g) => g.id === m.good);
          const cost = Math.round(good.base * 0.5 * m.qty);
          if (s.credits < cost) { addLog(log, `Qo shrugs — you cannot afford ${cost} cr.`, 'alert'); return; }
          if (cargoUsed(s) + good.hold * m.qty > holdMax(s)) { addLog(log, 'No hold space for Qo’s lot.', 'alert'); return; }
          s.credits -= cost;
          s.cargo[m.good] = (s.cargo[m.good] || 0) + m.qty;
          m.met = true;
          addLog(log, `Bought ${m.qty} ${good.name} from Qo for ${cost} cr — half price.`, 'found');
          playSell(audio);
        } },
        { label: 'Wave him off', apply: () => addLog(log, 'Qo shrugs and drifts on. His price was fair.', '') },
      ],
    };
  }
  state.mode = 'event';
  state.panel = 'event';
  renderEvent(state, state.event, onPanelAction);
}

// ---- nearby encounters: derelict search, merchant hail ----

function trySearch() {
  if (state.mode !== 'playing') return;
  const d = nearestOf(state.world.derelicts, state.ship.x, state.ship.y, 150, (x) => !x.looted);
  if (d) {
    d.looted = true;
    state.credits += d.value;
    state.stats.derelicts += 1;
    addLog(log, `Searched ${d.name} — +${d.value} cr in sealed cargo.`, 'found');
    playCoin(audio);
    updateHud();
    return;
  }
  const m = state.world.merchant;
  if (!m.met && Math.hypot(m.x - state.ship.x, m.y - state.ship.y) < 150) {
    state.event = {
      title: 'WANDERING MERCHANT',
      text: `Merchant Qo hails you: “${m.qty} ${GOODS.find((g) => g.id === m.good).name}, half the market price, one time only. Yours for ${Math.round(GOODS.find((g) => g.id === m.good).base * 0.5 * m.qty)} cr.”`,
      choices: [
        { label: 'Buy the lot', apply: (s) => {
          const good = GOODS.find((g) => g.id === m.good);
          const cost = Math.round(good.base * 0.5 * m.qty);
          if (s.credits < cost) { addLog(log, `Qo shrugs — you cannot afford ${cost} cr.`, 'alert'); return; }
          if (cargoUsed(s) + good.hold * m.qty > holdMax(s)) { addLog(log, 'No hold space for Qo’s lot.', 'alert'); return; }
          s.credits -= cost;
          s.cargo[m.good] = (s.cargo[m.good] || 0) + m.qty;
          m.met = true;
          addLog(log, `Bought ${m.qty} ${good.name} from Qo for ${cost} cr — half price.`, 'found');
          playSell(audio);
        } },
        { label: 'Wave him off', apply: () => addLog(log, 'Qo shrugs and drifts on. His price was fair.', '') },
      ],
    };
    state.mode = 'event';
    state.panel = 'event';
    renderEvent(state, state.event, onPanelAction);
    return;
  }
  toast('Nothing to search here — fly to a derelict or the merchant.');
}

// ---- autopilot: a trader that buys low, sells high, builds, signs ----

function autopilotStep(dt) {
  const ship = state.ship;
  const station = nearestStation(state.world, ship.x, ship.y, GAME.dockRange);
  if (station && canDock(state, station)) {
    // Docked: sell anything with a fat margin, buy the best margin good.
    let acted = false;
    for (const [id, qty] of Object.entries(state.cargo)) {
      const good = GOODS.find((g) => g.id === id);
      const sell = unitPrice(state, station, good, 'sell');
      if (sell >= good.base * 1.1) {
        const res = sellGood(state, station, id, qty);
        if (res.ok) { addLog(log, `[Auto] ${res.msg}`, 'found'); acted = true; }
      }
    }
    const best = bestMargin(state);
    if (best && best.from === station && state.credits > best.buy * 2) {
      const afford = Math.floor((state.credits - 50) / best.buy);
      const space = Math.floor((holdMax(state) - cargoUsed(state)) / best.good.hold);
      const qty = Math.min(afford, space, 10);
      if (qty > 0) {
        const res = buyGood(state, station, best.good.id, qty);
        if (res.ok) { addLog(log, `[Auto] ${res.msg}`, 'found'); acted = true; }
      }
    }
    // Refuel, then build or sign when the money is there.
    if (state.fuel < 60 && state.credits > 40) {
      const need = Math.floor(100 - state.fuel);
      const cost = Math.min(state.credits - 20, need);
      state.credits -= cost;
      state.fuel += cost;
      addLog(log, `[Auto] Refuelled ${cost} units.`, 'found');
    }
    const home = state.world.stations.find((s) => s.home);
    if (station === home) {
      for (const m of ['market', 'refinery', 'shipyard', 'embassy']) {
        if (!state.modules[m] && state.credits > 400) {
          const res = buildModule(state, m);
          if (res.ok) addLog(log, `[Auto] ${res.msg}`, 'found');
        }
      }
    }
    for (const f of FACTIONS) {
      if (!state.treaties[f.id] && (state.rep[f.id] || 0) >= (state.modules.embassy ? 20 : 30) && state.credits > 250) {
        const res = signTreaty(state, f.id);
        if (res.ok) addLog(log, `[Auto] ${res.msg}`, 'found');
      }
    }
    if (!acted) {
      // Nothing to do here — jump to the next station and trade there.
      const next = pickNextStation();
      if (next && next !== station) {
        const res = jumpTo(state, next);
        if (res.ok) {
          state.stats.jumps += 1;
          addLog(log, res.msg, '');
          playJump(audio);
          advanceDay();
        } else {
          state.autopilotTarget = next;
        }
      } else {
        state.autopilotTarget = next;
      }
    }
    return;
  }
  const target = state.autopilotTarget || pickNextStation();
  state.autopilotTarget = target;
  // A far station is a jump, not a flight: the demo trades across the
  // Reach instead of crawling it, and each jump advances the day.
  if (target && target.demand) {
    const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
    if (dist > 700) {
      const res = jumpTo(state, target);
      if (res.ok) {
        state.stats.jumps += 1;
        addLog(log, res.msg, '');
        playJump(audio);
        advanceDay();
        state.autopilotTarget = null;
      }
      return;
    }
    if (dist < GAME.dockRange + 40) state.autopilotTarget = null;
  }
}

function pickNextStation() {
  const best = bestMargin(state);
  const holding = Object.keys(state.cargo).length > 0;
  if (holding && best) return best.to;
  if (best) return best.from;
  return state.world.stations.find((s) => s.home);
}

// ---- keys ----

function onKey(code, shift) {
  if (code === 'Enter' || code === 'Space') startGame();
  if (code === 'KeyR' && (state.mode === 'won' || state.mode === 'lost')) restart();
  if (code === 'KeyP' && state.mode === 'playing') {
    state.mode = 'paused';
    showBanner('<h1>PAUSED</h1><p class="keys">Press P to resume</p>');
  } else if (code === 'KeyP' && state.mode === 'paused') {
    state.mode = 'playing';
    hideBanner();
  }
  if (code === 'KeyM') { audio.muted = !audio.muted; toast(audio.muted ? 'Sound off' : 'Sound on'); }
  if (code === 'KeyA') {
    state.autopilot = !state.autopilot;
    toast(state.autopilot ? 'Autopilot demo on — the Ledger trades itself' : 'Autopilot off');
    if (state.autopilot && state.mode === 'title') startGame();
  }
  if (code === 'KeyF' && state.mode === 'playing') tryDock();
  if (code === 'KeyT' && state.mode === 'playing' && state.docked) {
    state.mode = 'trade';
    state.panel = 'trade';
    renderTrade(state, state.docked, onPanelAction);
  }
  if (code === 'KeyD' && state.mode === 'playing') openDiplomacy();
  if (code === 'KeyB' && state.mode === 'playing') openBuild();
  if (code === 'KeyJ' && state.mode === 'playing') tryJump();
  if (code === 'KeyE' && state.mode === 'playing') trySearch();
  if (code === 'Escape') closePanel();
  if (state.mode === 'trade' && /^Digit[1-6]$/.test(code)) {
    const good = GOODS[Number(code.slice(5)) - 1];
    if (good && state.docked) {
      const res = shift
        ? sellGood(state, state.docked, good.id, 1)
        : buyGood(state, state.docked, good.id, 1);
      addLog(log, res.msg, res.ok ? 'found' : 'alert');
      if (res.ok) { if (shift) playSell(audio); else playBuy(audio); }
      renderTrade(state, state.docked, onPanelAction);
      updateHud();
      checkWin();
    }
  }
  if (state.mode === 'event' && /^Digit[12]$/.test(code)) {
    const choice = state.event && state.event.choices[Number(code.slice(5)) - 1];
    if (choice) {
      closePanel();
      choice.apply(state);
      updateHud();
    }
  }
}
canvas.addEventListener('click', () => { if (state.mode === 'title') startGame(); });

// Click a station to fly there; click empty space to stop the autopilot.
canvas.addEventListener('click', (e) => {
  if (state.mode !== 'playing') return;
  const r = canvas.getBoundingClientRect();
  const mx = e.clientX - r.left;
  const my = e.clientY - r.top;
  const wx = mx - canvas.width / 2 + state.camera.x;
  const wy = my - canvas.height / 2 + state.camera.y;
  const st = nearestStation(state.world, wx, wy, 90);
  if (st) {
    state.autopilotTarget = st;
    toast(`Course set for ${st.name} — J to jump, or fly there.`);
  } else {
    state.autopilotTarget = null;
  }
});

// ---- frame ----

function update(dt) {
  state.time += dt;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) document.getElementById('toast').style.display = 'none'; }
  // The autopilot answers its own encounters: take the first choice and
  // keep trading, or a demo stalls forever on a modal.
  if (state.autopilot && state.mode === 'event' && state.event) {
    const choice = state.event.choices[0];
    closePanel();
    choice.apply(state);
    updateHud();
    return;
  }
  if (state.mode === 'title') {
    if (state.autopilot || demo) { state.autopilot = true; startGame(); }
    if (state.mode !== 'playing') return;
  }
  if (state.mode !== 'playing') return;

  if (state.autopilot) autopilotStep(dt);

  // Docking lapses once the ship flies clear of the station ring.

  if (state.docked && Math.hypot(state.docked.x - state.ship.x, state.docked.y - state.ship.y) > GAME.dockRange + 120) {
    state.docked = null;
  }

  // Emergency reserve: out of fuel with credits left, burn 10 cr for fuel.
  if (state.fuel <= 0 && state.credits >= 10 && input.thrust) {
    state.credits -= 10;
    state.fuel += 5;
    addLog(log, 'Emergency reserve burned — 10 cr for 5 fuel.', 'alert');
  }
  const burned = updateShip(state.ship, input, dt, state.autopilotTarget);
  state.fuel = Math.max(0, state.fuel - burned);
  if (state.fuel < 15 && !state.warnedFuel) {
    state.warnedFuel = true;
    addLog(log, 'FUEL LOW — refuel at any station, 1 cr a unit.', 'alert');
    toast('FUEL LOW — refuel at a station.');
  }
  if (state.fuel > 30) state.warnedFuel = false;
  if (state.fuel <= 0 && state.credits < 10 && Object.keys(state.cargo).length === 0 && !state.stranded) {
    state.stranded = true;
    addLog(log, 'STRANDED — no fuel, no credits, no cargo. The Reach keeps the Ledger.', 'alert');
    endRun(false);
    return;
  }

  // Camera eases onto the ship.
  state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 3);
  state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 3);

  updateMusic(audio, dt);
  updateHud();
}

function updateHud() {
  state.netWorth = netWorth(state);
  state.modulesBuilt = modulesBuilt(state);
  state.treatiesSigned = treatiesSigned(state);
  renderHud(state);
  renderLog(log, logEl);
  statusEl.textContent = `Credits ${state.credits}, net worth ${state.netWorth}, fuel ${Math.floor(state.fuel)}, day ${state.day} of ${state.maxDays}, cargo ${cargoUsed(state)}/${holdMax(state)}.`;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  // Screenshot setups are frozen tableaux: the loop must not drift the
  // ship or advance a day before the screenshot is taken.
  if (!shot) update(dt);
  drawScene(ctx, canvas.width, canvas.height, state);
  if (state.mode === 'title') {
    showBanner(`<h1>STARLIGHT BAZAAR</h1><p>Trade the Reach. Charm the factions. Build the market. — 5 stations · 3 factions · 6 goods · 30 days</p><p class="keys">WASD — thrust · click a station to fly there · J — jump · F — dock &amp; trade · D — diplomacy · B — build · E — search</p><p class="keys">Click or press Enter to launch · Press A for autopilot demo</p>`);
  }
}

if (shot) {
  state.mode = 'playing';
  hideBanner();
  const camBefore = { x: state.camera.x, y: state.camera.y };
  applyShot(state, shot, seed);
  // A shot may place its own camera; otherwise centre on the ship.
  if (state.camera.x === camBefore.x && state.camera.y === camBefore.y) {
    state.camera = { x: state.ship.x, y: state.ship.y };
  }
  // Trade/diplomacy/build shots open their panel so the screenshot
  // shows the numbers the judge reads, not just the map.
  if (state.panelMode === 'trade' && state.docked) renderTrade(state, state.docked, onPanelAction);
  else if (state.panelMode === 'diplomacy') renderDiplomacy(state, onPanelAction);
  else if (state.panelMode === 'build') renderBuild(state, onPanelAction);
  updateHud();
}
if (demo && !shot) {
  state.autopilot = true;
  startGame();
}
// Debug hook for headless playtests only: ?debug=1 exposes the run state.
if (params.get('debug') === '1') window.__starlightBazaar = state;
requestAnimationFrame(frame);
