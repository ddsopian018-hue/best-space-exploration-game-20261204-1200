// Diplomacy: reputation, gifts, trade pacts and embargoes. A faction
// that likes you pays better and opens its treaties; one you cross
// shuts its docks and fines your smuggling.
import { FACTIONS } from './config.js';

export function factionById(id) {
  return FACTIONS.find((f) => f.id === id);
}

// Reputation moves through one gate so gifts, embargoes and the embassy
// can never push it out of -100..100, and the diplomat doubles gains.
export function changeRep(state, factionId, delta) {
  if (delta > 0 && state.officers.diplomat) delta *= 2;
  state.rep[factionId] = Math.max(-100, Math.min(100, (state.rep[factionId] || 0) + delta));
  return state.rep[factionId];
}

// A gift of credits buys goodwill. Returns the log line.
export function giveGift(state, factionId, amount) {
  if (state.credits < amount) return { ok: false, msg: `A gift needs ${amount} cr — you hold ${state.credits}.` };
  state.credits -= amount;
  const gain = amount >= 100 ? 10 : 5;
  const rep = changeRep(state, factionId, gain);
  state.stats.gifts += 1;
  return { ok: true, msg: `Gifted ${amount} cr to the ${factionById(factionId).name} — rep now ${rep}.` };
}

// A trade pact needs standing (20 with an embassy, 30 without) and a
// signing fee. It pays +12% on sales at that faction's stations.
export function signTreaty(state, factionId) {
  const threshold = state.modules.embassy ? 20 : 30;
  const rep = state.rep[factionId] || 0;
  if (state.treaties[factionId]) return { ok: false, msg: `A pact with the ${factionById(factionId).name} is already signed.` };
  if (rep < threshold) return { ok: false, msg: `The ${factionById(factionId).name} want rep ${threshold} before a pact — you stand at ${rep}.` };
  if (state.credits < 200) return { ok: false, msg: `A pact costs 200 cr to sign — you hold ${state.credits}.` };
  state.credits -= 200;
  state.treaties[factionId] = true;
  state.stats.treaties += 1;
  changeRep(state, factionId, 5);
  return { ok: true, msg: `Trade pact signed with the ${factionById(factionId).name}! +12% on sales at their stations.` };
}

// A faction's sale bonus at its stations when a pact holds.
export function treatyBonus(state, factionId) {
  return state.treaties[factionId] ? 1.12 : 1;
}

// Docking rights: a faction at -60 or worse bars you from its stations
// until you make amends with a gift.
export function canDock(state, station) {
  return (state.rep[station.faction] || 0) > -60;
}

// An embargo: one faction bans one good for three days. Selling it
// there costs 12 rep (see trade.js); buying it there is refused.
export function declareEmbargo(world, rng, factions, goods) {
  const faction = factions[Math.floor(rng() * factions.length)];
  const good = goods[Math.floor(rng() * goods.length)];
  world.embargo = { faction: faction.id, good: good.id, daysLeft: 3 };
  return `The ${faction.name} embargo ${good.name} for 3 days — sell it to them and pay in reputation.`;
}
