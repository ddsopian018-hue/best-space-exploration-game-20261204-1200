// The crew: rescued from pods or hired at stations. Each role stacks its
// bonus; the roster caps at the berth count (8 + quarters upgrades).
// `crewBonuses` folds the roster and the bought upgrades into one stats
// object the rest of the game reads.
import { BASE_CREW_SLOTS, CREW_ROLES } from './config.js';
import { pick } from './random.js';

export function createCrew() {
  return { members: [], slots: BASE_CREW_SLOTS };
}

export function crewCount(crew) {
  return crew.members.length;
}

export function crewFull(crew) {
  return crew.members.length >= crew.slots;
}

export function addCrewMember(crew, role, name) {
  if (crewFull(crew)) return null;
  const member = { role, name: name || randomCrewName(), id: crew.members.length + 1 };
  crew.members.push(member);
  return member;
}

const FIRST = ['Ilya', 'Mara', 'Kess', 'Dario', 'Yuna', 'Bram', 'Sef', 'Nia', 'Odo', 'Vera', 'Juno', 'Pike'];
const LAST = ['Voss', 'Kade', 'Irons', 'Marlowe', 'Quill', 'Sable', 'Rook', 'Fenn', 'Hale', 'Drake'];

function randomCrewName() {
  const f = FIRST[Math.floor(Math.random() * FIRST.length)];
  const l = LAST[Math.floor(Math.random() * LAST.length)];
  return `${f} ${l}`;
}

export function randomRole(rng) {
  return pick(rng, CREW_ROLES).role;
}

// Fold roster + upgrades into the multipliers the game uses.
// Idempotent: rebuilds from the base values every call, so buying one
// more upgrade never double-counts an earlier one.
export function crewBonuses(crew) {
  const stats = {
    fireRate: 1, damage: 1, speed: 1, salvage: 1,
    hullRegen: 0, shieldRegen: 0, discount: 0,
    hullBonus: 0, shieldBonus: 0, fuelBonus: 0, magnet: 0,
  };
  for (const m of crew.members) {
    const role = CREW_ROLES.find((r) => r.role === m.role);
    if (!role) continue;
    if (role.stat === 'fireRate') stats.fireRate += role.value;
    else if (role.stat === 'speed') stats.speed += role.value;
    else if (role.stat === 'salvage') stats.salvage += role.value;
    else if (role.stat === 'hullRegen') stats.hullRegen += role.value;
    else if (role.stat === 'shieldRegen') stats.shieldRegen += role.value;
    else if (role.stat === 'discount') stats.discount += role.value;
  }
  return stats;
}

// Apply one upgrade line's stat step onto the stats object. The shop owns
// prices; this owns what the money buys.
export function applyUpgradeStat(stats, up) {
  if (up.stat === 'hull') stats.hullBonus += up.value;
  else if (up.stat === 'shield') stats.shieldBonus += up.value;
  else if (up.stat === 'speed') stats.speed += up.value;
  else if (up.stat === 'fireRate') stats.fireRate += up.value;
  else if (up.stat === 'damage') stats.damage += up.value;
  else if (up.stat === 'salvage') stats.salvage += up.value;
  else if (up.stat === 'fuel') stats.fuelBonus += up.value;
  else if (up.stat === 'magnet') stats.magnet += up.value;
}

export function rebuildStats(crew, upgrades, upgradeDefs) {
  const stats = crewBonuses(crew);
  crew.slots = BASE_CREW_SLOTS;
  for (const id of upgrades) {
    const up = upgradeDefs.find((u) => u.id === id);
    if (!up) continue;
    if (up.stat === 'crewSlots') crew.slots += up.value;
    else applyUpgradeStat(stats, up);
  }
  return stats;
}
