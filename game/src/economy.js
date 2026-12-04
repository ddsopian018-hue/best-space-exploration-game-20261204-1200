// Credits, fuel and the discoveries that change the next move.
import { CONFIG, DISCOVERY_BONUSES, FUEL_PRICE } from './config.js';

export function createEconomy() {
  return {
    fuel: CONFIG.startFuel,
    credits: CONFIG.startCredits,
    fuelBurnFactor: 1,
    refuelDiscount: 1,
    salvageFactor: 1,
    warpUnlocked: false,
    bonuses: [],
  };
}

export function applyDiscoveryBonus(economy, site) {
  const bonus = DISCOVERY_BONUSES[site.kind];
  if (bonus && !economy.bonuses.includes(bonus.label)) {
    economy.bonuses.push(bonus.label);
    if (site.kind === 'reef') economy.fuelBurnFactor = 0.75;
    if (site.kind === 'station') economy.refuelDiscount = 0.5;
    if (site.kind === 'wreck') economy.salvageFactor = 2;
    if (site.kind === 'ruin') economy.warpUnlocked = true;
    return bonus;
  }
  return null;
}

// Charting a site pays its reward (doubled by the Halcyon manifest).
export function payChartReward(economy, site) {
  const amount = Math.round(site.reward * economy.salvageFactor);
  economy.credits += amount;
  return amount;
}

export function refuelCost(economy, missing) {
  return Math.ceil(missing * FUEL_PRICE * economy.refuelDiscount);
}

// Buy as much fuel as credits allow. Returns units bought.
export function buyFuel(economy, want) {
  const affordable = Math.min(want, Math.floor(economy.credits / (FUEL_PRICE * economy.refuelDiscount)));
  const room = CONFIG.maxFuel - economy.fuel;
  const bought = Math.max(0, Math.min(affordable, room));
  economy.fuel += bought;
  economy.credits -= Math.ceil(bought * FUEL_PRICE * economy.refuelDiscount);
  return bought;
}

export function canAffordFuel(economy) {
  return economy.credits >= FUEL_PRICE * economy.refuelDiscount && economy.fuel < CONFIG.maxFuel;
}
