// All game content lives here as plain data. Effects ("fx") are objects of
// key -> number; the engine sums them per source and the UI turns them into
// text, so a description can never disagree with what the game does.

export const RES = {
  food:    { name: 'Food' },
  ore:     { name: 'Ore' },
  alloy:   { name: 'Alloy' },
  crystal: { name: 'Crystal' },
  insight: { name: 'Insight' },
  comfort: { name: 'Comforts' },
  circuit: { name: 'Circuits' },
};

// use: what one worker consumes per second to make `rate`
export const JOBS = {
  grow:     { name: 'Growers',     res: 'food',    rate: 1.3 },
  drill:    { name: 'Drillers',    res: 'ore',     rate: 1.6 },
  smith:    { name: 'Smiths',      res: 'alloy',   rate: 0.32, use: { ore: 1.3 }, craft: true },
  prospect: { name: 'Prospectors', res: 'crystal', rate: 0.9 },
  study:    { name: 'Scholars',    res: 'insight', rate: 0.8 },
  artisan:  { name: 'Artisans',    res: 'comfort', rate: 0.4, use: { food: 1 }, craft: true },
  engineer: { name: 'Engineers',   res: 'circuit', rate: 0.14, use: { crystal: 0.5, alloy: 0.12 }, craft: true },
};

// Keys summed as flat numbers. Every other key is a percentage.
export const FLAT = new Set(['morale', 'housing', 'pop', 'land', 'picks', 'offers', 'creeds', 'rerolls']);
// [label, higher is better]
export const FX_TEXT = {
  all: ['all production', 1], jobs: ['worker output', 1], mach: ['machine output', 1], craft: ['output of smiths, artisans and engineers', 1],
  food: ['food', 1], ore: ['ore', 1], crystal: ['crystal', 1], alloy: ['alloy', 1], comfort: ['comforts', 1], circuit: ['circuits', 1], insight: ['insight', 1],
  energy: ['energy supply', 1], euse: ['energy use', 0], solar: ['solar power', 1], wind: ['wind power', 1],
  supply: ['starting supplies', 1], cost: ['building costs', 0], eat: ['food eaten', 0], arrive: ['arrival speed', 1],
  storm: ['storm severity', 0], techcost: ['research costs', 0], demand: ['demands', 0], echo: ['echoes earned', 1], recharge: ['command recharge time', 0],
  morale: ['morale', 1], housing: ['housing', 1], pop: ['starting colonists', 1], land: ['land', 1], threat: ['threat growth', 0],
  picks: ['blueprint pick', 1], offers: ['blueprints to choose from', 1], creeds: ['doctrine pick', 1], rerolls: ['reroll', 1],
};

// ---------------------------------------------------------------- buildings
// lv: renown level that adds it to the pool. ess: always available once unlocked.
// e: energy (+ supply, - use), src: energy source, make/use: per second
export const BUILDINGS = {
  hab:      { name: 'Habitat',       ess: 1, lv: 1, group: 'Colony',   cost: { ore: 24 }, ratio: 1.17, fx: { housing: 4 } },
  farm:     { name: 'Hydro bay',     ess: 1, lv: 1, group: 'Raw',      cost: { ore: 22 }, ratio: 1.18, make: { food: 1 }, fx: { food: 0.08 } },
  rig:      { name: 'Drill rig',     ess: 1, lv: 1, group: 'Raw',      cost: { ore: 28 }, ratio: 1.19, fx: { ore: 0.2 } },
  smelter:  { name: 'Smelter',       ess: 1, lv: 1, group: 'Industry', cost: { ore: 40 }, ratio: 1.2, e: -2, use: { ore: 1.2 }, make: { alloy: 0.22 }, fx: { alloy: 0.08 } },
  commons:  { name: 'Commons',       ess: 1, lv: 1, group: 'Colony',   cost: { ore: 30, alloy: 3 }, ratio: 1.28, fx: { morale: 5 } },
  solar:    { name: 'Solar array',   ess: 1, lv: 3, group: 'Power',    cost: { ore: 26 }, ratio: 1.17, e: 4, src: 'solar' },
  resonator:{ name: 'Resonator',     ess: 1, lv: 3, group: 'Raw',      cost: { ore: 34, alloy: 2 }, ratio: 1.2, fx: { crystal: 0.22 } },
  lab:      { name: 'Laboratory',    ess: 1, lv: 4, group: 'Knowledge',cost: { ore: 32, crystal: 8 }, ratio: 1.22, e: -1, make: { insight: 0.3 }, fx: { insight: 0.15 } },

  // Blueprints: only from the hand you are dealt before a landing
  fungal:   { name: 'Fungal vault',  lv: 1, group: 'Raw', cost: { ore: 34, alloy: 2 }, ratio: 1.18, make: { food: 2.6 }, sealed: true, note: 'Untouched by storms.' },
  strip:    { name: 'Strip mine',    lv: 1, group: 'Raw', cost: { ore: 48, alloy: 3 }, ratio: 1.22, fx: { ore: 0.45, morale: -3 } },
  borer:    { name: 'Deep borer',    lv: 1, group: 'Raw', cost: { ore: 50, alloy: 2 }, ratio: 1.19, e: -2, make: { ore: 2.6 } },
  longhouse:{ name: 'Longhouse',     lv: 1, group: 'Colony', cost: { ore: 48, alloy: 2 }, ratio: 1.19, fx: { housing: 8, arrive: 0.08 } },
  foundry:  { name: 'Alloy foundry', lv: 1, group: 'Industry', cost: { ore: 55, alloy: 4 }, ratio: 1.25, fx: { alloy: 0.32 } },
  monument: { name: 'Monument',      lv: 1, group: 'Stability', cost: { ore: 90, alloy: 8 }, ratio: 1.45, fx: { demand: -0.05, morale: 3 } },
  cannery:  { name: 'Cannery',       lv: 1, group: 'Colony', cost: { ore: 32 }, ratio: 1.28, fx: { eat: -0.08, morale: 1 } },
  beacon:   { name: 'Landing beacon',lv: 1, group: 'Colony', cost: { ore: 36 }, ratio: 1.3, fx: { arrive: 0.3 } },
  recycler: { name: 'Recycler',      lv: 2, group: 'Industry', cost: { ore: 50, alloy: 4 }, ratio: 1.4, fx: { cost: -0.05 } },
  barracks: { name: 'Work camp',     lv: 2, group: 'Colony', cost: { ore: 40 }, ratio: 1.26, fx: { jobs: 0.14, morale: -2 } },
  wind:     { name: 'Wind spire',    lv: 3, group: 'Power', cost: { ore: 28, alloy: 1 }, ratio: 1.17, e: 4, src: 'wind', note: 'Triple output during storms.' },
  geo:      { name: 'Magma tap',     lv: 3, group: 'Power', cost: { ore: 50, alloy: 4 }, ratio: 1.22, e: 11, src: 'geo', needs: 'geo' },
  siphon:   { name: 'Crystal siphon',lv: 3, group: 'Raw', cost: { ore: 40, alloy: 3 }, ratio: 1.2, e: -2, make: { crystal: 1.2 } },
  algae:    { name: 'Algae stacks',  lv: 3, group: 'Raw', cost: { ore: 30, crystal: 8 }, ratio: 1.19, e: -1, use: { crystal: 0.25 }, make: { food: 4.5 } },
  arc:      { name: 'Arc furnace',   lv: 3, group: 'Industry', cost: { ore: 65, crystal: 12 }, ratio: 1.22, e: -5, use: { ore: 2.4 }, make: { alloy: 0.65 } },
  dome:     { name: 'Garden dome',   lv: 4, group: 'Raw', cost: { ore: 40, crystal: 8 }, ratio: 1.24, fx: { food: 0.14, morale: 3 } },
  observatory:{ name: 'Observatory', lv: 4, group: 'Knowledge', cost: { ore: 42, crystal: 14 }, ratio: 1.25, e: -2, fx: { insight: 0.38 } },
  archive:  { name: 'Archive',       lv: 4, group: 'Knowledge', cost: { ore: 44, crystal: 10 }, ratio: 1.26, make: { insight: 0.9 }, fx: { techcost: -0.03 } },
  capacitor:{ name: 'Capacitor bank',lv: 4, group: 'Power', cost: { ore: 36, crystal: 10 }, ratio: 1.26, fx: { energy: 0.16 } },
  still:    { name: 'Distillery',    lv: 5, group: 'Colony', cost: { ore: 34, crystal: 5 }, ratio: 1.22, use: { food: 0.9 }, make: { comfort: 0.3 }, fx: { morale: 1 } },
  theatre:  { name: 'Theatre',       lv: 5, group: 'Colony', cost: { ore: 50, comfort: 4 }, ratio: 1.28, e: -2, fx: { morale: 9 } },
  loom:     { name: 'Loom house',    lv: 5, group: 'Colony', cost: { ore: 38, alloy: 2 }, ratio: 1.22, e: -1, use: { crystal: 0.2 }, make: { comfort: 0.36 } },
  clinic:   { name: 'Clinic',        lv: 6, group: 'Colony', cost: { ore: 44, comfort: 3 }, ratio: 1.28, fx: { morale: 3, arrive: 0.12 } },
  pylon:    { name: 'Shield pylon',  lv: 6, group: 'Stability', cost: { alloy: 6, crystal: 12 }, ratio: 1.28, e: -2, fx: { storm: -0.14 } },
  bioreactor:{ name: 'Bioreactor',   lv: 6, group: 'Power', cost: { ore: 44, alloy: 3 }, ratio: 1.19, e: 8, use: { food: 1.2 } },
  assembler:{ name: 'Assembler',     lv: 7, group: 'Industry', cost: { ore: 50, alloy: 5 }, ratio: 1.22, e: -3, use: { crystal: 0.6, alloy: 0.12 }, make: { circuit: 0.17 } },
  chipworks:{ name: 'Chipworks',     lv: 7, group: 'Industry', cost: { ore: 60, alloy: 7 }, ratio: 1.25, use: { alloy: 0.25 }, make: { circuit: 0.1 }, fx: { craft: 0.1 } },
  stabilizer:{ name: 'Stabilizer',   lv: 7, group: 'Stability', cost: { alloy: 16, circuit: 3 }, ratio: 1.4, e: -3, fx: { demand: -0.08 } },
  mirror:   { name: 'Sun mirror',    lv: 8, group: 'Power', cost: { alloy: 5, crystal: 10 }, ratio: 1.26, fx: { solar: 0.32 } },
  academy:  { name: 'Academy',       lv: 8, group: 'Knowledge', cost: { ore: 55, crystal: 14 }, ratio: 1.26, fx: { jobs: 0.12, insight: 0.12 } },
  catcher:  { name: 'Storm catcher', lv: 9, group: 'Power', cost: { ore: 50, alloy: 4 }, ratio: 1.22, e: 3, src: 'storm', fx: { insight: 0.05 }, note: 'Six times the output during storms.' },
  vats:     { name: 'Cloning vats',  lv: 9, group: 'Colony', cost: { crystal: 16, alloy: 5 }, ratio: 1.3, e: -3, fx: { arrive: 0.45, housing: 3 } },
  spaceport:{ name: 'Spaceport',     lv: 10, group: 'Colony', cost: { ore: 80, alloy: 9 }, ratio: 1.3, e: -3, fx: { arrive: 0.25, all: 0.04 } },
  fission:  { name: 'Fission pile',  lv: 11, group: 'Power', cost: { ore: 60, alloy: 7 }, ratio: 1.25, e: 26, use: { crystal: 0.35 }, fx: { morale: -2 } },
  exchange: { name: 'Exchange',      lv: 12, group: 'Industry', cost: { alloy: 10, comfort: 5 }, ratio: 1.32, fx: { all: 0.07 } },
  nanoforge:{ name: 'Nanoforge',     lv: 13, group: 'Industry', cost: { alloy: 14, circuit: 3 }, ratio: 1.28, e: -4, fx: { mach: 0.16 } },
  ring:     { name: 'Orbital ring',  lv: 15, group: 'Colony', cost: { alloy: 28, circuit: 4 }, ratio: 1.45, e: -3, fx: { land: 6, all: 0.05 } },
  engine:   { name: 'Terraform engine', lv: 16, group: 'Stability', cost: { alloy: 40, circuit: 9 }, ratio: 1.45, e: -8, fx: { demand: -0.14 } },
};

// Settlement epochs: each one doubles everything the colony makes
export const EPOCHS = [
  { name: 'Camp' },
  { name: 'Town',       cost: { ore: 160, alloy: 12 } },
  { name: 'City',       cost: { ore: 900, alloy: 90 } },
  { name: 'Metropolis', cost: { ore: 5000, alloy: 600 } },
  { name: 'Arcology',   cost: { ore: 28000, alloy: 4000 } },
];

// ---------------------------------------------------------------- research
// Pick one technology per tier before landing; scholars unlock them in order. lv: renown that opens the tier.
export const TECHS = [
  { cost: 40, lv: 4, picks: {
    rotation:  { name: 'Crop rotation',    fx: { food: 0.5 } },
    bits:      { name: 'Alloy drill bits', fx: { ore: 0.45 } },
    tuning:    { name: 'Crystal tuning',   fx: { crystal: 0.6 } } } },
  { cost: 160, lv: 4, picks: {
    kitchens:  { name: 'Field kitchens',   fx: { eat: -0.35, morale: 4 } },
    metallurgy:{ name: 'Metallurgy',       fx: { alloy: 0.6 } },
    grid:      { name: 'Smart grid',       fx: { energy: 0.6 } } } },
  { cost: 600, lv: 6, picks: {
    charter:   { name: 'Civic charter',    fx: { morale: 15 } },
    drills:    { name: 'Storm drills',     fx: { storm: -0.5 } },
    modular:   { name: 'Modular building', fx: { cost: -0.2, land: 6 } } } },
  { cost: 2400, lv: 8, picks: {
    robotics:  { name: 'Robotics',         fx: { mach: 0.8 } },
    guilds:    { name: 'Craft guilds',     fx: { jobs: 0.5 } },
    microfab:  { name: 'Microfabrication', fx: { circuit: 0.8, craft: 0.5 } } } },
  { cost: 10000, lv: 11, picks: {
    climate:   { name: 'Climate lattice',  fx: { demand: -0.2 } },
    influx:    { name: 'Open skies',       fx: { arrive: 1, housing: 12 } },
    whisper:   { name: 'Planet whispering',fx: { all: 0.4 } } } },
  { cost: 45000, lv: 14, picks: {
    network:   { name: 'Planetary network',fx: { all: 0.8 } },
    symbiosis: { name: 'Symbiosis',        fx: { morale: 20, all: 0.45 } },
    fold:      { name: 'Folded space',     fx: { land: 20, cost: -0.3 } } } },
];

export const EDICTS = {
  rationing: { name: 'Rationing',       fx: { eat: -0.35, morale: -7 } },
  overdrive: { name: 'Overdrive',       fx: { mach: 0.45, euse: 0.3 } },
  levy:      { name: 'Emergency levy',  fx: { all: 0.22, morale: -10 } },
  borders:   { name: 'Open borders',    fx: { arrive: 0.8, eat: 0.15 } },
  lectures:  { name: 'Public lectures', fx: { insight: 0.7, ore: -0.15 } },
  holidays:  { name: 'More holidays',   fx: { morale: 14, jobs: -0.1 } },
  shelters:  { name: 'Storm shelters',  fx: { storm: -0.4, cost: 0.1 } },
};

// The few things you juggle during a run. dur and cool in seconds.
export const COMMANDS = {
  rally:    { name: 'Rally',       lv: 1, dur: 10, cool: 32, fx: { jobs: 1 }, text: 'Double worker output' },
  brace:    { name: 'Brace',       lv: 1, dur: 14, cool: 45, fx: { storm: -0.75 }, text: 'Storms lose 75% of their force' },
  drop:     { name: 'Supply drop', lv: 3, dur: 0,  cool: 40, text: 'Gain 8 seconds of everything at once' },
  shuttles: { name: 'Shuttles',    lv: 6, dur: 0,  cool: 45, text: 'Fill half of the free beds now' },
};

// ---------------------------------------------------------------- worlds
// storm fx are multiplied by the storm's severity
export const BIOMES = {
  verdant: { name: 'Verdant',  blurb: 'Food grows by itself. So does everything else.',
    fx: { food: 0.35, ore: -0.15, crystal: -0.15 }, solar: 1, wind: 1, geo: 0, wants: ['food', 'comfort'],
    storm: { name: 'Spore bloom', fx: { morale: -25, jobs: -0.3, food: 0.25 } },
    legacy: { food: 0.12, eat: -0.04 }, pal: { bg: '#10231c', panel: '#183128', line: '#2b4a3d', acc: '#b7e36a', land: ['#1d4d3a', '#3f8a4e', '#a9c95b'], sea: '#123f52', sky: '#8fe3b0' } },
  dune: { name: 'Dune', blurb: 'Fierce sun, rich ore, and nothing to eat.',
    fx: { food: -0.3, ore: 0.25, crystal: 0.1 }, solar: 1.5, wind: 1.2, geo: 0, wants: ['ore', 'alloy'],
    storm: { name: 'Sandblast', fx: { solar: -0.8, ore: -0.5, euse: 0.2 } },
    legacy: { ore: 0.12, energy: 0.06 }, pal: { bg: '#2b1610', panel: '#3a2018', line: '#5a3527', acc: '#ffb45e', land: ['#7a3b22', '#c0703a', '#ecb878'], sea: '#54261b', sky: '#ffc48a' } },
  glacial: { name: 'Glacial', blurb: 'Crystal in every cliff. The cold eats power.',
    fx: { food: -0.2, crystal: 0.45, euse: 0.15 }, solar: 0.7, wind: 1.3, geo: 0.6, wants: ['crystal', 'circuit'],
    storm: { name: 'Whiteout', fx: { food: -0.8, euse: 0.5 } },
    legacy: { crystal: 0.12, storm: -0.03 }, pal: { bg: '#0e2a33', panel: '#163742', line: '#2a525f', acc: '#9fe8f2', land: ['#5d8fa3', '#a9d0db', '#f2fbfc'], sea: '#1c4a60', sky: '#c8f4ff' } },
  volcanic: { name: 'Volcanic', blurb: 'The ground is a forge. It also explodes.',
    fx: { food: -0.25, ore: 0.4 }, solar: 0.6, wind: 0.8, geo: 1.4, wants: ['alloy', 'ore'],
    storm: { name: 'Eruption', fx: { all: -0.35, cost: 0.3 } },
    legacy: { alloy: 0.12, mach: 0.05 }, pal: { bg: '#26100f', panel: '#351918', line: '#5a2c28', acc: '#ff7f50', land: ['#2a1a1c', '#54302e', '#8a4636'], sea: '#d9481c', sky: '#ff9a6b' } },
  tidal: { name: 'Tidal', blurb: 'One long shoreline. Everybody wants to live here.',
    fx: { food: 0.2, ore: -0.25, arrive: 0.4, morale: 5 }, solar: 0.9, wind: 1.6, geo: 0.4, wants: ['comfort', 'food'],
    storm: { name: 'Storm surge', fx: { jobs: -0.55 } },
    legacy: { arrive: 0.1, housing: 1, morale: 1 }, pal: { bg: '#0b2436', panel: '#123247', line: '#24506b', acc: '#ffd9a0', land: ['#c9a56b', '#5d9a68', '#e9dcae'], sea: '#1b6a94', sky: '#9fd8ff' } },
  hollow: { name: 'Hollow', blurb: 'Someone mined this world out, and left notes.',
    fx: { food: -0.2, insight: 0.4, alloy: 0.1 }, solar: 1.1, wind: 0.4, geo: 0.8, wants: ['insight', 'circuit'],
    storm: { name: 'Solar flare', fx: { energy: -0.6, insight: 0.6, morale: -20 } },
    legacy: { insight: 0.12, all: 0.02 }, pal: { bg: '#231a2e', panel: '#30243e', line: '#4c3b60', acc: '#f0b8d8', land: ['#4b3a63', '#8a6a98', '#d9b3c9'], sea: '#1d1428', sky: '#dcb8f5' } },
};

// w: danger. Positive raises the reward, negative lowers it.
export const TRAITS = {
  thin:     { name: 'Thin air',         w: 0.12, fx: { arrive: -0.3 } },
  gravity:  { name: 'High gravity',     w: 0.15, fx: { cost: 0.18 } },
  restless: { name: 'Restless core',    w: 0.15, fx: { threat: 0.08 } },
  dusk:     { name: 'Endless dusk',     w: 0.1,  fx: { solar: -0.4 } },
  violent:  { name: 'Violent weather',  w: 0.15, fx: { storm: 0.4 } },
  bleak:    { name: 'Bleak vistas',     w: 0.12, fx: { morale: -9 } },
  hungry:   { name: 'Poor soil',        w: 0.12, fx: { food: -0.25 } },
  fauna:    { name: 'Hostile fauna',    w: 0.1,  fx: { jobs: -0.08, land: -4 } },
  rust:     { name: 'Corrosive rain',   w: 0.12, fx: { mach: -0.2 } },
  ruins:    { name: 'Precursor ruins',  w: 0.05, fx: { insight: 0.25, land: -3 } },
  veins:    { name: 'Rich veins',       w: 0,    fx: { ore: 0.25, crystal: 0.2 } },
  springs:  { name: 'Hot springs',      w: 0,    fx: { morale: 8 }, geo: 0.6 },
  quiet:    { name: 'Quiet skies',      w: -0.08, fx: { storm: -0.35 } },
  trade:    { name: 'Old trade beacon', w: 0,    fx: { arrive: 0.3, pop: 1 } },
};

export const SPECIES = {
  terran:  { name: 'Terrans', blurb: 'Adaptable, stubborn, good company.', fx: { jobs: 0.1, morale: 4 } },
  ferrin:  { name: 'Ferrin',  blurb: 'Small, whiskered and nosy. Will not work without treats.', fx: { craft: 0.35, comfort: 0.3, eat: 0.15, arrive: 0.2 } },
  basalt:  { name: 'Basalt',  blurb: 'Living stone. Slow to think, slow to starve.', fx: { ore: 0.35, eat: -0.4, insight: -0.25, arrive: -0.15, storm: -0.2 } },
  lumen:   { name: 'Lumen',   blurb: 'Beings of light. They drink current instead of eating.', fx: { insight: 0.35, crystal: 0.2, eat: -1 }, drain: 0.25 },
  mycel:   { name: 'Mycel',   blurb: 'A crowd that is one mind. Storms make it sing.', fx: { arrive: 0.6, housing: 5, storm: -0.4, morale: -10 } },
};

export const CARGO = {
  tools:    { name: 'Tool crates',  give: { ore: 90 } },
  seed:     { name: 'Seed stock',   give: { food: 110 } },
  plates:   { name: 'Alloy plates', give: { alloy: 14 } },
  prism:    { name: 'Prism case',   give: { crystal: 40 } },
  archive:  { name: 'Archive slab', give: { insight: 60 } },
  crowd:    { name: 'Volunteers',   fx: { pop: 3, housing: 3 } },
  luxuries: { name: 'Luxuries',     give: { comfort: 22 } },
};

// ---------------------------------------------------------------- doctrines
// fx may be a function of (run, derived stats of the previous tick)
export const PERKS = {
  overtime:  { name: 'Overtime',         r: 1, fx: { all: 0.18, morale: -7 } },
  seedbank:  { name: 'Seed bank',        r: 1, fx: { food: 0.4 } },
  veins:     { name: 'Deep veins',       r: 1, fx: { ore: 0.35 } },
  kitchens:  { name: 'Open kitchens',    r: 1, fx: { eat: -0.25, morale: 4 } },
  prefab:    { name: 'Prefabrication',   r: 1, fx: { cost: -0.12 } },
  lullaby:   { name: 'Lullabies',        r: 1, fx: { morale: 11 } },
  welcome:   { name: 'Open door',        r: 1, fx: { arrive: 0.45, housing: 3 } },
  smiths:    { name: 'Smith guild',      r: 1, fx: { alloy: 0.45 } },
  terraces:  { name: 'Terraces',         r: 1, lv: 2, fx: { land: 8, food: 0.1 } },
  prisms:    { name: 'Prism cutters',    r: 1, lv: 3, fx: { crystal: 0.45 } },
  chasers:   { name: 'Storm chasers',    r: 2, text: '+80% worker output during storms', fx: s => (s.storming ? { jobs: 0.8 } : {}) },
  tight:     { name: 'Tight-knit',       r: 2, text: '+35% all production while you have 16 colonists or fewer', fx: s => (s.pop <= 16 ? { all: 0.35 } : {}) },
  drummers:  { name: 'Drummers',         r: 2, lv: 2, fx: { recharge: -0.35 } },
  special:   { name: 'Specialists',      r: 2, lv: 2, text: '+40% to whatever your most crowded job makes', fx: (s, d, J) => { let m = null, n = 0; for (const j in s.jobs) if (s.jobs[j] > n) { n = s.jobs[j]; m = j; } return m ? { [J[m].res]: 0.4 } : {}; } },
  overgrid:  { name: 'Overgrid',         r: 2, lv: 4, text: '+1% all production per spare energy, up to 35%', fx: (s, d) => ({ all: Math.min(0.35, Math.max(0, d.eSupply - d.eUse) * 0.01) }) },
  darkgrid:  { name: 'Dark grid',        r: 2, lv: 4, text: 'Unpowered buildings still work at 65%', fx: {} },
  metropolis:{ name: 'Metropolis',       r: 2, lv: 4, text: '+0.8% all production per colonist', fx: s => ({ all: s.pop * 0.008 }) },
  ascetic:   { name: 'Ascetics',         r: 2, lv: 5, text: '+18 morale while no comforts are in store', fx: s => (s.res.comfort < 1 ? { morale: 18 } : {}) },
  festival:  { name: 'Festival calendar',r: 2, lv: 6, text: '+28% all production while comforts are supplied', fx: s => (s.comforted ? { all: 0.28 } : {}) },
  machinist: { name: 'Machine rites',    r: 2, lv: 5, fx: { mach: 0.5 } },
  scholars:  { name: 'Night school',     r: 2, lv: 7, text: '+8% all production per technology known', fx: s => ({ all: s.techs.length * 0.08 }) },
  patience:  { name: 'Patience',         r: 2, lv: 3, fx: { threat: -0.1 } },
  humble:    { name: 'Humble hopes',     r: 2, lv: 6, fx: { demand: -0.15 } },
  monolith:  { name: 'Monoculture',      r: 3, lv: 3, text: '+3% all production per copy of your most common building', fx: s => ({ all: 0.03 * Math.max(0, ...Object.values(s.b)) }) },
  polymath:  { name: 'Polymaths',        r: 3, lv: 8, text: '+4% all production per different kind of building', fx: s => ({ all: 0.04 * Object.keys(s.b).filter(k => s.b[k]).length }) },
  singing:   { name: 'Singing storms',   r: 3, lv: 7, text: 'Storms are 40% weaker, and everything makes 40% more while they last', fx: s => (s.storming ? { storm: -0.4, all: 0.4 } : { storm: -0.4 }) },
  perpetual: { name: 'Perpetual engine', r: 3, lv: 9, fx: { energy: 0.7, euse: -0.25 } },
  golden:    { name: 'Golden age',       r: 3, lv: 6, text: '+35% all production while morale is 70 or more', fx: s => (s.morale >= 70 ? { all: 0.35 } : {}) },
  hourglass: { name: 'Last light',       r: 3, lv: 10, text: '+80% all production while threat is above 65', fx: s => (s.threat > 65 ? { all: 0.8 } : {}) },
  snowball:  { name: 'Snowball',         r: 3, lv: 5, text: '+0.25% all production for every second that passes', fx: s => ({ all: s.t * 0.0025 }) },
};

// ---------------------------------------------------------------- encounters
// Settled before the run. cost/give: supplies (scaled by world). fx lasts the whole landing.
// draft: one extra blueprint ('picks') or doctrine ('creeds') pick.
export const EVENTS = {
  drifters: { name: 'Drifters in orbit', text: 'A ship with no flag asks for a place to land. They look hungry.', choices: [
    { label: 'Take them all in', cost: { food: 40 }, fx: { pop: 4, housing: 2 } },
    { label: 'Trade with them', cost: { food: 25 }, give: { alloy: 10 } },
    { label: 'Stay silent', fx: { morale: -3 }, give: { ore: 15 } } ] },
  merchant: { name: 'Merchant prince', text: 'He sells blueprints, compliments and an overpriced tea.', choices: [
    { label: 'Buy a blueprint', cost: { ore: 55 }, fx: { picks: 1 } },
    { label: 'Buy the tea', cost: { ore: 30 }, fx: { morale: 7 } },
    { label: 'Sell him scrap', give: { ore: 40 }, fx: { mach: -0.08 } } ] },
  vault: { name: 'Buried vault', text: 'Sealed, humming, and right under the landing pad. Awkward.', choices: [
    { label: 'Read what is inside', cost: { alloy: 5 }, fx: { creeds: 1 } },
    { label: 'Melt it down', give: { alloy: 14 } },
    { label: 'Build around it', fx: { land: -4, morale: 8 } } ] },
  quake: { name: 'Ground tremors', text: 'The survey stakes have all moved a metre to the left.', choices: [
    { label: 'Brace everything', cost: { ore: 45 }, fx: { storm: -0.3 } },
    { label: 'Settle the safe side', fx: { land: -6, cost: -0.08 } },
    { label: 'Mine the cracks', fx: { ore: 0.25, storm: 0.3 } } ] },
  strike: { name: 'Work stoppage', text: 'The crew wants shorter shifts, and says so before landing.', choices: [
    { label: 'Agree', fx: { jobs: -0.1, morale: 12 } },
    { label: 'Pay a bonus', cost: { ore: 35, food: 25 }, fx: { jobs: 0.12 } },
    { label: 'Hold firm', fx: { jobs: 0.15, morale: -10 } } ] },
  cartographer: { name: 'The cartographer', text: 'She insists you are about to land facing the wrong way.', choices: [
    { label: 'Follow her maps', cost: { food: 25 }, fx: { land: 8 } },
    { label: 'Wait for better light', fx: { threat: 0.08, all: 0.12 } },
    { label: 'Land now', fx: { threat: -0.07 } } ] },
  stowaway: { name: 'Stowaway engineer', text: 'Found asleep in a coolant duct, holding a very good drawing.', choices: [
    { label: 'Build the drawing', cost: { ore: 40 }, fx: { mach: 0.25 } },
    { label: 'Hire the engineer', fx: { pop: 1, craft: 0.2 } },
    { label: 'Hand out shovels', fx: { cost: -0.06 } } ] },
  fever: { name: 'Landing fever', text: 'It is mild and spreads quickly.', choices: [
    { label: 'Quarantine', fx: { arrive: -0.2, morale: 5 } },
    { label: 'Brew a cure', cost: { food: 45 }, fx: { jobs: 0.08 } },
    { label: 'Ignore it', fx: { pop: -1, arrive: 0.2 } } ] },
  bloom: { name: 'Glowing bloom', biome: 'verdant', text: 'The forest has flowered overnight, straight across the drill site.', choices: [
    { label: 'Harvest it', give: { food: 120 } }, { label: 'Burn it back', fx: { ore: 0.35, food: -0.15 } }, { label: 'Leave it standing', fx: { morale: 10, land: -3 } } ] },
  oasis: { name: 'Hidden oasis', biome: 'dune', text: 'Water. Actual water. The scouts are already swimming in it.', choices: [
    { label: 'Plant around it', fx: { food: 0.45 } }, { label: 'Build a resort', cost: { ore: 40 }, fx: { morale: 12, arrive: 0.2 } }, { label: 'Sell water rights', give: { alloy: 16 } } ] },
  thaw: { name: 'Something in the ice', biome: 'glacial', text: 'The drill camera shows an eye. It might be a very old lens.', choices: [
    { label: 'Thaw it', fx: { threat: 0.08, creeds: 1 } }, { label: 'Mine around it', fx: { ore: 0.3 } }, { label: 'Seal the shaft', cost: { ore: 25 }, fx: { storm: -0.25 } } ] },
  lava: { name: 'Lava at the gate', biome: 'volcanic', text: 'It is moving slowly, and in our direction.', choices: [
    { label: 'Dig a channel', cost: { ore: 45 }, fx: { alloy: 0.4 } }, { label: 'Move the fence', fx: { land: -5, cost: -0.1 } }, { label: 'Farm the warm soil', fx: { food: 0.35, storm: 0.2 } } ] },
  whale: { name: 'The leviathan', biome: 'tidal', text: 'Something the size of a town has parked itself in the harbour.', choices: [
    { label: 'Feed it', cost: { food: 50 }, fx: { demand: -0.1 } }, { label: 'Ride its wake', fx: { arrive: 0.5, morale: -4 } }, { label: 'Ring the bells', fx: { morale: 8 } } ] },
  voices: { name: 'Voices below', biome: 'hollow', text: 'The empty tunnels are repeating things we have not said yet.', choices: [
    { label: 'Write it all down', fx: { creeds: 1, morale: -8 } }, { label: 'Sing back', fx: { morale: 9 } }, { label: 'Fill the tunnels', cost: { ore: 40 }, fx: { land: 8 } } ] },
};

// ---------------------------------------------------------------- demands
// What a world asks for. Amounts count everything made during the run, spent or not.
export const DEMANDS = {
  food:    { res: 'food',    base: 15000 },
  ore:     { res: 'ore',     base: 80000 },
  alloy:   { res: 'alloy',   base: 4200 },
  crystal: { res: 'crystal', base: 14000 },
  insight: { res: 'insight', base: 7000 },
  comfort: { res: 'comfort', base: 4000 },
  circuit: { res: 'circuit', base: 420 },
  pop:     { fixed: 1, base: 46 },
  morale:  { fixed: 1, base: 100, at: 65 },
  build:   { fixed: 1, base: 48 },
  epoch:   { fixed: 1, base: 2 },
};

// ---------------------------------------------------------------- depth
// Every depth keeps the rules of the ones above it.
export const DEPTHS = [
  { name: 'Surface' },
  { name: 'Rough weather',    text: 'Storms are 25% stronger', fx: { storm: 0.25 } },
  { name: 'Hard ground',      text: 'Buildings cost 15% more', fx: { cost: 0.15 } },
  { name: 'One more thing',   text: 'Worlds make a fourth demand', demands: 1 },
  { name: 'Second breakfast', text: 'Colonists eat 25% more', fx: { eat: 0.25 } },
  { name: 'Corrosion',        text: 'Every storm that passes takes 12% off machine output', corrosion: 0.12 },
  { name: 'Short notice',     text: 'Threat grows 7% faster', fx: { threat: 0.07 } },
  { name: 'Thin crews',       text: 'Colonists arrive 20% slower', fx: { arrive: -0.2 } },
  { name: 'Cramped',          text: '6 less land', fx: { land: -6 } },
  { name: 'Slim catalogue',   text: 'One blueprint fewer to choose from', fx: { offers: -1 } },
  { name: 'Homesick',         text: 'Morale is 7 lower', fx: { morale: -7 } },
  { name: 'Grid tax',         text: 'Buildings use 25% more energy', fx: { euse: 0.25 } },
  { name: 'Third storm',      text: 'A third storm hits near the end', storms: 1 },
  { name: 'Slow answers',     text: 'Commands recharge 30% slower', fx: { recharge: 0.3 } },
  { name: 'Empty hold',       text: '25% fewer starting supplies', fx: { supply: -0.25 } },
  { name: 'Heavy ground',     text: 'Buildings cost 15% more again', fx: { cost: 0.15 } },
  { name: 'And another',      text: 'Worlds make a fifth demand', demands: 1 },
  { name: 'Lost plans',       text: 'One blueprint pick fewer', fx: { picks: -1 } },
  { name: 'Long storms',      text: 'Storms last 40% longer', stormLen: 0.4 },
  { name: 'Shorter notice',   text: 'Threat grows 7% faster again', fx: { threat: 0.07 } },
  { name: 'Against the stars',text: 'Demands are 25% higher', fx: { demand: 0.25 } },
];
export const MAX_DEPTH = DEPTHS.length - 1;
export const DEPTHS_PER_SECTOR = 4;

// ---------------------------------------------------------------- renown (opens systems)
export const SYSTEMS = {
  2:  ['encounter', 'Encounters', 'Something is waiting on every world. You decide how to handle it before the run starts.'],
  3:  ['power', 'Crystal and power', 'A new raw resource, and machines that need energy to run.'],
  4:  ['research', 'Research', 'Plan one technology per tier. Scholars unlock them in order during the run.'],
  5:  ['comfort', 'Comforts', 'Artisans turn food into comforts. A supplied colony is a happier one.'],
  6:  ['edicts', 'Laws', 'Every colony may pass one law before landing. Each has a price.'],
  7:  ['circuit', 'Circuits', 'Engineers build circuits from crystal and alloy, for the strongest machines.'],
  10: ['trials', 'Trials', 'Land under a harsh rule once, and keep its reward for good.'],
};
export const PICKS = lv => 2 + (lv >= 3) + (lv >= 5) + (lv >= 8) + (lv >= 11) + (lv >= 14); // blueprints per landing
export const CREEDS = lv => 1 + (lv >= 6) + (lv >= 12);                                      // doctrines per landing

// ---------------------------------------------------------------- the Ark (bought with echoes)
// pow: levels multiply instead of adding up
export const ARK = {
  crews:    { name: 'Veteran crews',     cost: 10, ratio: 1.42, max: Infinity, fx: { all: 0.1 }, pow: true },
  hold:     { name: 'Deep holds',        cost: 8,  ratio: 1.7,  max: 12, fx: { supply: 0.2 } },
  berths:   { name: 'Extra berths',      cost: 14, ratio: 2.4,  max: 6, fx: { pop: 1, housing: 2 } },
  second:   { name: 'Second opinions',   cost: 10, ratio: 3.2,  max: 4, fx: { rerolls: 1 } },
  tools:    { name: 'Better tools',      cost: 16, ratio: 1.8,  max: 12, fx: { jobs: 0.06 } },
  oracle:   { name: 'Long-range forecast', cost: 30, ratio: 12, max: 2, text: 'The planning forecast looks further: to the second storm, then to the end' },
  almanac:  { name: 'Storm almanac',     cost: 22, ratio: 2.2,  max: 8, fx: { storm: -0.05 }, lv: 2 },
  envoys:   { name: 'Envoys',            cost: 40, ratio: 2.6,  max: 6, fx: { demand: -0.03 }, lv: 3 },
  drums:    { name: 'War drums',         cost: 35, ratio: 2.6,  max: 5, fx: { recharge: -0.07 }, lv: 3 },
  cargo:    { name: 'Second cargo bay',  cost: 40, ratio: 10,   max: 2, text: 'Pack one more cargo crate on every landing', lv: 4 },
  clock:    { name: 'Overclock',         cost: 400, ratio: 50,  max: 2, text: 'Unlock a faster game speed: 1.5x, then 2x', lv: 4 },
  automata: { name: 'Automata',          cost: 50, ratio: 1.9,  max: 12, fx: { mach: 0.07 }, lv: 5 },
  lanes:    { name: 'Trade lanes',       cost: 60, ratio: 1.8,  max: Infinity, text: '+20% echoes and essence sent home by settled worlds', lv: 6 },
  library:  { name: 'Blueprint library', cost: 90, ratio: 12,   max: 3, fx: { offers: 1 }, lv: 6 },
  s_ferrin: { name: 'Invite the Ferrin', cost: 25,  ratio: 1, max: 1, species: 'ferrin', lv: 3 },
  s_basalt: { name: 'Wake the Basalt',   cost: 80,  ratio: 1, max: 1, species: 'basalt', lv: 5 },
  s_mycel:  { name: 'Culture the Mycel', cost: 250, ratio: 1, max: 1, species: 'mycel', lv: 7 },
  s_lumen:  { name: 'Hail the Lumen',    cost: 700, ratio: 1, max: 1, species: 'lumen', lv: 9 },
};

// ---------------------------------------------------------------- the Conservatory (bought with essences, one per biome)
export const ESSENCES = { verdant: 'Sap', dune: 'Glass', glacial: 'Rime', volcanic: 'Ember', tidal: 'Salt', hollow: 'Ash' };
export const MASTERY = { // endless, one per biome
  verdant: { name: 'Green mastery', fx: { food: 0.12 } }, dune: { name: 'Sand mastery', fx: { ore: 0.12 } },
  glacial: { name: 'Ice mastery', fx: { crystal: 0.12 } }, volcanic: { name: 'Fire mastery', fx: { alloy: 0.1, mach: 0.03 } },
  tidal: { name: 'Tide mastery', fx: { jobs: 0.06, comfort: 0.06 } }, hollow: { name: 'Hollow mastery', fx: { insight: 0.12, circuit: 0.05 } },
};
export const GARDEN = {
  graft:    { name: 'Grafted crops',    cost: { verdant: 6, dune: 4 },      fx: { food: 0.3, eat: -0.1 } },
  kiln:     { name: 'Glass kilns',      cost: { dune: 6, volcanic: 6 },     fx: { alloy: 0.35 } },
  icewine:  { name: 'Ice wine',         cost: { glacial: 6, verdant: 8 },   fx: { morale: 6, comfort: 0.3 } },
  harbour:  { name: 'Sky harbour',      cost: { tidal: 8, dune: 8 },        fx: { arrive: 0.25, pop: 1, housing: 2 } },
  choir:    { name: 'Hollow choir',     cost: { hollow: 8, glacial: 8 },    fx: { insight: 0.35, recharge: -0.1 } },
  forge:    { name: 'Tide forge',       cost: { volcanic: 20, tidal: 20 },  fx: { mach: 0.35, energy: 0.2 } },
  atlas:    { name: 'Living atlas',     cost: { hollow: 25, tidal: 20 },    fx: { offers: 1, rerolls: 1 } },
  terrace:  { name: 'Hanging terraces', cost: { verdant: 40, volcanic: 30 },fx: { land: 6, food: 0.25 } },
  prism:    { name: 'Prism lens',       cost: { glacial: 60, dune: 60 },    fx: { all: 0.35 } },
  quiet:    { name: 'Quiet garden',     cost: { verdant: 120, hollow: 120 },fx: { storm: -0.15, threat: -0.05 } },
  crown:    { name: 'Ember crown',      cost: { volcanic: 250, glacial: 250, tidal: 200 }, fx: { all: 0.6 } },
  accord:   { name: 'Six-world accord', cost: { verdant: 700, dune: 700, glacial: 700, volcanic: 700, tidal: 700, hollow: 700 }, fx: { all: 1, demand: -0.1 } },
};

// ---------------------------------------------------------------- shards (from leaving a sector)
export const SHARDS = {
  memory:   { name: 'Stellar memory',   cost: 1, ratio: 1.45, max: Infinity, fx: { all: 0.4 }, pow: true },
  chorus:   { name: 'Echo chorus',      cost: 1, ratio: 1.7, max: Infinity, fx: { echo: 0.5 } },
  ancestral:{ name: 'Ancestral plans',  cost: 2, ratio: 3, max: 2, fx: { picks: 1 } },
  creed:    { name: 'Founding creed',   cost: 3, ratio: 3, max: 1, fx: { creeds: 1 } },
  rare:     { name: 'Rarer visions',    cost: 2, ratio: 2, max: 3, text: 'Rare and epic doctrines show up more often' },
  statute:  { name: 'Second statute',   cost: 4, ratio: 1, max: 1, text: 'Pass two laws on every landing' },
  sleep:    { name: 'Long sleep',       cost: 1, ratio: 2, max: 5, text: '+2 hours of gathering while you are away' },
};

// ---------------------------------------------------------------- trials
export const TRIALS = {
  hermit:   { name: 'Hermits',        text: 'Never more than 16 colonists', popMax: 16, reward: { jobs: 0.3 } },
  tempest:  { name: 'Endless storm',  text: 'The storm never stops, at half severity', always: true, reward: { storm: -0.15 } },
  hunger:   { name: 'Hunger',         text: 'Colonists eat twice as much', fx: { eat: 1 }, reward: { eat: -0.2 } },
  bare:     { name: 'Bare hands',     text: 'Machines produce 80% less', fx: { mach: -0.8 }, reward: { mach: 0.35 } },
  village:  { name: 'Village life',   text: 'You cannot grow past Town', epochMax: 1, reward: { all: 0.25 } },
  statue:   { name: 'Hands off',      text: 'No commands, and the plan cannot change during the run', locked: true, reward: { recharge: -0.2 } },
  frugal:   { name: 'Empty pockets',  text: 'Half the starting supplies', fx: { supply: -0.5 }, reward: { supply: 0.5 } },
  sprint:   { name: 'Sprint',         text: 'Threat grows 35% faster', fx: { threat: 0.35 }, reward: { threat: -0.06 } },
};

export const CHARTERS = {
  industry: { name: 'Industry', text: 'Doubles what this world adds to every landing' },
  trade:    { name: 'Trade',    text: 'Triples what it sends home' },
  waystation:{ name: 'Waystation', text: 'Landings on linked worlds start with 60% more supplies' },
};

export const MILESTONES = {
  first:    { name: 'Planted flag',     text: 'Settle a world', ok: m => m.stats.wins >= 1 },
  five:     { name: 'Neighbourhood',    text: 'Settle 5 worlds', ok: m => m.stats.wins >= 5 },
  thirty:   { name: 'Diaspora',         text: 'Settle 30 worlds', ok: m => m.stats.wins >= 30 },
  hundred:  { name: 'Hundred skies',    text: 'Settle 100 worlds', ok: m => m.stats.wins >= 100 },
  swift:    { name: 'Before breakfast', text: 'Meet every demand before threat reaches 50', ok: (m, r) => r?.won && r.metThreat < 50 },
  grade2:   { name: 'Overachiever',     text: 'Reach grade II', ok: (m, r) => r?.grade >= 2 },
  grade4:   { name: 'Show-off',         text: 'Reach grade IV', ok: (m, r) => r?.grade >= 4 },
  close:    { name: 'By a thread',      text: 'Meet the last demand with threat above 95', ok: (m, r) => r?.won && r.metThreat > 95 },
  crowd:    { name: 'Standing room',    text: 'Have 80 colonists at once', ok: (m, r) => r?.pop >= 80 },
  hamlet:   { name: 'Hamlet',           text: 'Settle a world with 16 colonists or fewer', ok: (m, r) => r?.won && r.pop <= 16 },
  arcology: { name: 'Arcology',         text: 'Reach the final epoch', ok: (m, r) => r?.epoch >= 4 },
  all6:     { name: 'Collector',        text: 'Hold all six kinds of world in one sector', ok: m => new Set(m.sector.nodes.filter(n => n.won != null).map(n => n.biome)).size >= 6 },
  gate:     { name: 'Beyond',           text: 'Leave a sector through its gate', ok: m => m.sector.n >= 2 },
  depth10:  { name: 'Halfway down',     text: 'Settle a world at depth 10', ok: m => m.maxDepth > 10 },
  trials:   { name: 'Tried and true',   text: 'Complete every trial', ok: m => Object.keys(TRIALS).every(t => m.trials[t]) },
  end:      { name: 'Against the stars',text: 'Settle the last gate', ok: m => m.finished },
};
