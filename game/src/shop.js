// The station shop: upgrades, guns, hulls and hiring. Every price passes
// through the crew discount (quartermasters), and every purchase returns
// a result main.js can log — never a silent failure.
import { CONFIG, SHIPS, UPGRADES, WEAPONS, CREW_ROLES } from './config.js';
import { addCrewMember, crewFull, rebuildStats } from './crew.js';
import { refitShip } from './ship.js';
import { pick } from './random.js';

export function shopPrice(state, base) {
  const discounted = Math.round(base * (1 - Math.min(0.5, state.stats.discount)));
  return Math.max(1, discounted);
}

export function shopCatalogue(state) {
  const items = [];
  const weaponIdx = state.weaponTier;
  if (weaponIdx < WEAPONS.length - 1) {
    const next = WEAPONS[weaponIdx + 1];
    items.push({ key: 'W', kind: 'weapon', id: next.id, name: next.name, price: shopPrice(state, next.price), desc: `${next.damage} dmg · ${next.shots} shot${next.shots > 1 ? 's' : ''} · replaces ${WEAPONS[weaponIdx].name}` });
  }
  for (const up of UPGRADES) {
    if (state.upgrades.includes(up.id)) continue;
    items.push({ key: 'U', kind: 'upgrade', id: up.id, name: up.name, price: shopPrice(state, up.price), desc: up.desc });
  }
  const myHullIdx = SHIPS.findIndex((s) => s.id === state.ship.classId);
  for (const hull of SHIPS) {
    if (hull.id === state.ship.classId) continue;
    if (SHIPS.findIndex((s) => s.id === hull.id) <= myHullIdx) continue;
    items.push({ key: 'H', kind: 'hull', id: hull.id, name: `${hull.name} hull`, price: shopPrice(state, hull.price), desc: `${hull.hull} hull · ${Math.round(hull.speed * 100)}% speed · ${Math.round(hull.fireRate * 100)}% fire rate` });
  }
  if (!crewFull(state.crew)) {
    items.push({ key: 'C', kind: 'hire', id: 'hire', name: 'Hire crew', price: shopPrice(state, CONFIG.hirePrice), desc: `A random hand joins (${state.crew.members.length}/${state.crew.slots} berths)` });
  }
  const fuelNeed = state.ship.fuelMax - Math.floor(state.ship.fuel);
  if (fuelNeed > 0) {
    items.push({ key: 'F', kind: 'fuel', id: 'fuel', name: 'Refuel', price: shopPrice(state, fuelNeed * CONFIG.refuelPrice), desc: `Top up ${fuelNeed} fuel (1 cr/unit)` });
  }
  return items;
}

export function buyItem(state, item) {
  if (state.credits < item.price) return { ok: false, reason: `Need ${item.price} cr — you hold ${state.credits}.` };
  if (item.kind === 'weapon') {
    const idx = WEAPONS.findIndex((w) => w.id === item.id);
    if (idx <= state.weaponTier) return { ok: false, reason: 'Already fitted.' };
    state.credits -= item.price;
    state.weaponTier = idx;
    return { ok: true, text: `Fitted ${item.name}.` };
  }
  if (item.kind === 'upgrade') {
    if (state.upgrades.includes(item.id)) return { ok: false, reason: 'Already bought.' };
    state.credits -= item.price;
    state.upgrades.push(item.id);
    const up = UPGRADES.find((u) => u.id === item.id);
    state.stats = rebuildStats(state.crew, state.upgrades, UPGRADES);
    if (up.stat === 'hull') { state.ship.hullMax += up.value; state.ship.hull += up.value; }
    if (up.stat === 'shield') { state.ship.shieldMax += up.value; state.ship.shield += up.value; }
    if (up.stat === 'fuel') { state.ship.fuelMax += up.value; state.ship.fuel += up.value; }
    return { ok: true, text: `Bought ${item.name} — ${item.desc}.` };
  }
  if (item.kind === 'hull') {
    const hull = SHIPS.find((s) => s.id === item.id);
    state.credits -= item.price;
    refitShip(state.ship, hull);
    return { ok: true, text: `Shipyard refit: now flying the ${hull.name}.` };
  }
  if (item.kind === 'hire') {
    if (crewFull(state.crew)) return { ok: false, reason: 'No free berths — buy Crew Quarters first.' };
    state.credits -= item.price;
    const role = pick(state.rng, CREW_ROLES).role;
    const member = addCrewMember(state.crew, role);
    state.stats = rebuildStats(state.crew, state.upgrades, UPGRADES);
    return { ok: true, text: `Hired ${member.name} — ${role}.` };
  }
  if (item.kind === 'fuel') {
    const need = state.ship.fuelMax - Math.floor(state.ship.fuel);
    const cost = Math.min(item.price, shopPrice(state, need * CONFIG.refuelPrice));
    state.credits -= cost;
    state.ship.fuel = state.ship.fuelMax;
    return { ok: true, text: `Refuelled ${need} units. Tanks full.` };
  }
  return { ok: false, reason: 'Unknown item.' };
}
