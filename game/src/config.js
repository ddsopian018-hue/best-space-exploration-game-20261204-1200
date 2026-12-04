// Lumen Drift — tuning constants and the sector's named places.
// Every number here is a design decision: fuel must hurt, the outer ring
// must pay, and a full chart must be reachable in one careful run.
export const CONFIG = {
  worldRadius: 2400,
  shipThrust: 260,
  shipDrag: 0.35,
  shipMaxSpeed: 340,
  fuelPerSecondThrust: 1.6,
  fuelPerScan: 4,
  fuelPerWarp: 12,
  scanRange: 170,
  scanSeconds: 1.6,
  dockRange: 64,
  startFuel: 100,
  startCredits: 40,
  maxFuel: 100,
  solMinutes: 24,
  solsToChart: 12,
  sitesTotal: 12,
};

// The Veil's twelve chartable sites, in three rings. Inner ring is cheap
// and safe; the middle ring pays; the outer ring is where the chart is won.
export const SITE_DEFS = [
  { id: 'ember', name: 'Ember Reef', kind: 'reef', ring: 0, angle: 0.35, dist: 420, color: '#ff8a5c', reward: 18, blurb: 'Warm basalt arches. Helium pockets hum under the crust.' },
  { id: 'tidepool', name: 'Tidepool of Glass', kind: 'ocean', ring: 0, angle: 2.4, dist: 460, color: '#5cc8ff', reward: 16, blurb: 'A frozen sea that rings like a bell when the wind crosses it.' },
  { id: 'marrow', name: 'Marrow Station', kind: 'station', ring: 0, angle: 4.4, dist: 400, color: '#c9d8f2', reward: 22, blurb: 'Abandoned depot. Its fuel drums are still sealed — and still full.' },
  { id: 'choir', name: 'The Choir Stones', kind: 'ruin', ring: 1, angle: 1.1, dist: 820, color: '#c58cff', reward: 30, blurb: 'Standing stones that sing in chorus when scanned at dusk.' },
  { id: 'verdant', name: 'Verdant Hollow', kind: 'jungle', ring: 1, angle: 2.9, dist: 880, color: '#7ee787', reward: 28, blurb: 'A valley that should not be green this far from any sun.' },
  { id: 'salt', name: 'Salt Flat of Kings', kind: 'desert', ring: 1, angle: 4.9, dist: 840, color: '#ffe9a8', reward: 26, blurb: 'Salt dunes shaped like a sleeping crown. Old coins in the dust.' },
  { id: 'wreck', name: 'Wreck of the Halcyon', kind: 'wreck', ring: 1, angle: 5.8, dist: 900, color: '#ff9d5c', reward: 34, blurb: 'A colony ship that never landed. Its manifest names a fortune.' },
  { id: 'spire', name: 'The Pale Spire', kind: 'spire', ring: 2, angle: 0.9, dist: 1350, color: '#e8f4ff', reward: 46, blurb: 'A tower of ice a kilometre tall, broadcasting nothing — yet.' },
  { id: 'maelstrom', name: 'Maelstrom Gate', kind: 'gate', ring: 2, angle: 2.2, dist: 1420, color: '#ff5c8a', reward: 52, blurb: 'A storm that eats light. Inside it, a calm eye full of relics.' },
  { id: 'garden', name: 'The Drowned Garden', kind: 'garden', ring: 2, angle: 3.6, dist: 1380, color: '#5cffc8', reward: 48, blurb: 'Coral forests under a methane sky. Something tends them.' },
  { id: 'monolith', name: 'Monolith of Nine', kind: 'ruin', ring: 2, angle: 5.0, dist: 1450, color: '#b58cff', reward: 55, blurb: 'Nine faces, one language, no door. It counts your visits.' },
  { id: 'heart', name: 'Heart of the Veil', kind: 'core', ring: 2, angle: 6.0, dist: 1520, color: '#ffd166', reward: 80, blurb: 'The sector\'s beating centre. Chart it, and the Veil is yours.' },
];

// Discoveries that change the next move: each is unlocked by charting a site.
export const DISCOVERY_BONUSES = {
  reef: { label: 'Helium rigs', effect: 'Fuel burn −25% from now on' },
  station: { label: 'Depot codes', effect: 'Refuel costs half from now on' },
  ruin: { label: 'Old star maps', effect: 'Warp lanes open: press E to jump between charted sites' },
  wreck: { label: 'Halcyon manifest', effect: 'Salvage pays double from now on' },
  core: { label: 'The Veil\'s heart', effect: 'The sector is charted. Fly home a legend.' },
};

export const FUEL_PRICE = 1; // 1 credit per unit of fuel at a station
export const WARP_UNLOCK_SITES = 3; // warp opens after 3 charted sites (ruin bonus)
