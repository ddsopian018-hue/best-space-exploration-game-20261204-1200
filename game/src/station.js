// Station building: Haven Market grows from a berth into a bazaar.
// Modules are bought once, at home, and count toward net worth.
import { MODULES } from './config.js';

export function moduleById(id) {
  return MODULES.find((m) => m.id === id);
}

export function buildModule(state, moduleId) {
  const mod = moduleById(moduleId);
  if (!mod) return { ok: false, msg: 'No such module.' };
  if (state.modules[moduleId]) return { ok: false, msg: `${mod.name} is already built.` };
  if (state.credits < mod.cost) return { ok: false, msg: `${mod.name} costs ${mod.cost} cr — you hold ${state.credits}.` };
  state.credits -= mod.cost;
  state.modules[moduleId] = true;
  state.stats.modules += 1;
  return { ok: true, msg: `Built the ${mod.name} at Haven Market! ${mod.desc}` };
}

// The refinery turns 2 Water Ice into 1 Machine Part, free, at home.
export function refineIce(state) {
  if (!state.modules.refinery) return { ok: false, msg: 'Build the Refinery at Haven first.' };
  const ice = state.cargo.ice || 0;
  if (ice < 2) return { ok: false, msg: `The refinery needs 2 Water Ice — you hold ${ice}.` };
  state.cargo.ice = ice - 2;
  if (state.cargo.ice === 0) delete state.cargo.ice;
  state.cargo.parts = (state.cargo.parts || 0) + 1;
  return { ok: true, msg: 'Refined 2 Water Ice into 1 Machine Part.' };
}

// Officers are hired once, in the Build panel, and ride along forever.
export function hireOfficer(state, officer) {
  if (state.officers[officer.id]) return { ok: false, msg: `${officer.name} already serves aboard.` };
  if (state.credits < officer.cost) return { ok: false, msg: `${officer.name} asks ${officer.cost} cr — you hold ${state.credits}.` };
  state.credits -= officer.cost;
  state.officers[officer.id] = true;
  return { ok: true, msg: `${officer.name} joins the crew! ${officer.desc}` };
}

export function modulesBuilt(state) {
  return MODULES.filter((m) => state.modules[m.id]).length;
}

export function treatiesSigned(state) {
  return Object.keys(state.treaties).length;
}
