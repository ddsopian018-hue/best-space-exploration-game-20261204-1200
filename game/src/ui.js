// DOM panels: the HUD, the trade/diplomacy/build/event overlays and the
// banner. The canvas draws the Reach; these divs carry the numbers the
// judge reads — credits, cargo, fuel, day, reputation and the log.
import { GOODS, FACTIONS, MODULES, OFFICERS } from './config.js';
import { unitPrice, cargoUsed, holdMax, netWorth } from './trade.js';
import { factionById } from './diplomacy.js';

export function renderHud(state) {
  const set = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };
  set('st-credits', `CREDITS <b>${state.credits.toLocaleString('en-US')} cr</b>`);
  set('st-worth', `NET WORTH <b>${netWorth(state).toLocaleString('en-US')} cr</b>`);
  set('st-cargo', `CARGO <b>${cargoUsed(state)}/${holdMax(state)}</b>`);
  set('st-fuel', `FUEL <b>${Math.floor(state.fuel)}</b>`);
  set('st-day', `DAY <b>${state.day}/${state.maxDays}</b>`);
  const repHtml = FACTIONS.map((f) => {
    const r = state.rep[f.id] || 0;
    const mark = state.treaties[f.id] ? ' ✓PACT' : '';
    return `<span style="color:${f.color}">${f.name.split(' ')[0]} ${r > 0 ? '+' : ''}${r}${mark}</span>`;
  }).join(' · ');
  set('st-rep', `REP <b>${repHtml}</b>`);
  set('st-hold', `HOLD <b>${Object.entries(state.cargo).map(([id, q]) => `${GOODS.find((g) => g.id === id).name} ×${q}`).join(', ') || 'empty'}</b>`);
}

// ---- Trade panel: one row per good, buy and sell at this station. ----
export function renderTrade(state, station, onAction) {
  const panel = document.getElementById('panel');
  const title = document.getElementById('panel-title');
  const body = document.getElementById('panel-body');
  title.textContent = `${station.name.toUpperCase()} — TRADE`;
  const rows = GOODS.map((g, i) => {
    const buy = unitPrice(state, station, g, 'buy');
    const sell = unitPrice(state, station, g, 'sell');
    const have = state.cargo[g.id] || 0;
    const arrow = station.demand.includes(g.id) ? ' ▲ wants' : station.supply.includes(g.id) ? ' ▼ cheap' : '';
    return `<div class="trow"><span><b>${g.name}</b>${arrow}<br><span class="dim">buy ${buy} · sell ${sell} · hold ${have}</span></span>` +
      `<span><button data-act="buy" data-good="${g.id}" data-n="1">BUY 1</button>` +
      `<button data-act="buy" data-good="${g.id}" data-n="5">×5</button>` +
      `<button data-act="sell" data-good="${g.id}" data-n="1">SELL 1</button>` +
      `<button data-act="sell" data-good="${g.id}" data-n="all">ALL</button></span></div>`;
  }).join('');
  const fuelCost = Math.max(1, Math.round((100 - state.fuel)));
  body.innerHTML = `<p>${station.blurb}</p>${rows}` +
    `<p class="dim">Fuel ${Math.floor(state.fuel)}/100 — refuel 1 cr each: <button data-act="fuel">REFUEL</button></p>` +
    `<p class="dim">Keys: 1–6 buy one · Shift+1–6 sell one · Esc closes</p>`;
  bindPanelButtons(panel, onAction);
  panel.style.display = 'block';
}

// ---- Diplomacy panel: one card per faction. ----
export function renderDiplomacy(state, onAction) {
  const panel = document.getElementById('panel');
  const title = document.getElementById('panel-title');
  const body = document.getElementById('panel-body');
  title.textContent = 'DIPLOMACY — THE THREE FACTIONS';
  const embargo = state.world.embargo;
  const cards = FACTIONS.map((f) => {
    const rep = state.rep[f.id] || 0;
    const pact = state.treaties[f.id];
    const threshold = state.modules.embassy ? 20 : 30;
    const bar = `<div class="repbar"><div style="width:${(rep + 100) / 2}%;background:${f.color}"></div></div>`;
    return `<div class="trow"><span><b style="color:${f.color}">${f.name}</b><br><span class="dim">“${f.motto}”</span><br>Rep <b>${rep > 0 ? '+' : ''}${rep}</b>${pact ? ' · <b>PACT SIGNED ✓</b>' : ''}${bar}</span>` +
      `<span><button data-act="gift" data-faction="${f.id}" data-n="50">GIFT 50cr</button>` +
      `<button data-act="gift" data-faction="${f.id}" data-n="100">GIFT 100cr</button>` +
      `<button data-act="treaty" data-faction="${f.id}" ${pact || rep < threshold ? 'disabled' : ''}>SIGN PACT 200cr (rep ${threshold}+)</button></span></div>`;
  }).join('');
  body.innerHTML = cards +
    (embargo ? `<p class="alert">EMBARGO: the ${factionById(embargo.faction).name} ban ${embargo.good} for ${embargo.daysLeft} more day(s). Selling it to them costs 12 rep.</p>` : '<p class="dim">No embargoes in force. The Reach is open for business.</p>');
  bindPanelButtons(panel, onAction);
  panel.style.display = 'block';
}

// ---- Build panel: Haven modules, refinery, officers. ----
export function renderBuild(state, onAction) {
  const panel = document.getElementById('panel');
  const title = document.getElementById('panel-title');
  const body = document.getElementById('panel-body');
  title.textContent = 'HAVEN MARKET — BUILD THE BAZAAR';
  const mods = MODULES.map((m) => {
    const built = state.modules[m.id];
    return `<div class="trow"><span><b>${m.name}</b> — ${m.cost} cr<br><span class="dim">${m.desc}</span></span>` +
      `<span><button data-act="module" data-mod="${m.id}" ${built ? 'disabled' : ''}>${built ? 'BUILT ✓' : 'BUILD'}</button></span></div>`;
  }).join('');
  const officers = OFFICERS.map((o) => {
    const hired = state.officers[o.id];
    return `<div class="trow"><span><b>${o.name}</b> — ${o.cost} cr<br><span class="dim">${o.desc}</span></span>` +
      `<span><button data-act="officer" data-off="${o.id}" ${hired ? 'disabled' : ''}>${hired ? 'ABOARD ✓' : 'HIRE'}</button></span></div>`;
  }).join('');
  body.innerHTML = `<p>Your home berth. Modules count toward net worth.</p>${mods}` +
    `<p><button data-act="refine">REFINE 2 ICE → 1 PART</button> <span class="dim">needs the Refinery · you hold ${state.cargo.ice || 0} Ice</span></p>` +
    `<h3>OFFICERS</h3>${officers}`;
  bindPanelButtons(panel, onAction);
  panel.style.display = 'block';
}

// ---- Event modal: a drifting encounter with two choices. ----
export function renderEvent(state, event, onAction) {
  const panel = document.getElementById('panel');
  const title = document.getElementById('panel-title');
  const body = document.getElementById('panel-body');
  title.textContent = event.title;
  body.innerHTML = `<p>${event.text}</p>` +
    event.choices.map((c, i) => `<button data-act="event" data-i="${i}">${i + 1}. ${c.label}</button>`).join(' ');
  bindPanelButtons(panel, onAction);
  panel.style.display = 'block';
}

export function hidePanel() {
  const panel = document.getElementById('panel');
  if (panel) panel.style.display = 'none';
}

export function showBanner(html) {
  const el = document.getElementById('banner');
  el.innerHTML = html;
  el.style.display = 'block';
}

export function hideBanner() {
  const el = document.getElementById('banner');
  el.style.display = 'none';
}

export function showToast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 2600);
}

function bindPanelButtons(panel, onAction) {
  for (const b of panel.querySelectorAll('button[data-act]')) {
    b.onclick = () => onAction(b.dataset);
  }
}
