// STARLIGHT BAZAAR — configuration: the Reach, its stations, factions,
// goods and the charter goal. One place for every number the game tunes.
export const GAME = {
  title: 'STARLIGHT BAZAAR',
  subtitle: 'Trade the Reach. Charm the factions. Build the market.',
  width: 1280,
  height: 800,
  worldWidth: 4200,
  worldHeight: 2800,
  startCredits: 300,
  startFuel: 100,
  startHold: 40,
  maxDays: 30,
  jumpFuel: 12,
  goalNetWorth: 10000,
  goalTreaties: 1,
  goalModules: 4,
  dockRange: 220,
  refuelPrice: 1,
};

// Six goods. base = the Reach-wide reference price; hold is the cargo
// space one unit takes; swing is how hard rumours move its price.
export const GOODS = [
  { id: 'ice', name: 'Water Ice', base: 12, hold: 1, swing: 0.25 },
  { id: 'grain', name: 'Grain', base: 22, hold: 1, swing: 0.3 },
  { id: 'meds', name: 'Meds', base: 48, hold: 1, swing: 0.4 },
  { id: 'parts', name: 'Machine Parts', base: 65, hold: 2, swing: 0.35 },
  { id: 'silk', name: 'Luxury Silk', base: 110, hold: 1, swing: 0.5 },
  { id: 'charts', name: 'Star Charts', base: 180, hold: 1, swing: 0.6 },
];

// Three factions. Each station flies one flag; rep runs -100..100 and
// moves prices, docking rights and treaty access.
export const FACTIONS = [
  { id: 'meridian', name: 'Meridian Compact', color: '#7ee0ff', motto: 'Fair weight, fair price.' },
  { id: 'ember', name: 'Ember Cartel', color: '#ff9d5c', motto: 'Everything has a price. Pay it.' },
  { id: 'choir', name: 'Hollow Choir', color: '#c9a7ff', motto: 'The void provides. We collect.' },
];

// Five stations. demand lists the goods a station pays over the odds for;
// supply lists the goods it sells cheap. home is where you build.
export const STATIONS = [
  { id: 'haven', name: 'Haven Market', faction: 'meridian', x: 700, y: 1400, demand: ['grain', 'meds'], supply: ['ice', 'charts'], home: true, blurb: 'Your home berth. Build it into the Reach’s grand bazaar.' },
  { id: 'spire', name: 'Choir Spire', faction: 'choir', x: 2100, y: 500, demand: ['charts', 'silk'], supply: ['meds', 'grain'], blurb: 'A cathedral of glass that buys star charts like scripture.' },
  { id: 'foundry', name: 'Ember Foundry', faction: 'ember', x: 3400, y: 1100, demand: ['ice', 'parts'], supply: ['parts', 'silk'], blurb: 'Furnaces that eat ice and spit out machine parts.' },
  { id: 'anchorage', name: 'Rust Anchorage', faction: 'ember', x: 3100, y: 2300, demand: ['meds', 'silk'], supply: ['grain', 'ice'], blurb: 'A scrap-yard port where grain is gold and questions are cheap.' },
  { id: 'gate', name: 'Karghul Gate', faction: 'choir', x: 1200, y: 2300, demand: ['parts', 'charts'], supply: ['silk', 'meds'], blurb: 'The far gate. Parts and charts fetch a pilgrim’s ransom here.' },
];

// Home-station modules. Each is bought once, in the Build panel.
export const MODULES = [
  { id: 'market', name: 'Market Hall', cost: 300, desc: '+15% sell prices at Haven Market. The stalls stay open late.' },
  { id: 'refinery', name: 'Refinery', cost: 500, desc: 'Refine 2 Water Ice into 1 Machine Part, free, at Haven.' },
  { id: 'shipyard', name: 'Shipyard', cost: 700, desc: '+40 cargo hold. Bigger hull, bigger hauls.' },
  { id: 'embassy', name: 'Embassy', cost: 600, desc: '+2 reputation with every faction each day. Treaties open at 20 rep.' },
];

// Hireable officers. One of each at most; their bonuses stack with modules.
export const OFFICERS = [
  { id: 'broker', name: 'Broker Vex', cost: 250, desc: '+8% on every sale, anywhere in the Reach.' },
  { id: 'navigator', name: 'Navigator Ilya', cost: 200, desc: 'Jumps cost 4 less fuel. She knows the shortcuts.' },
  { id: 'diplomat', name: 'Diplomat Sare', cost: 300, desc: 'Reputation gains doubled. She never raises her voice.' },
];

// A day's rumours: one rolls at each dawn and bends prices somewhere.
export const RUMOURS = [
  { id: 'shortage', text: 'Shortage! {good} is scarce at {station} — prices spike.', good: true, station: true, mult: 1.8 },
  { id: 'surplus', text: 'Surplus! {good} floods {station} — prices crash.', good: true, station: true, mult: 0.55 },
  { id: 'feast', text: 'The Choir fasts end — the Spire pays double for Grain today.', good: 'grain', station: 'spire', mult: 2.0 },
  { id: 'strike', text: 'Foundry strike! Machine Parts are dear everywhere today.', good: 'parts', station: null, mult: 1.6 },
];
