// VOID REAPERS — tuning and content tables.
// Combat + salvage + crew across five sectors. Every number the game
// balances on lives here, so a balance pass touches one file.
export const CONFIG = {
  worldW: 3400,
  worldH: 2600,
  thrust: 260,
  drag: 0.985,
  maxSpeed: 420,
  bulletSpeed: 640,
  fireCooldownBase: 0.34,
  fuelBurn: 2.2,
  fuelTrickle: 2.0,
  fuelMax: 100,
  shieldMax: 50,
  shieldRegenDelay: 4,
  shieldRegenRate: 9,
  salvageTime: 2.4,
  salvageRange: 150,
  dockRange: 210,
  gateRange: 190,
  podRange: 130,
  spawnInterval: 3.2,
  maxAlivePirates: 6,
  refuelPrice: 1,
  hirePrice: 30,
  magnetRange: 120,
};

// Six hulls for the shipyard. Price is credits; every later hull is
// strictly better in at least two stats, so the upgrade path is a ladder.
export const SHIPS = [
  { id: 'skiff', name: 'SKIFF', hull: 100, speed: 1.0, fireRate: 1.0, damage: 1.0, cargo: 0, price: 0, color: '#7ee0ff', shape: [[16, 0], [-10, 9], [-5, 0], [-10, -9]] },
  { id: 'dart', name: 'DART', hull: 120, speed: 1.18, fireRate: 1.1, damage: 1.0, cargo: 1, price: 220, color: '#8dff9e', shape: [[20, 0], [-12, 7], [-6, 0], [-12, -7]] },
  { id: 'corvette', name: 'CORVETTE', hull: 160, speed: 1.05, fireRate: 1.25, damage: 1.15, cargo: 2, price: 480, color: '#ffd166', shape: [[18, 0], [-14, 11], [-8, 4], [-8, -4], [-14, -11]] },
  { id: 'frigate', name: 'FRIGATE', hull: 220, speed: 0.95, fireRate: 1.3, damage: 1.3, cargo: 3, price: 900, color: '#ff9d5c', shape: [[20, 0], [-16, 13], [-10, 5], [-10, -5], [-16, -13]] },
  { id: 'hauler', name: 'HAULER', hull: 280, speed: 0.88, fireRate: 1.0, damage: 1.1, cargo: 5, price: 1400, color: '#c9a7ff', shape: [[16, 0], [-18, 14], [-12, 6], [-12, -6], [-18, -14]] },
  { id: 'reaper', name: 'REAPER', hull: 340, speed: 1.12, fireRate: 1.55, damage: 1.5, cargo: 4, price: 2400, color: '#ff5c7a', shape: [[22, 0], [-14, 8], [-20, 14], [-10, 0], [-20, -14], [-14, -8]] },
];

// Four gun tiers. A tier is bought once; each tier replaces the last.
export const WEAPONS = [
  { id: 'blaster', name: 'Pulse Blaster', damage: 12, rate: 1.0, shots: 1, spread: 0, price: 0 },
  { id: 'twin', name: 'Twin Repeater', damage: 10, rate: 1.35, shots: 2, spread: 0.09, price: 260 },
  { id: 'spread', name: 'Shredder Spread', damage: 9, rate: 1.2, shots: 3, spread: 0.22, price: 620 },
  { id: 'railgun', name: 'Railgun Lance', damage: 46, rate: 0.55, shots: 1, spread: 0, price: 1150 },
];

// Twenty-four upgrades. `stat` is applied by the shop; `value` is the size
// of the step. Buying the same line twice is refused — each line is one step.
export const UPGRADES = [
  { id: 'plating-1', name: 'Ablative Plating I', stat: 'hull', value: 40, price: 140, desc: '+40 max hull' },
  { id: 'plating-2', name: 'Ablative Plating II', stat: 'hull', value: 60, price: 320, desc: '+60 max hull' },
  { id: 'plating-3', name: 'Ablative Plating III', stat: 'hull', value: 90, price: 640, desc: '+90 max hull' },
  { id: 'shield-1', name: 'Shield Coil I', stat: 'shield', value: 25, price: 160, desc: '+25 max shield' },
  { id: 'shield-2', name: 'Shield Coil II', stat: 'shield', value: 35, price: 380, desc: '+35 max shield' },
  { id: 'shield-3', name: 'Shield Coil III', stat: 'shield', value: 50, price: 720, desc: '+50 max shield' },
  { id: 'engine-1', name: 'Ion Thrusters I', stat: 'speed', value: 0.12, price: 180, desc: '+12% thrust and top speed' },
  { id: 'engine-2', name: 'Ion Thrusters II', stat: 'speed', value: 0.15, price: 420, desc: '+15% thrust and top speed' },
  { id: 'engine-3', name: 'Ion Thrusters III', stat: 'speed', value: 0.18, price: 780, desc: '+18% thrust and top speed' },
  { id: 'trigger-1', name: 'Rapid Trigger I', stat: 'fireRate', value: 0.15, price: 200, desc: '+15% fire rate' },
  { id: 'trigger-2', name: 'Rapid Trigger II', stat: 'fireRate', value: 0.2, price: 460, desc: '+20% fire rate' },
  { id: 'trigger-3', name: 'Rapid Trigger III', stat: 'fireRate', value: 0.25, price: 820, desc: '+25% fire rate' },
  { id: 'rounds-1', name: 'Hot Rounds I', stat: 'damage', value: 0.2, price: 220, desc: '+20% gun damage' },
  { id: 'rounds-2', name: 'Hot Rounds II', stat: 'damage', value: 0.25, price: 500, desc: '+25% gun damage' },
  { id: 'rounds-3', name: 'Hot Rounds III', stat: 'damage', value: 0.3, price: 900, desc: '+30% gun damage' },
  { id: 'rig-1', name: 'Salvage Rig I', stat: 'salvage', value: 0.25, price: 150, desc: '+25% salvage yield' },
  { id: 'rig-2', name: 'Salvage Rig II', stat: 'salvage', value: 0.35, price: 360, desc: '+35% salvage yield' },
  { id: 'rig-3', name: 'Salvage Rig III', stat: 'salvage', value: 0.5, price: 700, desc: '+50% salvage yield' },
  { id: 'tank-1', name: 'Fuel Tank I', stat: 'fuel', value: 30, price: 120, desc: '+30 max fuel' },
  { id: 'tank-2', name: 'Fuel Tank II', stat: 'fuel', value: 40, price: 300, desc: '+40 max fuel' },
  { id: 'quarters-1', name: 'Crew Quarters I', stat: 'crewSlots', value: 4, price: 260, desc: '+4 crew berths' },
  { id: 'quarters-2', name: 'Crew Quarters II', stat: 'crewSlots', value: 4, price: 560, desc: '+4 crew berths' },
  { id: 'magnet-1', name: 'Tractor Magnet I', stat: 'magnet', value: 90, price: 180, desc: 'Salvage drifts to you from +90m' },
  { id: 'magnet-2', name: 'Tractor Magnet II', stat: 'magnet', value: 140, price: 420, desc: 'Salvage drifts to you from +140m' },
];

// Pirate kinds. `reward` is credits on kill; `parts` is salvage dropped.
export const ENEMIES = {
  drone: { name: 'Rust Drone', hp: 26, speed: 120, damage: 6, reward: 14, parts: 1, radius: 13, color: '#ff8a5c', behavior: 'chase' },
  marauder: { name: 'Marauder', hp: 48, speed: 95, damage: 9, reward: 26, parts: 2, radius: 16, color: '#ffb84d', behavior: 'strafe' },
  reaver: { name: 'Reaver', hp: 34, speed: 210, damage: 12, reward: 30, parts: 2, radius: 12, color: '#ff5c7a', behavior: 'ram' },
  gunboat: { name: 'Gunboat', hp: 110, speed: 60, damage: 11, reward: 55, parts: 4, radius: 22, color: '#c9a7ff', behavior: 'siege' },
};

// Three bosses, one per gated sector. `phase` hp fractions change the attack.
export const BOSSES = {
  rustmaw: { name: 'RUSTMAW', hp: 900, speed: 55, damage: 14, reward: 400, parts: 24, radius: 46, color: '#ff8a5c', behavior: 'radial' },
  choir: { name: 'THE HOLLOW CHOIR', hp: 1400, speed: 45, damage: 12, reward: 700, parts: 36, radius: 52, color: '#c9a7ff', behavior: 'spawn' },
  karghul: { name: 'DREADNOUGHT KARGHUL', hp: 2200, speed: 40, damage: 18, reward: 1200, parts: 60, radius: 64, color: '#ff5c7a', behavior: 'barrage' },
};

// Five sectors. `pirates` is the kill quota that unlocks the boss or gate.
export const SECTORS = [
  { name: 'THE SHATTERED BELT', hue: '#2a4a6b', pirates: 8, wrecks: 7, asteroids: 14, pods: 2, boss: null, flavor: 'Pirate drones pick the belt clean. Clear 8, then take the gate.' },
  { name: 'EMBER REACHES', hue: '#6b3a2a', pirates: 10, wrecks: 8, asteroids: 16, pods: 2, boss: 'rustmaw', flavor: 'RUSTMAW nests in the ember field. Clear 10 pirates and he comes for you.' },
  { name: 'THE HOLLOW CHOIR', hue: '#4a2a6b', pirates: 12, wrecks: 9, asteroids: 12, pods: 3, boss: 'choir', flavor: 'The Choir sings drones into being. Silence it to open the gate.' },
  { name: 'GHOST FLATS', hue: '#2a6b5c', pirates: 14, wrecks: 10, asteroids: 18, pods: 3, boss: null, flavor: 'The Flats are thick with gunboats. Clear 14 and the Maw opens.' },
  { name: "KARGHUL'S MAW", hue: '#6b2a3a', pirates: 10, wrecks: 8, asteroids: 10, pods: 2, boss: 'karghul', flavor: 'DREADNOUGHT KARGHUL holds the Maw. Kill him and the Rim is yours.' },
];

// Six crew roles. Each body on board pays its bonus; the roster caps at
// 8 berths plus quarters upgrades.
export const CREW_ROLES = [
  { role: 'Gunner', bonus: '+15% fire rate', stat: 'fireRate', value: 0.15 },
  { role: 'Engineer', bonus: '+1.2 hull/s regen', stat: 'hullRegen', value: 1.2 },
  { role: 'Navigator', bonus: '+10% speed', stat: 'speed', value: 0.10 },
  { role: 'Scavenger', bonus: '+20% salvage', stat: 'salvage', value: 0.20 },
  { role: 'Medic', bonus: '+2 shield/s regen', stat: 'shieldRegen', value: 2 },
  { role: 'Quartermaster', bonus: '-8% shop prices', stat: 'discount', value: 0.08 },
];

export const BASE_CREW_SLOTS = 8;

export const STATIONS = [
  { name: 'Haven Ring', blurb: 'Shipyard, shop and hiring hall. Dock to spend.' },
  { name: 'Tollgate Rest', blurb: 'A fuel stop with a hiring board and a gun rack.' },
];

export const WRECK_NAMES = [
  'Wreck of the Halcyon', 'Wreck of the Meridian', 'Wreck of the Pale Gull',
  'Wreck of the Iron Saint', 'Wreck of the Long Night', 'Wreck of the Cartographer',
  'Wreck of the Brass Whale', 'Wreck of the Second Dawn', 'Wreck of the Hollow King',
  'Wreck of the Star Moth',
];

export const SALVAGE_FINDS = [
  'a sealed vault of ration bars', 'a crate of gyro-stabilisers', 'a dead captain’s log',
  'a coil of military-grade cable', 'a hold of frozen gene-stock', 'a black-box recorder',
  'a cache of plasma cells', 'a bolt of hull-weave fabric', 'a nav-computer core',
  'a case of unopened synth-coffee',
];
