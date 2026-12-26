// All game content lives here as plain data. Effects ("fx") are objects of
// key -> number; the engine sums them per source and the UI turns them into
// text, so a description can never disagree with what the game does.

export const RES = {
  food:    { name: 'Food',     cap: 220 },
  ore:     { name: 'Ore',      cap: 220 },
  crystal: { name: 'Crystal',  cap: 130 },
  alloy:   { name: 'Alloy',    cap: 60 },
  comfort: { name: 'Comforts', cap: 60 },
  circuit: { name: 'Circuits', cap: 30 },
  insight: { name: 'Insight',  cap: 0 },
  relic:   { name: 'Relics',   cap: 0 },
  credit:  { name: 'Credits',  cap: 0 },
};

export const JOBS = {
  grow:     { name: 'Growers',     res: 'food',    rate: 1.0 },
  drill:    { name: 'Drillers',    res: 'ore',     rate: 0.8 },
  prospect: { name: 'Prospectors', res: 'crystal', rate: 0.45 },
  study:    { name: 'Scholars',    res: 'insight', rate: 0.4 },
  scout:    { name: 'Scouts',      res: 'survey',  rate: 1.0 },
};

// from: inputs for one craft, out: how many of the product you get
export const CRAFTS = {
  alloy:   { from: { ore: 15 },              out: 1 },
  comfort: { from: { food: 12 },             out: 1 },
  circuit: { from: { crystal: 12, alloy: 3 }, out: 1 },
};

// Keys summed as flat numbers. Every other key is a percentage.
export const FLAT = new Set(['morale', 'housing', 'stabpm', 'strainpm', 'hostile', 'land', 'scouts', 'rerolls', 'choices', 'pop', 'relicStart', 'insightps', 'foodps']);

// [label, higher is better, unit]
export const FX_TEXT = {
  all: ['all production', 1], jobs: ['worker output', 1], mach: ['machine output', 1],
  food: ['food', 1], ore: ['ore', 1], crystal: ['crystal', 1], alloy: ['alloy', 1],
  comfort: ['comforts', 1], circuit: ['circuits', 1], insight: ['insight', 1], survey: ['survey speed', 1],
  energy: ['energy supply', 1], euse: ['energy use', 0], solar: ['solar power', 1], wind: ['wind power', 1],
  cap: ['storage', 1], cost: ['building costs', 0], eat: ['food eaten', 0], arrive: ['arrival speed', 1],
  craft: ['hand-craft yield', 1], storm: ['storm severity', 0], strain: ['strain', 0], stab: ['stability gains', 1],
  techcost: ['research costs', 0], echo: ['echoes earned', 1],
  morale: ['morale', 1], housing: ['housing', 1], stabpm: ['stability per minute', 1], strainpm: ['strain per minute', 0],
  hostile: ['hostility', 0], land: ['land', 1], corrode: ['corrosion', 0],
  scouts: ['drone scouts', 1], rerolls: ['rerolls', 1], choices: ['draft choices', 1], pop: ['starting colonists', 1],
  relicStart: ['starting relics', 1], insightps: ['insight/s', 1], foodps: ['food/s', 1],
};

// ---------------------------------------------------------------- buildings
// e: energy (+ supply, - use), src: energy source, make/use: per second
// lv: renown level that adds it to the pool. ess: always available once unlocked.
export const BUILDINGS = {
  hab:      { name: 'Habitat',       ess: 1, lv: 1, group: 'Colony',   cost: { ore: 22 }, ratio: 1.22, fx: { housing: 2 } },
  commons:  { name: 'Commons',       ess: 1, lv: 1, group: 'Colony',   cost: { ore: 40, alloy: 3 }, ratio: 1.35, fx: { morale: 5 } },
  depot:    { name: 'Depot',         ess: 1, lv: 1, group: 'Colony',   cost: { ore: 45 }, ratio: 1.6, fx: { cap: 0.6 } },
  farm:     { name: 'Hydro bay',     ess: 1, lv: 1, group: 'Raw',      cost: { ore: 28 }, ratio: 1.24, make: { food: 0.6 }, fx: { food: 0.06 } },
  rig:      { name: 'Drill rig',     ess: 1, lv: 1, group: 'Raw',      cost: { ore: 36 }, ratio: 1.26, fx: { ore: 0.2 } },
  smelter:  { name: 'Smelter',       ess: 1, lv: 1, group: 'Industry', cost: { ore: 60 }, ratio: 1.28, e: -2, use: { ore: 1.2 }, make: { alloy: 0.13 } },
  resonator:{ name: 'Resonator',     ess: 1, lv: 3, group: 'Raw',      cost: { ore: 40, alloy: 2 }, ratio: 1.26, fx: { crystal: 0.22 } },
  solar:    { name: 'Solar array',   ess: 1, lv: 3, group: 'Power',    cost: { ore: 28, crystal: 6 }, ratio: 1.2, e: 4, src: 'solar' },
  lab:      { name: 'Laboratory',    ess: 1, lv: 4, group: 'Knowledge',cost: { ore: 40, crystal: 10 }, ratio: 1.28, e: -1, make: { insight: 0.15 }, fx: { insight: 0.15 } },

  // Blueprints: only through drafts
  fungal:   { name: 'Fungal vault',  lv: 1, group: 'Raw', cost: { ore: 45, alloy: 2 }, ratio: 1.24, make: { food: 1.7 }, sealed: true, note: 'Untouched by storms.' },
  strip:    { name: 'Strip mine',    lv: 1, group: 'Raw', cost: { ore: 60, alloy: 4 }, ratio: 1.28, fx: { ore: 0.5, morale: -3 } },
  longhouse:{ name: 'Longhouse',     lv: 1, group: 'Colony', cost: { ore: 65, alloy: 3 }, ratio: 1.25, fx: { housing: 5, arrive: 0.1 } },
  foundry:  { name: 'Alloy foundry', lv: 1, group: 'Industry', cost: { ore: 80, alloy: 6 }, ratio: 1.32, fx: { alloy: 0.3, craft: 0.08 } },
  monument: { name: 'Monument',      lv: 1, group: 'Stability', cost: { ore: 170, alloy: 8 }, ratio: 1.42, fx: { stabpm: 0.08, morale: 2 } },
  borer:    { name: 'Deep borer',    lv: 1, group: 'Raw', cost: { ore: 70, alloy: 3 }, ratio: 1.26, e: -2, make: { ore: 1.5 } },
  cannery:  { name: 'Cannery',       lv: 1, group: 'Colony', cost: { ore: 50 }, ratio: 1.35, fx: { eat: -0.08, cap: 0.15 } },
  hangar:   { name: 'Drone hangar',  lv: 2, group: 'Knowledge', cost: { ore: 50, alloy: 5 }, ratio: 1.35, e: -2, fx: { scouts: 1 } },
  ranger:   { name: 'Ranger post',   lv: 2, group: 'Knowledge', cost: { ore: 45 }, ratio: 1.35, fx: { survey: 0.35, hostile: -4 } },
  recycler: { name: 'Recycler',      lv: 2, group: 'Industry', cost: { ore: 70, alloy: 5 }, ratio: 1.45, e: -1, fx: { cost: -0.05 } },
  wind:     { name: 'Wind spire',    lv: 3, group: 'Power', cost: { ore: 34, alloy: 1 }, ratio: 1.2, e: 4, src: 'wind', note: 'Triple output during storms.' },
  geo:      { name: 'Magma tap',     lv: 3, group: 'Power', cost: { ore: 70, alloy: 5 }, ratio: 1.28, e: 11, src: 'geo', needs: 'geo' },
  siphon:   { name: 'Crystal siphon',lv: 3, group: 'Raw', cost: { ore: 55, alloy: 5 }, ratio: 1.26, e: -2, make: { crystal: 0.55 } },
  algae:    { name: 'Algae stacks',  lv: 3, group: 'Raw', cost: { ore: 40, crystal: 15 }, ratio: 1.24, e: -1, use: { crystal: 0.15 }, make: { food: 3 } },
  arc:      { name: 'Arc furnace',   lv: 3, group: 'Industry', cost: { ore: 90, crystal: 20 }, ratio: 1.28, e: -5, use: { ore: 2.2 }, make: { alloy: 0.4 } },
  dome:     { name: 'Garden dome',   lv: 4, group: 'Raw', cost: { ore: 55, crystal: 15 }, ratio: 1.3, fx: { food: 0.12, morale: 3 } },
  observatory:{ name: 'Observatory', lv: 4, group: 'Knowledge', cost: { ore: 60, crystal: 25 }, ratio: 1.32, e: -2, fx: { insight: 0.35, survey: 0.15 } },
  archive:  { name: 'Archive',       lv: 4, group: 'Knowledge', cost: { ore: 60, crystal: 15 }, ratio: 1.35, make: { insight: 0.5 }, fx: { techcost: -0.03 } },
  capacitor:{ name: 'Capacitor bank',lv: 4, group: 'Power', cost: { ore: 50, crystal: 18 }, ratio: 1.35, fx: { energy: 0.15, cap: 0.15 } },
  still:    { name: 'Distillery',    lv: 5, group: 'Colony', cost: { ore: 45, crystal: 8 }, ratio: 1.28, use: { food: 0.8 }, make: { comfort: 0.13 }, fx: { morale: 1 } },
  theatre:  { name: 'Theatre',       lv: 5, group: 'Colony', cost: { ore: 70, comfort: 6 }, ratio: 1.35, e: -2, fx: { morale: 9 } },
  loom:     { name: 'Loom house',    lv: 5, group: 'Colony', cost: { ore: 50, alloy: 3 }, ratio: 1.28, e: -1, use: { crystal: 0.12 }, make: { comfort: 0.16 } },
  orchard:  { name: 'Cider orchard', lv: 5, group: 'Raw', cost: { ore: 60 }, ratio: 1.28, make: { food: 0.6, comfort: 0.05 } },
  spire:    { name: 'Quiet spire',   lv: 6, group: 'Stability', cost: { ore: 60, crystal: 20 }, ratio: 1.35, e: -1, fx: { hostile: -12 } },
  pylon:    { name: 'Shield pylon',  lv: 6, group: 'Stability', cost: { alloy: 10, crystal: 20 }, ratio: 1.35, e: -2, fx: { storm: -0.12 } },
  clinic:   { name: 'Clinic',        lv: 6, group: 'Colony', cost: { ore: 60, comfort: 5 }, ratio: 1.4, fx: { morale: 3, strain: -0.04 } },
  bioreactor:{ name: 'Bioreactor',   lv: 6, group: 'Power', cost: { ore: 60, alloy: 4 }, ratio: 1.24, e: 7, use: { food: 0.9 } },
  stabilizer:{ name: 'Stabilizer',   lv: 7, group: 'Stability', cost: { alloy: 22, circuit: 4 }, ratio: 1.38, e: -3, fx: { stabpm: 0.15 } },
  assembler:{ name: 'Assembler',     lv: 7, group: 'Industry', cost: { ore: 70, alloy: 8 }, ratio: 1.28, e: -3, use: { crystal: 0.5, alloy: 0.1 }, make: { circuit: 0.07 } },
  chipworks:{ name: 'Chipworks',     lv: 7, group: 'Industry', cost: { ore: 90, alloy: 10 }, ratio: 1.3, use: { alloy: 0.2 }, make: { circuit: 0.04 }, fx: { craft: 0.12 } },
  mirror:   { name: 'Sun mirror',    lv: 8, group: 'Power', cost: { alloy: 8, crystal: 15 }, ratio: 1.32, fx: { solar: 0.3 } },
  academy:  { name: 'Academy',       lv: 8, group: 'Knowledge', cost: { ore: 80, crystal: 25 }, ratio: 1.35, fx: { jobs: 0.1, insight: 0.1 } },
  catcher:  { name: 'Storm catcher', lv: 9, group: 'Power', cost: { ore: 70, alloy: 6 }, ratio: 1.28, e: 3, src: 'storm', fx: { insight: 0.05 }, note: 'Six times the output during storms.' },
  vats:     { name: 'Cloning vats',  lv: 9, group: 'Colony', cost: { crystal: 25, alloy: 8 }, ratio: 1.4, e: -3, fx: { arrive: 0.5, housing: 2 } },
  bazaar:   { name: 'Bazaar',        lv: 10, group: 'Industry', cost: { ore: 80, comfort: 6 }, ratio: 1.35, make: { credit: 0.04 }, fx: { morale: 2 } },
  spaceport:{ name: 'Spaceport',     lv: 10, group: 'Colony', cost: { ore: 120, alloy: 14 }, ratio: 1.4, e: -3, make: { credit: 0.03 }, fx: { arrive: 0.35, housing: 1 } },
  scrubber: { name: 'Scrubber',      lv: 11, group: 'Industry', cost: { ore: 60, alloy: 5 }, ratio: 1.35, e: -1, fx: { corrode: -0.25, mach: 0.04 } },
  fission:  { name: 'Fission pile',  lv: 11, group: 'Power', cost: { ore: 80, alloy: 10 }, ratio: 1.32, e: 24, use: { crystal: 0.2 }, fx: { strainpm: 0.06 } },
  embassy:  { name: 'Embassy',       lv: 12, group: 'Stability', cost: { alloy: 18, comfort: 10 }, ratio: 1.45, fx: { stabpm: 0.1, strainpm: -0.05 } },
  shrine:   { name: 'Relic shrine',  lv: 13, group: 'Stability', cost: { ore: 90, relic: 1 }, ratio: 1.3, fx: { stabpm: 0.25, morale: 5 } },
  exchange: { name: 'Exchange',      lv: 14, group: 'Industry', cost: { alloy: 14, comfort: 8 }, ratio: 1.4, fx: { all: 0.06 } },
  nanoforge:{ name: 'Nanoforge',     lv: 15, group: 'Industry', cost: { alloy: 20, circuit: 5 }, ratio: 1.35, e: -4, fx: { mach: 0.14 } },
  terraces: { name: 'Orbital ring',  lv: 16, group: 'Colony', cost: { alloy: 40, circuit: 6 }, ratio: 1.5, e: -3, fx: { land: 8, all: 0.04 } },
  engine:   { name: 'Terraform engine', lv: 17, group: 'Stability', cost: { alloy: 60, circuit: 14 }, ratio: 1.4, e: -8, use: { alloy: 0.12 }, fx: { stabpm: 0.45 } },
};

// Settlement epochs: each one doubles down on everything, and wakes the planet
export const EPOCHS = [
  { name: 'Camp' },
  { name: 'Town',       cost: { ore: 150, alloy: 8 } },
  { name: 'City',       cost: { ore: 600, alloy: 60 } },
  { name: 'Metropolis', cost: { ore: 2200, alloy: 280 } },
  { name: 'Arcology',   cost: { ore: 7500, alloy: 1100 } },
];

// ---------------------------------------------------------------- research
// One technology per tier, so every landing leaves most of the tree unread
export const TECHS = [
  { cost: 26, picks: {
    rotation:  { name: 'Crop rotation',    fx: { food: 0.45 } },
    bits:      { name: 'Alloy drill bits', fx: { ore: 0.45 } },
    tuning:    { name: 'Crystal tuning',   fx: { crystal: 0.6 } } } },
  { cost: 80, picks: {
    kitchens:  { name: 'Field kitchens',   fx: { eat: -0.3, morale: 3 } },
    metallurgy:{ name: 'Metallurgy',       fx: { alloy: 0.5, craft: 0.35 } },
    grid:      { name: 'Smart grid',       fx: { energy: 0.6 } } } },
  { cost: 220, picks: {
    charter:   { name: 'Civic charter',    fx: { morale: 14 } },
    drills:    { name: 'Storm drills',     fx: { storm: -0.45 } },
    modular:   { name: 'Modular building', fx: { cost: -0.18, land: 6 } } } },
  { cost: 600, picks: {
    robotics:  { name: 'Robotics',         fx: { mach: 0.7 } },
    guilds:    { name: 'Craft guilds',     fx: { jobs: 0.5 } },
    microfab:  { name: 'Microfabrication', fx: { circuit: 0.8, craft: 0.6 } } } },
  { cost: 1600, picks: {
    climate:   { name: 'Climate lattice',  fx: { stab: 0.35 } },
    diplomacy: { name: 'Orbital diplomacy',fx: { strain: -0.25 } },
    whisper:   { name: 'Planet whispering',fx: { hostile: -35 } } } },
  { cost: 4500, picks: {
    network:   { name: 'Planetary network',fx: { all: 0.8 } },
    symbiosis: { name: 'Symbiosis',        fx: { morale: 15, all: 0.35 } },
    fold:      { name: 'Folded space',     fx: { cap: 1.5, land: 15, cost: -0.15 } } } },
];

export const EDICTS = {
  rationing: { name: 'Rationing',       fx: { eat: -0.3, morale: -7 } },
  curfew:    { name: 'Quiet hours',     fx: { hostile: -20, jobs: -0.1 } },
  overdrive: { name: 'Overdrive',       fx: { mach: 0.4, euse: 0.3 } },
  levy:      { name: 'Emergency levy',  fx: { all: 0.18, strain: 0.18 } },
  borders:   { name: 'Open borders',    fx: { arrive: 0.8, morale: -5 } },
  lectures:  { name: 'Public lectures', fx: { insight: 0.6, ore: -0.15 } },
  holidays:  { name: 'More holidays',   fx: { morale: 12, jobs: -0.12 } },
  frontier:  { name: 'Frontier push',   fx: { survey: 0.8, hostile: 10 } },
};

// ---------------------------------------------------------------- worlds
// storm fx are multiplied by the storm's severity
export const BIOMES = {
  verdant: { name: 'Verdant',  blurb: 'Food grows by itself. So does everything else.',
    fx: { food: 0.3, ore: -0.2, crystal: -0.15 }, solar: 1, wind: 1, geo: 0,
    storm: { name: 'Spore bloom', fx: { morale: -18, jobs: -0.15, food: 0.25 } },
    legacy: { food: 0.12, eat: -0.04 },
    pal: { bg: '#10231c', panel: '#183128', line: '#2b4a3d', acc: '#b7e36a', land: ['#1d4d3a', '#3f8a4e', '#a9c95b'], sea: '#123f52', sky: '#8fe3b0' } },
  dune: { name: 'Dune', blurb: 'Fierce sun, rich ore, and nothing to eat.',
    fx: { food: -0.3, ore: 0.25, crystal: 0.1 }, solar: 1.5, wind: 1.2, geo: 0,
    storm: { name: 'Sandblast', fx: { solar: -0.8, ore: -0.35, euse: 0.2 } },
    legacy: { ore: 0.12, energy: 0.06 },
    pal: { bg: '#2b1610', panel: '#3a2018', line: '#5a3527', acc: '#ffb45e', land: ['#7a3b22', '#c0703a', '#ecb878'], sea: '#54261b', sky: '#ffc48a' } },
  glacial: { name: 'Glacial', blurb: 'Crystal in every cliff. The cold eats power.',
    fx: { food: -0.2, crystal: 0.45, euse: 0.15 }, solar: 0.7, wind: 1.3, geo: 0.6,
    storm: { name: 'Whiteout', fx: { food: -0.6, euse: 0.5, survey: -0.4 } },
    legacy: { crystal: 0.12, storm: -0.03 },
    pal: { bg: '#0e2a33', panel: '#163742', line: '#2a525f', acc: '#9fe8f2', land: ['#5d8fa3', '#a9d0db', '#f2fbfc'], sea: '#1c4a60', sky: '#c8f4ff' } },
  volcanic: { name: 'Volcanic', blurb: 'The ground is a forge. It also explodes.',
    fx: { food: -0.25, ore: 0.45 }, solar: 0.6, wind: 0.8, geo: 1.4,
    storm: { name: 'Eruption', fx: { jobs: -0.2, food: -0.2, strain: 0.4 }, quake: true },
    legacy: { alloy: 0.12, mach: 0.05 },
    pal: { bg: '#26100f', panel: '#351918', line: '#5a2c28', acc: '#ff7f50', land: ['#2a1a1c', '#54302e', '#8a4636'], sea: '#d9481c', sky: '#ff9a6b' } },
  tidal: { name: 'Tidal', blurb: 'One long shoreline. Everybody wants to live here.',
    fx: { food: 0.2, ore: -0.35, arrive: 0.3, morale: 5 }, solar: 0.9, wind: 1.6, geo: 0.4,
    storm: { name: 'Storm surge', fx: { jobs: -0.45, cap: -0.15 } },
    legacy: { arrive: 0.1, housing: 1, morale: 1 },
    pal: { bg: '#0b2436', panel: '#123247', line: '#24506b', acc: '#ffd9a0', land: ['#c9a56b', '#5d9a68', '#e9dcae'], sea: '#1b6a94', sky: '#9fd8ff' } },
  hollow: { name: 'Hollow', blurb: 'Someone mined this world out, and left notes.',
    fx: { food: -0.25, insight: 0.35, survey: 0.3 }, solar: 1.1, wind: 0.4, geo: 0.8,
    storm: { name: 'Solar flare', fx: { energy: -0.6, insight: 0.6, morale: -10 } },
    legacy: { insight: 0.12, survey: 0.05 },
    pal: { bg: '#231a2e', panel: '#30243e', line: '#4c3b60', acc: '#f0b8d8', land: ['#4b3a63', '#8a6a98', '#d9b3c9'], sea: '#1d1428', sky: '#dcb8f5' } },
};

// w: danger. Positive raises the reward, negative lowers it.
export const TRAITS = {
  thin:     { name: 'Thin air',         w: 0.12, fx: { arrive: -0.35 } },
  gravity:  { name: 'High gravity',     w: 0.15, fx: { cost: 0.18 } },
  restless: { name: 'Restless core',    w: 0.2,  fx: { strain: 0.15 } },
  dusk:     { name: 'Endless dusk',     w: 0.12, fx: { solar: -0.4 } },
  long:     { name: 'Violent weather',  w: 0.18, fx: { storm: 0.35 } },
  bleak:    { name: 'Bleak vistas',     w: 0.12, fx: { morale: -8 } },
  hungry:   { name: 'Poor soil',        w: 0.12, fx: { food: -0.25 } },
  fauna:    { name: 'Hostile fauna',    w: 0.1,  fx: { survey: -0.35, morale: -3 } },
  rust:     { name: 'Corrosive rain',   w: 0.12, fx: { cap: -0.2, mach: -0.12 } },
  ruins:    { name: 'Precursor ruins',  w: 0.08, fx: { insight: 0.2, relicStart: 1 }, sites: 2 },
  veins:    { name: 'Rich veins',       w: 0,    fx: { ore: 0.3, crystal: 0.2 } },
  springs:  { name: 'Hot springs',      w: 0,    fx: { morale: 8 }, geo: 0.6 },
  quiet:    { name: 'Quiet skies',      w: -0.08, fx: { storm: -0.3 } },
  beacon:   { name: 'Old trade beacon', w: 0,    fx: { arrive: 0.5, pop: 1 } },
};

export const SPECIES = {
  terran:  { name: 'Terrans', blurb: 'Adaptable, stubborn, good company.', fx: { jobs: 0.1, morale: 4 } },
  ferrin:  { name: 'Ferrin',  blurb: 'Small, whiskered and nosy. Will not work without treats.', fx: { survey: 0.6, comfort: 0.4, eat: 0.15, arrive: 0.25 }, start: { comfort: 12 } },
  basalt:  { name: 'Basalt',  blurb: 'Living stone. Slow to think, slow to starve.', fx: { ore: 0.35, eat: -0.4, insight: -0.25, arrive: -0.15, storm: -0.15 } },
  lumen:   { name: 'Lumen',   blurb: 'Beings of light. They drink current instead of eating.', fx: { insight: 0.35, crystal: 0.15, eat: -1 }, drain: 0.22, start: { crystal: 45 } },
  mycel:   { name: 'Mycel',   blurb: 'A crowd that is one mind. Storms make it sing.', fx: { arrive: 0.8, housing: 4, storm: -0.35, morale: -9 } },
};

export const CARGO = {
  tools:    { name: 'Tool crates',   give: { ore: 60 } },
  seed:     { name: 'Seed stock',    give: { food: 110 } },
  plates:   { name: 'Alloy plates',  give: { alloy: 14 } },
  prism:    { name: 'Prism case',    give: { crystal: 40 } },
  archive:  { name: 'Archive slab',  give: { insight: 35 } },
  volunteers:{ name: 'Volunteers',   fx: { pop: 2, housing: 2 } },
  luxuries: { name: 'Luxuries',      give: { comfort: 26 } },
  relic:    { name: 'Sealed relic',  give: { relic: 1 } },
};

// ---------------------------------------------------------------- doctrines
// fx may be a function of (run, derived stats of the previous tick)
const share = (s, d) => { let m = null, n = 0; for (const j in s.jobs) if (s.jobs[j] > n) { n = s.jobs[j]; m = j; } return m; };
export const PERKS = {
  overtime:  { name: 'Overtime',         r: 1, fx: { all: 0.15, morale: -6 } },
  seedbank:  { name: 'Seed bank',        r: 1, fx: { food: 0.35 } },
  veins:     { name: 'Deep veins',       r: 1, fx: { ore: 0.35 } },
  prisms:    { name: 'Prism cutters',    r: 1, lv: 3, fx: { crystal: 0.4 } },
  kitchens:  { name: 'Open kitchens',    r: 1, fx: { eat: -0.2, morale: 4 } },
  prefab:    { name: 'Prefabrication',   r: 1, fx: { cost: -0.1 } },
  tinkers:   { name: 'Tinkerers',        r: 1, lv: 2, fx: { craft: 0.4 } },
  nomads:    { name: 'Nomad blood',      r: 1, lv: 2, fx: { survey: 0.6 } },
  lullaby:   { name: 'Lullabies',        r: 1, fx: { morale: 9 } },
  ledger:    { name: 'Tidy ledgers',     r: 1, lv: 2, fx: { cap: 0.5, ore: 0.1 } },
  welcome:   { name: 'Open door',        r: 1, lv: 2, fx: { arrive: 0.5, housing: 3 } },
  chasers:   { name: 'Storm chasers',    r: 2, lv: 3, text: '+60% worker output during storms', fx: s => (s.storming ? { jobs: 0.6 } : {}) },
  tight:     { name: 'Tight-knit',       r: 2, lv: 4, text: '+16 morale while you have 14 colonists or fewer', fx: s => (s.pop <= 14 ? { morale: 16 } : {}) },
  metropolis:{ name: 'Metropolis',       r: 2, text: '+1% all production per colonist', fx: s => ({ all: s.pop * 0.01 }) },
  overgrid:  { name: 'Overgrid',         r: 2, lv: 5, text: '+1% all production per spare energy, up to 30%', fx: (s, d) => ({ all: Math.min(0.3, Math.max(0, d.eSupply - d.eUse) * 0.01) }) },
  mapmakers: { name: 'Mapmakers',        r: 2, lv: 6, text: '+7% all production per surveyed site', fx: s => ({ all: s.stats.sites * 0.07 }) },
  machinist: { name: 'Machine rites',    r: 2, lv: 7, fx: { mach: 0.45 } },
  patience:  { name: 'Patience',         r: 2, lv: 6, fx: { strain: -0.13 } },
  festival:  { name: 'Festival calendar',r: 2, text: '+22% all production while comforts are supplied', fx: s => (s.comforted ? { all: 0.22 } : {}) },
  special:   { name: 'Specialists',      r: 2, lv: 4, text: '+45% to whatever your most crowded job makes', fx: s => { const j = share(s); return j ? { [JOBS[j].res]: 0.45 } : {}; } },
  scholars:  { name: 'Night school',     r: 2, lv: 8, text: '+4% all production per technology known', fx: s => ({ all: s.techs.length * 0.04 }) },
  momentum:  { name: 'Momentum',         r: 3, lv: 9, text: '+7% all production per directive completed', fx: s => ({ all: s.stats.directives * 0.07 }) },
  singing:   { name: 'Singing storms',   r: 3, lv: 10, text: '-40% storm severity, and storms give +0.4 stability per minute', fx: s => (s.storming ? { storm: -0.4, stabpm: 0.4 } : { storm: -0.4 }) },
  perpetual: { name: 'Perpetual engine', r: 3, lv: 11, fx: { energy: 0.6, euse: -0.25 } },
  golden:    { name: 'Golden age',       r: 3, lv: 8, text: '+25% all production and stability gains while morale is 70 or more', fx: s => (s.morale >= 70 ? { all: 0.25, stab: 0.25 } : {}) },
  hushed:    { name: 'Soft footsteps',   r: 1, lv: 6, fx: { hostile: -18 } },
  terraces:  { name: 'Terraces',         r: 1, fx: { land: 8, food: 0.1 } },
  hoarders:  { name: 'Full larders',     r: 2, text: '+25% all production while food is above 80% of storage', fx: (s, d) => (s.res.food > 0.8 * d.cap.food ? { all: 0.25 } : {}) },
  ascetic:   { name: 'Ascetics',         r: 2, lv: 5, text: '+18 morale while no comforts are in store', fx: s => (s.res.comfort < 1 ? { morale: 18 } : {}) },
  recluse:   { name: 'Stay home',        r: 2, lv: 6, text: '-6 hostility per site left unsurveyed', fx: s => ({ hostile: -6 * s.sites.length }) },
  guild:     { name: 'Guild charter',    r: 2, lv: 10, text: '+2% all production per credit held, up to 40%', fx: s => ({ all: Math.min(0.4, s.res.credit * 0.02) }) },
  darkgrid:  { name: 'Dark grid',        r: 2, lv: 3, text: 'Unpowered buildings still work at 60%', flag: 'darkgrid', fx: {} },
  monolith:  { name: 'Monoculture',      r: 3, text: '+3% all production per copy of your most common building', fx: s => ({ all: 0.03 * Math.max(0, ...Object.values(s.b)) }) },
  polymath:  { name: 'Polymaths',        r: 3, lv: 9, text: '+3% all production per different kind of building', fx: s => ({ all: 0.03 * Object.keys(s.b).filter(k => s.b[k]).length }) },
  wrath:     { name: 'Fear them back',   r: 3, lv: 11, text: '+10% all production per level of hostility', fx: s => ({ all: 0.1 * (s.hostLvl || 0) }) },
  brink:     { name: 'Life on the brink',r: 3, text: '+3% all production per point of strain', fx: s => ({ all: s.strain * 0.03 }) },
};

// ---------------------------------------------------------------- choices
// Outcome fields: cost/give (scaled by world), pop, stab, strain, buff{name,dur,fx},
// draft ('bp'|'perk'), lose (random building), odds {p, win, lose}
export const EVENTS = {
  drifters: { name: 'Drifters in orbit', text: 'A ship with no flag asks for a place to land. They look hungry.', choices: [
    { label: 'Take them all in', out: { pop: 3, cost: { food: 40 }, strain: 0.5 } },
    { label: 'Trade, then wave goodbye', out: { cost: { food: 25 }, give: { alloy: 9 } } },
    { label: 'Stay silent', out: { buff: { name: 'Guilt', dur: 60, fx: { morale: -8 } } } } ] },
  strike: { name: 'Work stoppage', text: 'The shifts are too long and somebody finally said so.', choices: [
    { label: 'Hand out comforts', out: { cost: { comfort: 10 }, buff: { name: 'Goodwill', dur: 90, fx: { morale: 12 } } } },
    { label: 'Shorten the shifts', out: { buff: { name: 'Short shifts', dur: 60, fx: { jobs: -0.25, morale: 8 } } } },
    { label: 'Hold firm', out: { strain: 1, buff: { name: 'Resentment', dur: 60, fx: { jobs: 0.1, morale: -8 } } } } ] },
  probe: { name: 'Precursor probe', text: 'It has been circling for nine thousand years and wants to talk to someone.', choices: [
    { label: 'Answer it', out: { odds: { p: 0.65, win: { give: { insight: 70 }, stab: 0.25 }, lose: { strain: 1.25 } } } },
    { label: 'Dismantle it', out: { give: { circuit: 5, alloy: 6 } } },
    { label: 'Let it pass', out: { strain: -0.5 } } ] },
  quake: { name: 'Ground tremors', text: 'The survey stakes have all moved a metre to the left.', choices: [
    { label: 'Brace everything', out: { cost: { alloy: 8 }, stab: 0.25 } },
    { label: 'Evacuate the lowlands', out: { buff: { name: 'Evacuation', dur: 40, fx: { jobs: -0.35 } } } },
    { label: 'Hope for the best', out: { odds: { p: 0.45, win: {}, lose: { lose: 1, strain: 0.75 } } } } ] },
  merchant: { name: 'Merchant prince', text: 'He sells blueprints, compliments and an overpriced tea.', choices: [
    { label: 'Buy a blueprint', out: { cost: { crystal: 45 }, draft: 'bp' } },
    { label: 'Buy the tea', out: { cost: { ore: 40 }, give: { comfort: 16 } } },
    { label: 'Decline politely', out: {} } ] },
  festival: { name: 'First harvest', text: 'Somebody has built a drum. A festival looks unavoidable.', choices: [
    { label: 'Make it legendary', out: { cost: { food: 60, comfort: 6 }, stab: 0.75, buff: { name: 'Festival', dur: 60, fx: { morale: 15 } } } },
    { label: 'A modest dinner', out: { cost: { food: 25 }, stab: 0.25 } },
    { label: 'Back to work', out: { buff: { name: 'Overtime', dur: 45, fx: { all: 0.2, morale: -6 } } } } ] },
  blackout: { name: 'Grid failure', text: 'One bird, one cable, and now half the grid is down.', choices: [
    { label: 'Replace the lines', out: { cost: { crystal: 25, alloy: 3 } } },
    { label: 'Ration power', out: { buff: { name: 'Rationing', dur: 60, fx: { energy: -0.4 } } } },
    { label: 'Overload the rest', out: { odds: { p: 0.5, win: { buff: { name: 'Overload', dur: 60, fx: { energy: 0.4 } } }, lose: { lose: 1 } } } } ] },
  fever: { name: 'Landing fever', text: 'It is mild and spreads quickly.', choices: [
    { label: 'Quarantine', out: { buff: { name: 'Quarantine', dur: 45, fx: { jobs: -0.3, arrive: -0.5 } } } },
    { label: 'Brew a cure', out: { cost: { food: 30, crystal: 15 }, stab: 0.25 } },
    { label: 'Ignore it', out: { odds: { p: 0.4, win: {}, lose: { pop: -2, strain: 0.75 } } } } ] },
  heretic: { name: 'The cartographer', text: 'She insists the colony was built facing the wrong way, and she has maps.', choices: [
    { label: 'Follow her maps', out: { cost: { food: 30 }, buff: { name: 'New maps', dur: 90, fx: { survey: 0.8 } } } },
    { label: 'Ask her to teach', out: { give: { insight: 35 } } },
    { label: 'Rebuild her way', out: { cost: { ore: 70 }, buff: { name: 'Realignment', dur: 120, fx: { all: 0.15 } } } } ] },
  cache: { name: 'Buried cache', text: 'A sealed vault, right under the landing pad. Awkward.', choices: [
    { label: 'Open it carefully', out: { cost: { alloy: 6 }, give: { relic: 1 } } },
    { label: 'Blow the door', out: { odds: { p: 0.5, win: { give: { relic: 1, circuit: 4 } }, lose: { strain: 1.25 } } } },
    { label: 'Sell its location', out: { give: { ore: 50, crystal: 20 } } } ] },
  stowaway: { name: 'A stowaway engineer', text: 'Found asleep in a coolant duct, holding a very good drawing.', choices: [
    { label: 'Give them a workshop', out: { cost: { ore: 50 }, pop: 1, draft: 'bp' } },
    { label: 'Give them a shovel', out: { pop: 1, give: { ore: 30 } } } ] },
  council: { name: 'Council vote', text: 'Two factions, one microphone. They want a direction.', choices: [
    { label: 'Growth first', out: { strain: 0.75, buff: { name: 'Growth', dur: 120, fx: { arrive: 0.6, all: 0.1 } } } },
    { label: 'Stability first', out: { stab: 0.5, buff: { name: 'Caution', dur: 90, fx: { all: -0.1 } } } },
    { label: 'Hear everyone out', out: { draft: 'perk', strain: 0.75 } } ] },
  // biome events
  bloom:   { name: 'Glowing bloom', biome: 'verdant', text: 'The forest has flowered overnight, straight across the drill site.', choices: [
    { label: 'Harvest it', out: { give: { food: 90, comfort: 6 } } },
    { label: 'Burn it back', out: { strain: 0.75, buff: { name: 'Clear ground', dur: 90, fx: { ore: 0.4 } } } },
    { label: 'Study it', out: { give: { insight: 45 }, buff: { name: 'Pollen', dur: 45, fx: { morale: -8 } } } } ] },
  oasis:   { name: 'Hidden oasis', biome: 'dune', text: 'Water. Actual water. The scouts are already swimming in it.', choices: [
    { label: 'Plant around it', out: { buff: { name: 'Oasis', dur: 150, fx: { food: 0.5 } } } },
    { label: 'Build a resort', out: { cost: { ore: 50 }, buff: { name: 'Resort', dur: 120, fx: { morale: 14 } } } },
    { label: 'Sell water rights', out: { give: { alloy: 14 }, strain: 0.5 } } ] },
  thaw:    { name: 'Something in the ice', biome: 'glacial', text: 'The drill camera shows an eye. It might be a very old lens.', choices: [
    { label: 'Thaw it', out: { odds: { p: 0.55, win: { give: { relic: 1 }, stab: 0.5 }, lose: { strain: 1.5 } } } },
    { label: 'Mine around it', out: { buff: { name: 'Clear seam', dur: 90, fx: { crystal: 0.5 } } } },
    { label: 'Seal the shaft', out: { cost: { ore: 25 }, strain: -0.75 } } ] },
  lava:    { name: 'Lava at the gate', biome: 'volcanic', text: 'It is moving slowly, and in our direction.', choices: [
    { label: 'Dig a channel', out: { cost: { ore: 60 }, buff: { name: 'Lava channel', dur: 120, fx: { alloy: 0.5, energy: 0.2 } } } },
    { label: 'Cool it with coolant', out: { cost: { crystal: 25 }, stab: 0.5 } },
    { label: 'Move the fence', out: { lose: 1 } } ] },
  whale:   { name: 'The leviathan', biome: 'tidal', text: 'Something the size of a town has parked itself in the harbour.', choices: [
    { label: 'Feed it', out: { cost: { food: 70 }, stab: 0.75 } },
    { label: 'Ride its wake', out: { buff: { name: 'Strong currents', dur: 100, fx: { energy: 0.4, survey: 0.4 } } } },
    { label: 'Ring the bells', out: { odds: { p: 0.6, win: { strain: -0.5 }, lose: { lose: 1 } } } } ] },
  echoes:  { name: 'Voices below', biome: 'hollow', text: 'The empty tunnels are repeating things we have not said yet.', choices: [
    { label: 'Write it all down', out: { give: { insight: 80 }, strain: 0.75 } },
    { label: 'Sing back', out: { cost: { comfort: 8 }, stab: 0.75 } },
    { label: 'Fill the tunnels', out: { cost: { ore: 50 }, strain: -1 } } ] },
};

export const SITES = {
  vein:    { name: 'Glinting ridge', work: 26, choices: [
    { label: 'Mine it out', out: { give: { ore: 90, crystal: 30 } } },
    { label: 'Lay a permanent line', out: { cost: { alloy: 6 }, perm: { name: 'Ridge line', fx: { ore: 0.15, crystal: 0.15 } } } },
    { label: 'Leave it to the wind', out: { stab: 0.5 } } ] },
  ruin:    { name: 'Silent ruin', work: 34, choices: [
    { label: 'Take the relic', out: { give: { relic: 1 }, strain: 0.75 } },
    { label: 'Copy the carvings', out: { draft: 'perk', cost: { insight: 25 } } },
    { label: 'Restore it', out: { cost: { ore: 60, alloy: 5 }, stab: 1 } } ] },
  wreck:   { name: 'Crashed hauler', work: 28, choices: [
    { label: 'Strip the hull', out: { give: { alloy: 16, circuit: 2 } } },
    { label: 'Recover its plans', out: { cost: { crystal: 15 }, draft: 'bp' } },
    { label: 'Bury the crew', out: { stab: 0.5, buff: { name: 'Remembrance', dur: 120, fx: { morale: 6 } } } } ] },
  valley:  { name: 'Green valley', work: 24, choices: [
    { label: 'Farm it', out: { perm: { name: 'Valley farms', fx: { food: 0.2 } } } },
    { label: 'Settle it', out: { cost: { ore: 35 }, perm: { name: 'Valley homes', fx: { housing: 5 } } } },
    { label: 'Declare it a park', out: { stab: 0.75 } } ] },
  nest:    { name: 'Restless nest', work: 36, choices: [
    { label: 'Drive them off', out: { odds: { p: 0.6, win: { stab: 1 }, lose: { pop: -1, strain: 0.75 } } } },
    { label: 'Tame them', out: { cost: { food: 70 }, stab: 0.75, perm: { name: 'Tame herd', fx: { morale: 4 } } } },
    { label: 'Mark it and leave', out: { strain: -0.5 } } ] },
  spring:  { name: 'Humming vent', work: 30, choices: [
    { label: 'Tap the heat', out: { cost: { ore: 40 }, perm: { name: 'Vent plant', fx: { energy: 0.25 } } } },
    { label: 'Study the hum', out: { give: { insight: 60 } } },
    { label: 'Cap it', out: { cost: { alloy: 7 }, stab: 1 } } ] },
  tower:   { name: 'Dead transmitter', work: 40, choices: [
    { label: 'Broadcast an invitation', out: { pop: 3, perm: { name: 'Beacon', fx: { arrive: 0.3 } } } },
    { label: 'Jam the static', out: { strain: -1.25 } },
    { label: 'Rebuild it', out: { cost: { circuit: 4 }, stab: 1.25 } } ] },
};

// ---------------------------------------------------------------- directives
// target grows with (1 + grow * minutes); scaled targets also scale with the world
export const DIRECTIVES = {
  food:    { kind: 'deliver', res: 'food',    base: 80 },
  ore:     { kind: 'deliver', res: 'ore',     base: 90 },
  crystal: { kind: 'deliver', res: 'crystal', base: 32 },
  alloy:   { kind: 'deliver', res: 'alloy',   base: 8 },
  comfort: { kind: 'deliver', res: 'comfort', base: 8 },
  circuit: { kind: 'deliver', res: 'circuit', base: 1.6, min: 200 },
  relic:   { kind: 'deliver', res: 'relic',   base: 1, flat: 1, min: 150 },
  pop:     { kind: 'pop',     add: 4 },
  morale:  { kind: 'morale',  at: 60, hold: 40 },
  tech:    { kind: 'tech',    add: 1 },
  site:    { kind: 'site',    add: 1 },
  build:   { kind: 'build',   add: 6 },
  energy:  { kind: 'energy',  base: 5 },
  credit:  { kind: 'deliver', res: 'credit',  base: 10, flat: 1, min: 150 },
};
export const BONUSES = {
  strain: { text: '−0.75 strain', out: { strain: -0.75 }, w: 4 },
  bp:     { text: 'a blueprint draft', out: { draft: 'bp' }, w: 2 },
  perk:   { text: 'a doctrine draft', out: { draft: 'perk' }, w: 1.5 },
  relic:  { text: '1 relic', out: { give: { relic: 1 } }, w: 1.5 },
  pop:    { text: '2 colonists', out: { pop: 2 }, w: 2 },
  haul:   { text: 'supplies', out: { give: { ore: 50, alloy: 6 } }, w: 2 },
  boom:   { text: '+20% all production for 90s', out: { buff: { name: 'Commendation', dur: 90, fx: { all: 0.2 } } }, w: 2 },
};

// ---------------------------------------------------------------- depth
// Every depth keeps the rules of the ones above it.
export const DEPTHS = [
  { name: 'Surface' },
  { name: 'Deep roots',       text: 'A world needs 16 stability instead of 14', goal: 2 },
  { name: 'Long storms',      text: 'Storms last 40% longer', stormLen: 0.4 },
  { name: 'Hard ground',      text: 'Buildings cost 15% more', fx: { cost: 0.15 } },
  { name: 'Second breakfast', text: 'Colonists eat 25% more', fx: { eat: 0.25 } },
  { name: 'Corrosion',        text: 'Every storm corrodes machines. They stop until repaired', corrosion: true },
  { name: 'Fewer second chances', text: 'One reroll fewer', fx: { rerolls: -1 } },
  { name: 'Thin crews',       text: 'Colonists arrive 25% slower', fx: { arrive: -0.25 } },
  { name: 'Deeper roots',     text: 'A world needs 18 stability', goal: 2 },
  { name: 'Slim catalogue',   text: 'Blueprint drafts show one option fewer', bpChoice: -1 },
  { name: 'Cold council',     text: 'Stability calms strain only half as much', relief: 0.5 },
  { name: 'Cramped',          text: '20% less land', landMul: 0.8 },
  { name: 'Grid tax',         text: 'Buildings use 25% more energy', fx: { euse: 0.25 } },
  { name: 'Bad news travels', text: 'Encounters come 40% more often', events: 0.4 },
  { name: 'Loud neighbours',  text: 'Colonists cause 50% more hostility', loud: 0.5 },
  { name: 'Narrow creed',     text: 'Doctrine drafts show one option fewer', perkChoice: -1 },
  { name: 'Late plans',       text: 'One blueprint draft fewer at landing', startBp: -1 },
  { name: 'High expectations',text: 'Every point of stability raises the morale people expect by 1', expect: 1 },
  { name: 'Leaking stores',   text: 'Storage is 20% smaller', fx: { cap: -0.2 } },
  { name: 'Awake',            text: 'The planet starts with 30 hostility', fx: { hostile: 30 } },
  { name: 'Against the stars',text: 'Strain builds 20% faster', fx: { strain: 0.2 } },
];
export const MAX_DEPTH = DEPTHS.length - 1;
export const DEPTHS_PER_SECTOR = 4;

// ---------------------------------------------------------------- renown (opens systems)
export const SYSTEMS = {
  2:  ['survey', 'Surveying', 'Scouts explore sites around the colony. Each site offers a choice, and sometimes a relic.'],
  3:  ['power', 'Crystal and power', 'A new raw resource, and machines that need energy to run.'],
  4:  ['research', 'Research', 'Scholars produce insight. Pick one technology per tier; the others stay closed for that landing.'],
  5:  ['comfort', 'Comforts', 'Colonists get used to luxuries, and grow happier while they last.'],
  6:  ['hostility', 'Hostility', 'The planet notices crowds, cities and surveys. Calm it with vigils or quieter plans.'],
  7:  ['circuit', 'Circuits', 'Late-landing machinery and the strongest stability buildings.'],
  8:  ['edicts', 'Edicts', 'One law at a time, each with a price.'],
  10: ['trade', 'Orbital trade', 'A trader visits every calm season. Sell surplus for credits, buy what the drafts refused you.'],
  12: ['trials', 'Trials', 'Land under a harsh rule once, and keep its reward for good.'],
};

// ---------------------------------------------------------------- the Ark (bought with echoes)
// pow: levels multiply instead of adding up
export const ARK = {
  crews:    { name: 'Veteran crews',     cost: 10, ratio: 1.5,  max: Infinity, fx: { all: 0.12 }, pow: true },
  hold:     { name: 'Deep holds',        cost: 10, ratio: 1.9,  max: 10, fx: { cap: 0.12 }, give: { ore: 12, food: 15 } },
  berths:   { name: 'Extra berths',      cost: 14, ratio: 2.4,  max: 6, fx: { pop: 1, housing: 1 } },
  second:   { name: 'Second opinions',   cost: 10, ratio: 3.2,  max: 5, fx: { rerolls: 1 } },
  tools:    { name: 'Better tools',      cost: 16, ratio: 1.8,  max: 12, fx: { craft: 0.15, jobs: 0.05 } },
  almanac:  { name: 'Storm almanac',     cost: 22, ratio: 2.2,  max: 8, fx: { storm: -0.05 }, lv: 2 },
  envoys:   { name: 'Envoys',            cost: 30, ratio: 2.4,  max: 8, fx: { strain: -0.03 }, lv: 3 },
  clock:    { name: 'Overclock',         cost: 400, ratio: 50,  max: 2, text: 'Unlock a faster game speed: 1.5x, then 2x', lv: 3 },
  cargo:    { name: 'Second cargo bay',  cost: 40, ratio: 10,   max: 2, text: 'Pack one more cargo crate on every landing', lv: 4 },
  foremen:  { name: 'Foremen',           cost: 60, ratio: 1,    max: 1, text: 'Buildings can be told to build themselves whenever you can afford them', lv: 5 },
  steward:  { name: 'Stewards',          cost: 90, ratio: 1,    max: 1, text: 'Workers move to the fields by themselves before food runs out', lv: 6 },
  lanes:    { name: 'Trade lanes',       cost: 60, ratio: 1.8,  max: Infinity, text: '+20% echoes and essence sent home by settled worlds', lv: 6 },
  crafter:  { name: 'Autocrafters',      cost: 160, ratio: 1,   max: 1, text: 'Crafts can run by themselves when their inputs are nearly full', lv: 7 },
  library:  { name: 'Blueprint library', cost: 200, ratio: 25,  max: 2, fx: { choices: 1 }, lv: 7 },
  thesis:   { name: 'Second thesis',     cost: 500, ratio: 30,  max: 2, text: 'Research one more technology in a tier you already chose from, per landing', lv: 9 },
  s_ferrin: { name: 'Invite the Ferrin', cost: 25,  ratio: 1, max: 1, species: 'ferrin', lv: 3 },
  s_basalt: { name: 'Wake the Basalt',   cost: 80,  ratio: 1, max: 1, species: 'basalt', lv: 5 },
  s_mycel:  { name: 'Culture the Mycel', cost: 250, ratio: 1, max: 1, species: 'mycel', lv: 7 },
  s_lumen:  { name: 'Hail the Lumen',    cost: 700, ratio: 1, max: 1, species: 'lumen', lv: 9 },
};

// ---------------------------------------------------------------- the Conservatory (bought with essences, one per biome)
export const ESSENCES = { verdant: 'Sap', dune: 'Glass', glacial: 'Rime', volcanic: 'Ember', tidal: 'Salt', hollow: 'Ash' };
export const MASTERY = { // endless, one per biome
  verdant: { name: 'Green mastery', fx: { food: 0.12 } }, dune: { name: 'Sand mastery', fx: { ore: 0.12 } },
  glacial: { name: 'Ice mastery', fx: { crystal: 0.12 } }, volcanic: { name: 'Fire mastery', fx: { alloy: 0.08, mach: 0.05 } },
  tidal: { name: 'Tide mastery', fx: { jobs: 0.08 } }, hollow: { name: 'Hollow mastery', fx: { insight: 0.12 } },
};
export const GARDEN = {
  graft:    { name: 'Grafted crops',    cost: { verdant: 6, dune: 4 },      fx: { food: 0.3, eat: -0.1 } },
  kiln:     { name: 'Glass kilns',      cost: { dune: 6, volcanic: 6 },     fx: { alloy: 0.35, craft: 0.2 } },
  icewine:  { name: 'Ice wine',         cost: { glacial: 6, verdant: 8 },   fx: { morale: 6, comfort: 0.3 } },
  harbour:  { name: 'Sky harbour',      cost: { tidal: 8, dune: 8 },        fx: { arrive: 0.35, pop: 1, housing: 2 } },
  choir:    { name: 'Hollow choir',     cost: { hollow: 8, glacial: 8 },    fx: { insight: 0.35, hostile: -10 } },
  forge:    { name: 'Tide forge',       cost: { volcanic: 20, tidal: 20 },  fx: { mach: 0.35, energy: 0.2 } },
  atlas:    { name: 'Living atlas',     cost: { hollow: 25, tidal: 20 },    fx: { survey: 0.5, relicStart: 1 } },
  terrace:  { name: 'Hanging terraces', cost: { verdant: 40, volcanic: 30 },fx: { land: 8, food: 0.25 } },
  prism:    { name: 'Prism lens',       cost: { glacial: 60, dune: 60 },    fx: { all: 0.35 } },
  quiet:    { name: 'Quiet garden',     cost: { verdant: 120, hollow: 120 },fx: { hostile: -20, storm: -0.1 } },
  crown:    { name: 'Ember crown',      cost: { volcanic: 250, glacial: 250, tidal: 200 }, fx: { all: 0.6 } },
  accord:   { name: 'Six-world accord', cost: { verdant: 700, dune: 700, glacial: 700, volcanic: 700, tidal: 700, hollow: 700 }, fx: { all: 1, stab: 0.1 } },
};

// ---------------------------------------------------------------- shards (from leaving a sector)
export const SHARDS = {
  memory:   { name: 'Stellar memory',   cost: 1, ratio: 1.45, max: Infinity, fx: { all: 0.4 }, pow: true },
  chorus:   { name: 'Echo chorus',      cost: 1, ratio: 1.7, max: Infinity, fx: { echo: 0.5 } },
  ancestral:{ name: 'Ancestral plans',  cost: 2, ratio: 3, max: 2, text: 'Begin every landing with one more blueprint draft' },
  creed:    { name: 'Founding creed',   cost: 2, ratio: 3, max: 2, text: 'Begin every landing with one more doctrine draft' },
  rare:     { name: 'Rarer visions',    cost: 2, ratio: 2, max: 3, text: 'Rare and epic doctrines show up more often' },
  statute:  { name: 'Second statute',   cost: 4, ratio: 1, max: 1, text: 'Keep two edicts in force at once' },
  sleep:    { name: 'Long sleep',       cost: 1, ratio: 2, max: 5, text: '+2 hours of gathering while you are away' },
};

// ---------------------------------------------------------------- trials
export const TRIALS = {
  hermit:   { name: 'Hermits',        text: 'Never more than 12 colonists', popMax: 12, reward: { jobs: 0.3 } },
  blind:    { name: 'Blind drafts',   text: 'Drafts are chosen for you', auto: true, reward: { choices: 1 } },
  tempest:  { name: 'Endless storm',  text: 'The storm never stops, at 60% severity', always: true, reward: { storm: -0.15 } },
  hunger:   { name: 'Hunger',         text: 'Colonists eat twice as much', fx: { eat: 1 }, reward: { eat: -0.2 } },
  bare:     { name: 'Bare hands',     text: 'Machines produce 80% less', fx: { mach: -0.8 }, reward: { mach: 0.35 } },
  village:  { name: 'Village life',   text: 'You cannot grow past City', epochMax: 2, reward: { all: 0.25 } },
  hated:    { name: 'Hated',          text: 'The planet starts with 60 hostility', fx: { hostile: 60 }, reward: { hostile: -25 } },
  frugal:   { name: 'Pocket stores',  text: 'Half the storage', fx: { cap: -0.5 }, reward: { cap: 0.5 } },
};

export const CHARTERS = {
  industry: { name: 'Industry', text: 'Doubles what this world adds to every landing' },
  trade:    { name: 'Trade',    text: 'Triples what it sends home' },
  waystation:{ name: 'Waystation', text: 'Linked worlds build strain 10% slower and start with double supplies' },
};

export const MILESTONES = {
  first:    { name: 'Planted flag',     text: 'Settle a world', ok: m => m.stats.wins >= 1 },
  five:     { name: 'Neighbourhood',    text: 'Settle 5 worlds', ok: m => m.stats.wins >= 5 },
  thirty:   { name: 'Diaspora',         text: 'Settle 30 worlds', ok: m => m.stats.wins >= 30 },
  swift:    { name: 'Swift',            text: 'Settle a world in under 8 minutes', ok: (m, r) => r?.won && r.t < 480 },
  blitz:    { name: 'Before breakfast', text: 'Settle a world in under 6 minutes', ok: (m, r) => r?.won && r.t < 360 },
  calm:     { name: 'Serene',           text: 'Settle a world with strain below 4', ok: (m, r) => r?.won && r.strain < 4 },
  close:    { name: 'By a thread',      text: 'Settle a world with strain above 12', ok: (m, r) => r?.won && r.strain > 12 },
  crowd:    { name: 'Standing room',    text: 'Have 50 colonists at once', ok: (m, r) => r?.pop >= 50 },
  hamlet:   { name: 'Hamlet',           text: 'Settle a world with 14 colonists or fewer', ok: (m, r) => r?.won && r.pop <= 14 },
  arcology: { name: 'Arcology',         text: 'Reach the final epoch', ok: (m, r) => r?.epoch >= 4 },
  surveyor: { name: 'Edge to edge',     text: 'Survey 5 sites in one landing', ok: (m, r) => r?.stats.sites >= 5 },
  all6:     { name: 'Collector',        text: 'Hold all six kinds of world in one sector', ok: m => new Set(m.sector.nodes.filter(n => n.won != null).map(n => n.biome)).size >= 6 },
  gate:     { name: 'Beyond',           text: 'Leave a sector through its gate', ok: m => m.sector.n >= 2 },
  depth10:  { name: 'Halfway down',     text: 'Settle a world at depth 10', ok: m => m.maxDepth > 10 },
  trials:   { name: 'Tried and true',   text: 'Complete every trial', ok: m => Object.keys(m.trials).length >= 8 },
  end:      { name: 'Against the stars',text: 'Settle the last gate', ok: m => m.finished },
};
