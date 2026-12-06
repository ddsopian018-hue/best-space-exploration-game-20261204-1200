// Trade: prices, buying, selling, cargo and net worth. Every price the
// player sees comes through here, so the HUD, the panels and the log
// can never disagree about a number.
import { GOODS } from './config.js';
import { treatyBonus } from './diplomacy.js';

export function goodById(id) {
  return GOODS.find((g) => g.id === id);
}

// A station's price for one unit of a good. Demand pays over the odds,
// supply sells cheap, rumours bend one market, reputation sweetens
// everything a little, and selling always pays less than buying.
export function unitPrice(state, station, good, side) {
  const base = good.base * station.priceMult[good.id];
  let mult = 1;
  if (station.demand.includes(good.id)) mult *= 1.35;
  if (station.supply.includes(good.id)) mult *= 0.75;
  const rumour = state.world.rumour;
  if (rumour && rumour.station === station.id && rumour.good === good.id) mult *= rumour.mult;
  if (rumour && rumour.station === null && rumour.good === good.id) mult *= rumour.mult;
  const rep = state.rep[station.faction] || 0;
  if (side === 'buy') mult *= 1 - Math.max(0, rep) * 0.0012;
  if (side === 'sell') mult *= 1 + Math.max(0, rep) * 0.0012;
  let price = Math.max(1, Math.round(base * mult));
  if (side === 'sell') price = Math.max(1, Math.round(price * 0.92));
  if (side === 'sell') price = Math.round(price * treatyBonus(state, station.faction));
  if (side === 'sell' && station.home && state.modules.market) price = Math.round(price * 1.15);
  if (side === 'sell' && state.officers.broker) price = Math.round(price * 1.08);
  return price;
}

export function cargoUsed(state) {
  let used = 0;
  for (const [id, qty] of Object.entries(state.cargo)) {
    used += goodById(id).hold * qty;
  }
  return used;
}

export function holdMax(state) {
  return state.modules.shipyard ? 80 : 40;
}

export function cargoValue(state, station) {
  let value = 0;
  for (const [id, qty] of Object.entries(state.cargo)) {
    value += unitPrice(state, station, goodById(id), 'sell') * qty;
  }
  return value;
}

export function stationValue(state) {
  // Built modules count toward net worth at their build cost.
  const costs = { market: 300, refinery: 500, shipyard: 700, embassy: 600 };
  let value = 0;
  for (const [id, built] of Object.entries(state.modules)) {
    if (built) value += costs[id] || 0;
  }
  return value;
}

export function netWorth(state) {
  const home = state.world.stations.find((s) => s.home);
  return state.credits + cargoValue(state, home) + stationValue(state);
}

// Buy `qty` units. Returns a message for the log, or null when refused.
export function buyGood(state, station, goodId, qty) {
  const good = goodById(goodId);
  const price = unitPrice(state, station, good, 'buy');
  const cost = price * qty;
  if (state.credits < cost) return { ok: false, msg: `Need ${cost} cr for ${qty} ${good.name} — you hold ${state.credits}.` };
  if (cargoUsed(state) + good.hold * qty > holdMax(state)) {
    return { ok: false, msg: `Hold is full — ${good.name} needs ${good.hold * qty} space, ${holdMax(state) - cargoUsed(state)} free.` };
  }
  state.credits -= cost;
  state.cargo[goodId] = (state.cargo[goodId] || 0) + qty;
  state.stats.trades += 1;
  state.stats.spent += cost;
  return { ok: true, msg: `Bought ${qty} ${good.name} at ${station.name} for ${cost} cr (${price} each).` };
}

// Sell `qty` units. An embargoed good sold to its faction costs rep.
export function sellGood(state, station, goodId, qty) {
  const good = goodById(goodId);
  const have = state.cargo[goodId] || 0;
  if (have < qty) return { ok: false, msg: `You hold ${have} ${good.name}, not ${qty}.` };
  const price = unitPrice(state, station, good, 'sell');
  const gain = price * qty;
  state.cargo[goodId] = have - qty;
  if (state.cargo[goodId] === 0) delete state.cargo[goodId];
  state.credits += gain;
  state.stats.trades += 1;
  state.stats.earned += gain;
  let msg = `Sold ${qty} ${good.name} at ${station.name} for ${gain} cr (${price} each).`;
  const embargo = state.world.embargo;
  if (embargo && embargo.faction === station.faction && embargo.good === goodId) {
    state.rep[station.faction] = Math.max(-100, state.rep[station.faction] - 12);
    msg += ` EMBARGO BROKEN — ${station.faction} rep -12.`;
  }
  return { ok: true, msg };
}

// The best single-hop margin on the board, for the autopilot and the
// "where's the money" hint: { good, from, to, margin } or null.
export function bestMargin(state) {
  let best = null;
  for (const good of GOODS) {
    for (const from of state.world.stations) {
      const buy = unitPrice(state, from, good, 'buy');
      for (const to of state.world.stations) {
        if (to === from) continue;
        const sell = unitPrice(state, to, good, 'sell');
        const margin = sell - buy;
        if (!best || margin > best.margin) best = { good, from, to, margin, buy, sell };
      }
    }
  }
  return best && best.margin > 0 ? best : null;
}
