// The rules of a single landing. No DOM in here: the simulator runs this file too.
import { RES, JOBS, CRAFTS, FLAT, BUILDINGS, EPOCHS, TECHS, EDICTS, BIOMES, TRAITS, SPECIES, CARGO, PERKS,
  EVENTS, SITES, DIRECTIVES, BONUSES, DEPTHS, TRIALS } from './data.js';

export const CALM = 65, STORM = 35;
export const GOAL = 14, STRAIN_MAX = 14;
export const SCALE = 1.78;            // how much bigger everything is per depth
export const COST = 1.6, EPOCH_COST = 2.4; // balance knobs over the prices in data.js
export const DOUBLE = 80;             // seconds for prices, rewards and directives to double during a landing
export const growth = s => 2 ** (s.t / DOUBLE);
const OFFER_GAP = 38, ARRIVE = 15;
const RAW = ['food', 'ore', 'crystal'];
const TECH_BY_ID = {}; TECHS.forEach((t, tier) => { for (const id in t.picks) TECH_BY_ID[id] = { ...t.picks[id], tier }; });
export { TECH_BY_ID };

// ---------- random numbers that survive a save
export function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
function pickWeighted(s, list, w) {
  let sum = 0; for (const x of list) sum += w(x);
  let r = rnd(s) * sum;
  for (const x of list) { r -= w(x); if (r <= 0) return x; }
  return list[list.length - 1];
}

// ---------- rules that depend on the depth and the trial
export function depthRule(s, key, how = 'sum') {
  let v = how === 'mul' ? 1 : 0;
  for (let i = 1; i <= s.depth; i++) { const x = DEPTHS[i][key]; if (x !== undefined) v = how === 'mul' ? v * x : how === 'any' ? 1 : v + x; }
  return v;
}
export const goal = s => GOAL + depthRule(s, 'goal');
export const has = (s, sys) => s.sys.includes(sys);
const RES_SYS = { crystal: 'power', insight: 'research', comfort: 'comfort', circuit: 'circuit', credit: 'trade', relic: 'survey', survey: 'survey', energy: 'power' };
export const resOpen = (s, r) => !RES_SYS[r] || has(s, RES_SYS[r]);
export const jobOpen = (s, j) => resOpen(s, JOBS[j].res);
export const buildOpen = (s, id) => { const b = BUILDINGS[id]; return b.lv <= s.lv && Object.keys(b.cost).every(r => resOpen(s, r)); };
export const stormLen = s => STORM * (1 + depthRule(s, 'stormLen'));

// ---------- effects
// Bonuses from the same kind of source add up; different kinds multiply.
function fold(M, F, list) {
  const sum = {};
  for (const [fx, n] of list) for (const k in fx) {
    if (FLAT.has(k)) F[k] = (F[k] || 0) + fx[k] * n; else sum[k] = (sum[k] || 0) + fx[k] * n;
  }
  for (const k in sum) M[k] = (M[k] ?? 1) * Math.max(0.05, 1 + sum[k]);
}

export function derive(s) {
  const M = {}, F = {}, prev = s.d || { eSupply: 0, eUse: 0, eRatio: 1, cap: {} };
  const B = BIOMES[s.biome];
  const g = (...l) => fold(M, F, l);
  for (const layer of s.metaFx) { if (layer.mul) for (const k in layer.mul) M[k] = (M[k] ?? 1) * layer.mul[k]; if (layer.fx) g([layer.fx, 1]); }
  g([B.fx, 1]); g(...s.traits.map(t => [TRAITS[t].fx, 1])); g([SPECIES[s.species].fx, 1]);
  const dl = []; for (let i = 1; i <= s.depth; i++) if (DEPTHS[i].fx) dl.push([DEPTHS[i].fx, 1]); g(...dl);
  if (s.trial && TRIALS[s.trial].fx) g([TRIALS[s.trial].fx, 1]);
  g(...s.techs.map(t => [TECH_BY_ID[t].fx, 1]));
  g(...s.edicts.map(e => [EDICTS[e].fx, 1]));
  g(...s.perks.map(p => { const f = PERKS[p].fx; return [typeof f === 'function' ? f(s, prev) : f, 1]; }));
  g(...s.perms.map(p => [p.fx, 1])); g(...s.buffs.map(b => [b.fx, 1]));

  // buildings; energy decides how well the hungry ones work
  const eOn = has(s, 'power');
  const src = { solar: B.solar, wind: B.wind * (s.storming ? 3 : 1), geo: geoOf(s), storm: s.storming ? 6 : 1 };
  const count = {}; for (const id in s.b) count[id] = Math.max(0, s.b[id] - (s.off[id] || 0) - (s.rust[id] || 0));
  const list = []; let eSupply = 0, eUse = 0;
  const ratio = prev.eRatio;
  for (const id in count) { const b = BUILDINGS[id]; if (b.fx && count[id]) list.push([b.fx, count[id] * (b.e < 0 && eOn ? ratio : 1)]); }
  g(...list);
  // storm last: its severity depends on everything above
  let sev = 0;
  if (s.storming) {
    sev = (0.55 + 0.1 * s.cycle) * (1 + 0.02 * s.depth) * (M.storm ?? 1) * (1 + 0.06 * (s.hostLvl || 0));
    if (s.trial && TRIALS[s.trial].always) sev *= 0.6;
    const fx = {}; for (const k in B.storm.fx) fx[k] = FLAT.has(k) ? B.storm.fx[k] * sev : Math.max(-0.9, B.storm.fx[k] * sev);
    g([fx, 1]);
  }
  const m = k => M[k] ?? 1, f = k => F[k] ?? 0;
  if (eOn) for (const id in count) {
    const b = BUILDINGS[id]; if (!b.e) continue;
    if (b.e > 0) eSupply += b.e * count[id] * (src[b.src] ?? 1) * (b.src === 'solar' ? m('solar') : b.src === 'wind' ? m('wind') : 1) * m('energy');
    else eUse -= b.e * count[id] * m('euse');
  }
  if (eOn && SPECIES[s.species].drain) eUse += s.pop * SPECIES[s.species].drain;
  let eRatio = eUse > 0 ? Math.min(1, eSupply / eUse) : 1;
  if (s.perks.includes('darkgrid')) eRatio = Math.max(eRatio, 0.6);

  const S = s.scale, epochMul = 2 ** s.epoch;
  const cap = {}; for (const r in RES) cap[r] = RES[r].cap ? RES[r].cap * S * m('cap') * 2.1 ** s.epoch : Infinity;
  const housing = 5 + f('housing');
  const morMul = 0.5 + s.morale / 100;
  const rate = {}; for (const j in JOBS) { const J = JOBS[j]; rate[j] = J.res === 'survey' ? m('survey') * (0.7 + 0.3 * morMul) : J.rate * m(J.res) * m('all') * m('jobs') * morMul * epochMul; }
  const machMul = m('all') * m('mach') * epochMul;
  const land = Math.floor((26 + 8 * s.epoch + f('land')) * depthRule(s, 'landMul', 'mul'));
  const pointsHost = !has(s, 'hostility') ? 0 : Math.max(0, s.pop * 0.9 * (1 + depthRule(s, 'loud')) + s.epoch * 14 + s.stats.sites * 5 + s.cycle * 6 + f('hostile') - (s.vigil ? 25 : 0));
  return { M, F, m, f, cap, housing, rate, machMul, epochMul, eSupply, eUse, eRatio, eOn, count, sev, land, hostPts: pointsHost, morMul };
}
export function geoOf(s) { return BIOMES[s.biome].geo + s.traits.reduce((a, t) => a + (TRAITS[t].geo || 0), 0); }
export const landUsed = s => Object.values(s.b).reduce((a, b) => a + b, 0);

export function costOf(s, id) {
  const b = BUILDINGS[id], out = {}, k = b.ratio ** (s.b[id] || 0) * s.d.m('cost');
  for (const r in b.cost) out[r] = r === 'relic' ? Math.ceil(b.cost[r] * 1.5 ** (s.b[id] || 0)) : b.cost[r] * k * s.scale * COST;
  return out;
}
export const epochCost = s => { const c = EPOCHS[s.epoch + 1]?.cost; if (!c) return null; const o = {}; for (const r in c) o[r] = c[r] * s.scale * EPOCH_COST; return o; };
export const techCost = (s, tier) => TECHS[tier].cost * s.scale * s.d.m('techcost') * (s.techs.some(t => TECH_BY_ID[t].tier === tier) ? 3 : 1);
export const canPay = (s, c) => Object.keys(c).every(r => s.res[r] + 1e-9 >= c[r]);
const pay = (s, c) => { for (const r in c) s.res[r] = Math.max(0, s.res[r] - c[r]); };
// Encounter prices and rewards follow the economy: they grow through the landing
export const amountMul = s => s.scale * growth(s);
export function scaled(s, o) { const out = {}; for (const r in o) if (resOpen(s, r)) out[r] = r === 'relic' || r === 'credit' ? o[r] : Math.round(o[r] * amountMul(s)); return out; }

export function gain(s, o) { for (const r in o) s.res[r] = Math.max(0, Math.min(Math.max(s.d.cap[r], s.res[r]), s.res[r] + o[r])); }
export function say(s, text, kind = '') { s.log.unshift({ t: Math.floor(s.t), text, kind }); if (s.log.length > 40) s.log.pop(); }

// ---------- a new landing
// o: { seed, name, biome, traits, species, cargo, depth, lv, sys, metaFx, start, extraBp, extraPerk, rare, trial, waystation }
export function newRun(o) {
  const s = { v: 1, rng: o.seed | 0, name: o.name, node: o.node ?? null, biome: o.biome, traits: o.traits, species: o.species, depth: o.depth, trial: o.trial || null,
    lv: o.lv, sys: o.sys, metaFx: o.metaFx, rare: o.rare || 0, flags: o.flags || {}, scale: SCALE ** o.depth,
    t: 0, cycle: 0, storming: false, res: {}, pop: 5, arrive: 0, jobs: { grow: 0, drill: 0, prospect: 0, study: 0, scout: 0 }, star: 'drill',
    b: {}, off: {}, rust: {}, auto: {}, autoCraft: {}, bps: [], perks: [], techs: [], perms: [], buffs: [], edicts: [], edictCd: 0,
    epoch: 0, morale: 55, comforted: false, starving: 0, stab: 0, strain: 0, hostLvl: 0, vigil: false, leave: 0,
    drafts: [], rerolls: 0, bpGiven: 0, event: null, nextEvent: 75, seenEvents: [], offers: [], directives: [], nextOffer: 12,
    sites: [], target: null, trader: null, log: [], stats: { sites: 0, directives: 0, events: 0, crafts: 0, built: 0 }, hist: [], won: false, lost: false, d: null };
  for (const r in RES) s.res[r] = 0;
  s.d = derive(s); s.d = derive(s);
  const crates = o.cargo.map(c => CARGO[c]);
  for (const c of crates) if (c.fx) s.perms.push({ name: c.name, fx: c.fx });
  s.d = derive(s);
  s.pop += s.d.f('pop'); s.rerolls = Math.max(0, 1 + s.d.f('rerolls')); s.res.relic = has(s, 'survey') ? s.d.f('relicStart') : 0;
  s.perms.push({ name: 'Landers', fx: { housing: s.d.f('pop') } });
  const mul = s.scale * (s.flags.waystation ? 2 : 1);
  gain(s, { food: 70 * mul, ore: 45 * mul });
  for (const g of [...crates.map(c => c.give), SPECIES[s.species].start, o.start]) if (g) for (const r in g) if (resOpen(s, r)) gain(s, { [r]: g[r] * (r === 'relic' ? 1 : s.scale) });
  if (s.trial && TRIALS[s.trial].popMax) s.pop = Math.min(s.pop, TRIALS[s.trial].popMax);
  s.jobs.grow = Math.max(1, Math.ceil(s.pop * 0.4)); s.jobs.drill = s.pop - s.jobs.grow;
  if (has(s, 'survey')) {
    const n = 5 + s.traits.reduce((a, t) => a + (TRAITS[t].sites || 0), 0), kinds = Object.keys(SITES).filter(k => siteOpen(s, k));
    let bag = []; for (let i = 0; i < n; i++) { if (!bag.length) bag = [...kinds]; const k = bag.splice(Math.floor(rnd(s) * bag.length), 1)[0]; s.sites.push({ id: i, kind: k, work: 0, need: SITES[k].work * (1 + 0.35 * i) }); }
  }
  const nb = Math.max(1, 2 + (o.extraBp || 0) + depthRule(s, 'startBp'));
  for (let i = 0; i < nb; i++) queueDraft(s, 'bp');
  for (let i = 0; i < 1 + (o.extraPerk || 0); i++) queueDraft(s, 'perk');
  say(s, `Landed on ${s.name}. ${BIOMES[s.biome].blurb}`);
  s.d = derive(s);
  return s;
}

// ---------- drafts
function draftPool(s, kind) {
  if (kind === 'bp') return Object.keys(BUILDINGS).filter(id => !BUILDINGS[id].ess && buildOpen(s, id) && !s.bps.includes(id) && !(BUILDINGS[id].needs === 'geo' && geoOf(s) <= 0));
  return Object.keys(PERKS).filter(id => (PERKS[id].lv || 1) <= s.lv && !s.perks.includes(id));
}
function roll(s, kind, avoid = []) {
  let pool = draftPool(s, kind); const fresh = pool.filter(x => !avoid.includes(x)); if (fresh.length >= 2) pool = fresh;
  const n = Math.max(2, 3 + Math.min(2, s.d.f('choices')) + depthRule(s, kind === 'bp' ? 'bpChoice' : 'perkChoice')), out = [];
  const rar = [0, 6, 3 + s.rare, 0.7 + 0.25 * s.cycle + 0.8 * s.rare];
  while (out.length < n && pool.length) {
    const x = pickWeighted(s, pool, id => (kind === 'perk' ? rar[PERKS[id].r] : 1 + (BUILDINGS[id].lv >= s.lv - 1 ? 0.5 : 0)));
    pool.splice(pool.indexOf(x), 1); out.push(x);
  }
  return out;
}
export function queueDraft(s, kind) {
  const options = roll(s, kind, s.drafts.filter(d => d.kind === kind).flatMap(d => d.options)); if (!options.length) return;
  if (s.trial && TRIALS[s.trial].auto) { take(s, kind, pick(s, options)); return; }
  s.drafts.push({ kind, options });
}
function take(s, kind, id) {
  if (kind === 'bp') { if (!s.bps.includes(id)) s.bps.push(id); say(s, `Blueprint gained: ${BUILDINGS[id].name}.`, 'good'); }
  else { s.perks.push(id); say(s, `Doctrine adopted: ${PERKS[id].name}.`, 'good'); }
  s.drafts = s.drafts.filter(d => { d.options = d.options.filter(x => x !== id); return d.options.length; });
}

// ---------- outcomes shared by events, sites, directives and trades
const outKeys = o => [...Object.keys(o.cost || {}), ...Object.keys(o.give || {}), ...(o.odds ? [...outKeys(o.odds.win), ...outKeys(o.odds.lose)] : []), ...(o.perm ? Object.keys(o.perm.fx) : [])];
const choiceOpen = (s, c) => outKeys(c.out).every(r => (RES[r] || r === 'survey' || r === 'energy' ? resOpen(s, r) : r !== 'hostile' || has(s, 'hostility')));
const siteOpen = (s, k) => SITES[k].choices.filter(c => choiceOpen(s, c)).length >= 2;
export const openChoices = (s, def) => def.choices.map((c, i) => ({ ...c, i })).filter(c => choiceOpen(s, c));

export function addStab(s, n) {
  if (n > 0) { n *= s.d.m('stab'); s.strain = Math.max(0, s.strain - n * 0.5 * (depthRule(s, 'relief') || 1)); }
  s.stab = Math.max(0, s.stab + n);
  const marks = [1, 2, 3, 4, 5, 7, 9, 11, 13]; // blueprint drafts, as in Against the Storm
  while (s.bpGiven < marks.length && s.stab >= marks[s.bpGiven]) { s.bpGiven++; queueDraft(s, 'bp'); }
}
export function apply(s, o) {
  if (o.cost) pay(s, scaled(s, o.cost));
  if (o.give) gain(s, scaled(s, o.give));
  if (o.pop) { s.pop = Math.max(1, s.pop + o.pop); if (s.trial && TRIALS[s.trial].popMax) s.pop = Math.min(s.pop, TRIALS[s.trial].popMax); fitJobs(s); if (o.pop > 0) s.jobs[s.star] += free(s); }
  if (o.stab) addStab(s, o.stab);
  if (o.strain) s.strain = Math.max(0, s.strain + o.strain);
  if (o.buff) s.buffs.push({ name: o.buff.name, until: s.t + o.buff.dur, fx: o.buff.fx });
  if (o.perm) s.perms.push(o.perm);
  if (o.draft) queueDraft(s, o.draft);
  if (o.lose) {
    const ids = Object.keys(s.b).filter(id => s.b[id] > 0);
    if (ids.length) { const id = pick(s, ids); s.b[id]--; say(s, `Lost a ${BUILDINGS[id].name.toLowerCase()}.`, 'bad'); }
  }
  if (o.odds) { const ok = rnd(s) < o.odds.p; say(s, ok ? 'It worked.' : 'It went badly.', ok ? 'good' : 'bad'); apply(s, ok ? o.odds.win : o.odds.lose); }
}

// ---------- workers
export const free = s => s.pop - Object.values(s.jobs).reduce((a, b) => a + b, 0);
function fitJobs(s) { while (free(s) < 0) { let big = 'drill'; for (const j in s.jobs) if (j !== 'grow' && s.jobs[j] > s.jobs[big]) big = j; if (!s.jobs[big]) big = 'grow'; if (!s.jobs[big]) break; s.jobs[big]--; } }

// ---------- directives
function offerDirectives(s) {
  const kinds = Object.keys(DIRECTIVES).filter(k => {
    const d = DIRECTIVES[k];
    if (d.min && s.t < d.min) return false;
    if (d.res && !resOpen(s, d.res)) return false;
    if (d.kind === 'site' && (!has(s, 'survey') || !s.sites.length)) return false;
    if (d.kind === 'tech' && (!has(s, 'research') || s.techs.length >= 4)) return false;
    if (d.kind === 'energy' && !has(s, 'power')) return false;
    if (d.kind === 'pop' && s.trial === 'hermit' && s.pop > 8) return false;
    return !s.directives.some(x => x.id === k);
  });
  const g = growth(s), out = [];
  while (out.length < 3 && kinds.length) {
    const id = kinds.splice(Math.floor(rnd(s) * kinds.length), 1)[0], d = DIRECTIVES[id], x = { id, bonus: pickWeighted(s, Object.keys(BONUSES).filter(b => b !== 'relic' || has(s, 'survey')), b => BONUSES[b].w) };
    if (d.kind === 'deliver') x.n = d.flat ? Math.round(d.base) : Math.ceil(d.base * g * s.scale);
    if (d.kind === 'pop') x.n = s.pop + d.add;
    if (d.kind === 'morale') { x.n = d.at; x.hold = 0; }
    if (d.kind === 'tech') x.n = s.techs.length + d.add;
    if (d.kind === 'site') x.n = s.stats.sites + d.add;
    if (d.kind === 'build') { x.n = d.add; x.from = s.stats.built; }
    if (d.kind === 'energy') x.n = Math.round(d.base * (1 + s.t / 150));
    out.push(x);
  }
  s.offers = out;
}
export function directiveProgress(s, x) {
  const d = DIRECTIVES[x.id];
  if (d.kind === 'deliver') return [s.res[d.res], x.n];
  if (d.kind === 'pop') return [s.pop, x.n];
  if (d.kind === 'morale') return [x.hold, d.hold];
  if (d.kind === 'tech') return [s.techs.length, x.n];
  if (d.kind === 'site') return [s.stats.sites, x.n];
  if (d.kind === 'build') return [s.stats.built - x.from, x.n];
  return [Math.max(0, s.d.eSupply - s.d.eUse), x.n];
}
function finishDirective(s, x) {
  s.directives.splice(s.directives.indexOf(x), 1); s.stats.directives++;
  addStab(s, 1); apply(s, BONUSES[x.bonus].out);
  say(s, `Directive complete. +1 stability and ${BONUSES[x.bonus].text}.`, 'good');
}

// ---------- trader
const VALUE = { food: 0.045, ore: 0.05, crystal: 0.1, alloy: 0.55, comfort: 0.5, circuit: 2 };
function callTrader(s) {
  const goods = Object.keys(VALUE).filter(r => resOpen(s, r)), wants = [];
  while (wants.length < 3 && goods.length) { const r = goods.splice(Math.floor(rnd(s) * goods.length), 1)[0]; const n = Math.ceil(4 / VALUE[r] * amountMul(s)); wants.push({ res: r, n, pay: Math.round(2 + rnd(s) * 5), left: 2 }); }
  const shelf = [{ what: 'Blueprint draft', out: { draft: 'bp' }, price: 9 }, { what: 'Doctrine draft', out: { draft: 'perk' }, price: 12 }, { what: 'Relic', out: { give: { relic: 1 } }, price: 9 },
    { what: '3 colonists', out: { pop: 3 }, price: 6 }, { what: '1.5 strain relief', out: { strain: -1.5 }, price: 7 }, { what: 'Alloy shipment', out: { give: { alloy: 14 } }, price: 5 }, { what: 'Festival troupe', out: { buff: { name: 'Troupe', dur: 100, fx: { morale: 14 } } }, price: 5 }];
  const sells = []; while (sells.length < 3) sells.push(shelf.splice(Math.floor(rnd(s) * shelf.length), 1)[0]);
  s.trader = { wants, sells: sells.map(x => ({ ...x, price: x.price + Math.floor(rnd(s) * 3) })), until: s.t + 50 };
  say(s, 'A trader has entered orbit for fifty seconds.');
}

// ---------- actions (everything the player can do goes through here)
export const ACT = {
  build(s, id) {
    const b = BUILDINGS[id];
    if (!b || !(b.ess || s.bps.includes(id)) || !buildOpen(s, id) || landUsed(s) >= s.d.land) return false;
    const c = costOf(s, id); if (!canPay(s, c)) return false;
    pay(s, c); s.b[id] = (s.b[id] || 0) + 1; s.stats.built++; s.d = derive(s); return true;
  },
  raze(s, id) { if (!s.b[id]) return false; s.b[id]--; const c = costOf(s, id); delete c.relic; for (const r in c) c[r] *= 0.5; gain(s, c); s.off[id] = Math.min(s.off[id] || 0, s.b[id]); s.rust[id] = Math.min(s.rust[id] || 0, s.b[id]); return true; },
  power(s, id) { if (!s.b[id]) return false; s.off[id] = s.off[id] ? 0 : s.b[id]; return true; },
  auto(s, id) { if (!s.flags.foremen) return false; s.auto[id] = !s.auto[id]; return true; },
  autoCraft(s, id) { if (!s.flags.crafter) return false; s.autoCraft[id] = !s.autoCraft[id]; return true; },
  job(s, j, n = 1) {
    if (!jobOpen(s, j)) return false;
    if (n > 0) { n = Math.min(n, free(s)); if (n <= 0) return false; } else n = -Math.min(-n, s.jobs[j]);
    s.jobs[j] += n; return n !== 0;
  },
  star(s, j) { s.star = j; return true; },
  craft(s, id, n) {
    const c = CRAFTS[id]; if (!resOpen(s, id)) return false;
    let max = Infinity; for (const r in c.from) max = Math.min(max, s.res[r] / c.from[r]);
    n = Math.min(n * s.scale, max); if (n < 0.01 * s.scale) return false;
    for (const r in c.from) s.res[r] -= c.from[r] * n;
    gain(s, { [id]: n * c.out * s.d.m('craft') }); s.stats.crafts++; return true;
  },
  tech(s, id) {
    if (!has(s, 'research') || s.techs.includes(id)) return false;
    const { tier } = TECH_BY_ID[id];
    if (!techOpen(s, tier)) return false;
    const c = { insight: techCost(s, tier) }; if (!canPay(s, c)) return false;
    if (s.techs.some(t => TECH_BY_ID[t].tier === tier)) s.flags.thesis--;
    pay(s, c); s.techs.push(id); say(s, `Researched ${TECH_BY_ID[id].name}.`, 'good'); return true;
  },
  epoch(s) {
    const c = epochCost(s); if (!c || !canPay(s, c) || (s.trial && s.epoch >= (TRIALS[s.trial].epochMax ?? 9))) return false;
    pay(s, c); s.epoch++; addStab(s, 0.5); say(s, `The colony is now a ${EPOCHS[s.epoch].name.toLowerCase()}. Everything it makes has doubled.`, 'good'); s.d = derive(s); return true;
  },
  draft(s, i, id) { const d = s.drafts[i]; if (!d || !d.options.includes(id)) return false; s.drafts.splice(i, 1); take(s, d.kind, id); s.d = derive(s); return true; },
  reroll(s, i) { const d = s.drafts[i]; if (!d || s.rerolls < 1) return false; s.rerolls--; d.options = roll(s, d.kind, d.options); return true; },
  event(s, i) {
    if (!s.event) return false; const c = EVENTS[s.event.id].choices[i];
    if (!c || (c.out.cost && !canPay(s, scaled(s, c.out.cost)))) return false;
    say(s, `${EVENTS[s.event.id].name}: ${c.label.toLowerCase()}.`); s.event = null; s.stats.events++; apply(s, c.out); return true;
  },
  offer(s, i) { const x = s.offers[i]; if (!x || s.directives.length >= 2) return false; s.directives.push(x); s.offers = []; s.nextOffer = Math.max(s.nextOffer, s.t + OFFER_GAP); return true; },
  deliver(s, i) { const x = s.directives[i]; if (!x) return false; const d = DIRECTIVES[x.id]; if (d.kind !== 'deliver' || s.res[d.res] < x.n) return false; s.res[d.res] -= x.n; finishDirective(s, x); return true; },
  drop(s, i) { const x = s.directives[i]; if (!x) return false; s.directives.splice(i, 1); s.strain += 0.75; return true; },
  target(s, id) { s.target = s.target === id ? null : id; return true; },
  site(s, id, i) {
    const k = s.sites.findIndex(x => x.id === id); const site = s.sites[k]; if (!site || site.work < site.need) return false;
    const c = SITES[site.kind].choices[i]; if (!c || (c.out.cost && !canPay(s, scaled(s, c.out.cost)))) return false;
    s.sites.splice(k, 1); s.stats.sites++; say(s, `${SITES[site.kind].name}: ${c.label.toLowerCase()}.`); apply(s, c.out); return true;
  },
  relic(s, how) { if (s.res.relic < 1) return false; s.res.relic--; if (how === 'calm') s.strain = Math.max(0, s.strain - 1.75); else queueDraft(s, 'perk'); return true; },
  edict(s, id) {
    if (!has(s, 'edicts')) return false;
    if (s.edicts.includes(id)) { s.edicts = s.edicts.filter(e => e !== id); return true; }
    if (s.edictCd > s.t) return false;
    if (s.edicts.length >= (s.flags.statute ? 2 : 1)) s.edicts.shift();
    s.edicts.push(id); s.edictCd = s.t + 40; return true;
  },
  vigil(s) { if (!has(s, 'hostility')) return false; s.vigil = !s.vigil; return true; },
  repair(s, id) { const n = s.rust[id]; if (!n) return false; const c = repairCost(s, id); if (!canPay(s, c)) return false; pay(s, c); s.rust[id] = 0; return true; },
  sell(s, i) { const w = s.trader?.wants[i]; if (!w || w.left < 1 || s.res[w.res] < w.n) return false; s.res[w.res] -= w.n; w.left--; s.res.credit += w.pay; return true; },
  buy(s, i) { const x = s.trader?.sells[i]; if (!x || x.sold || s.res.credit < x.price) return false; s.res.credit -= x.price; x.sold = true; apply(s, x.out); return true; },
  leave(s) { s.lost = true; s.fled = true; return true; },
};
export const techOpen = (s, tier) => {
  const done = s.techs.map(t => TECH_BY_ID[t].tier);
  if (done.includes(tier)) return (s.flags.thesis || 0) > 0 && done.filter(x => x === tier).length < 2;
  return tier === 0 || done.includes(tier - 1);
};
export const repairCost = (s, id) => ({ alloy: 2.5 * (s.rust[id] || 0) * s.scale * 1.8 ** s.epoch });
export const vigilCost = s => 1.2 * s.scale * growth(s);

export function moraleTarget(s) {
  const d = s.d, parts = [['Base', 50]];
  parts.push(['Buildings, laws and world', d.f('morale')]);
  parts.push(['Crowding', -s.pop * 0.35]);
  if (s.hostLvl) parts.push(['Hostility', -3 * s.hostLvl]);
  if (has(s, 'comfort')) parts.push(['Comforts', s.comforted ? 13 : -4]);
  if (s.starving > 0) parts.push(['Hunger', -30]);
  if (s.pop > d.housing) parts.push(['No beds', -2 * (s.pop - d.housing)]);
  if (d.eOn && d.eRatio < 0.95) parts.push(['Power cuts', -10 * (1 - d.eRatio)]);
  return parts;
}
export const demand = s => 52 + depthRule(s, 'expect') * s.stab;
export function stabRate(s) { // per minute: [from morale, from buildings]
  const over = Math.max(0, s.morale - demand(s));
  return [Math.min(0.6, over / 35 * 0.6) * Math.min(1, s.pop / 14) * s.d.m('stab'), s.d.f('stabpm') * s.d.m('stab')];
}
export function strainRate(s) { // per minute
  const d = s.d;
  let r = (0.95 + 0.16 * s.cycle + (s.storming ? 0.35 : 0)) * (s.flags.waystation ? 0.9 : 1);
  if (s.morale < 40) r += (40 - s.morale) * 0.05;
  if (s.starving > 0) r += 1.5;
  return Math.max(0.15, r * d.m('strain') + d.f('strainpm'));
}

// ---------- time
export function tick(s, dt) {
  if (s.won || s.lost) return;
  s.t += dt;
  const d = (s.d = derive(s)), min = dt / 60;
  // season
  const len = CALM + stormLen(s), cyc = Math.floor(s.t / len), storm = s.t - cyc * len >= CALM || !!(s.trial && TRIALS[s.trial].always);
  if (cyc > s.cycle) { s.cycle = cyc; queueDraft(s, 'perk'); if (has(s, 'trade')) callTrader(s); say(s, `Season ${cyc + 1} begins.`); }
  if (storm !== s.storming) {
    s.storming = storm;
    if (storm) { say(s, `${BIOMES[s.biome].storm.name}. Hold on.`, 'bad'); if (BIOMES[s.biome].storm.quake && s.cycle > 0 && rnd(s) < 0.6 * d.m('storm')) apply(s, { lose: 1 }); }
    else if (depthRule(s, 'corrosion', 'any')) {
      let n = 0; for (const id in s.b) if (BUILDINGS[id].make && s.b[id]) { const k = Math.min(s.b[id] - (s.rust[id] || 0), Math.round(s.b[id] * 0.3 * d.m('corrode') + rnd(s) * 0.5)); if (k > 0) { s.rust[id] = (s.rust[id] || 0) + k; n += k; } }
      if (n) say(s, `The storm left ${n} machine${n > 1 ? 's' : ''} corroded.`, 'bad');
    }
  }
  if (s.trader && s.t > s.trader.until) s.trader = null;
  for (let i = s.buffs.length; i--;) if (s.buffs[i].until <= s.t) s.buffs.splice(i, 1);

  // production
  const flow = {}; for (const r in RES) flow[r] = 0;
  const add = (r, n) => { flow[r] += n; };
  for (const j in JOBS) if (JOBS[j].res !== 'survey') add(JOBS[j].res, s.jobs[j] * d.rate[j]);
  const stormFood = s.storming ? 1 + Math.max(-0.9, (BIOMES[s.biome].storm.fx.food || 0) * d.sev) : 1;
  add('food', d.f('foodps') * d.epochMul); add('insight', d.f('insightps') * d.epochMul);
  for (const id in d.count) {
    const b = BUILDINGS[id], n = d.count[id]; if (!n || !b.make) continue;
    let run = n * (b.e < 0 && d.eOn ? d.eRatio : 1);
    if (b.use) { for (const r in b.use) { const need = b.use[r] * run * d.machMul * dt; if (need > 0) run *= Math.min(1, Math.max(0, s.res[r] + flow[r] * dt) / need); } for (const r in b.use) add(r, -b.use[r] * run * d.machMul); }
    for (const r in b.make) add(r, r === 'credit' ? b.make[r] * run : b.make[r] * run * d.machMul * d.m(r) / (b.sealed && r === 'food' ? stormFood : 1));
  }
  // people
  const eat = s.pop * 0.3 * s.scale ** 0.85 * d.epochMul ** 0.75 * Math.max(0, d.m('eat') <= 0.05 ? 0 : d.m('eat')); add('food', -eat);
  if (has(s, 'comfort')) { const c = s.pop * 0.013 * s.scale * d.epochMul ** 0.75; s.comforted = s.res.comfort > c * 2; if (s.comforted) add('comfort', -c); }
  if (s.vigil) { const c = vigilCost(s); if (s.res.food > c) add('food', -c); else s.vigil = false; }
  for (const r in RES) s.res[r] = Math.max(0, s.res[r] > d.cap[r] ? s.res[r] + Math.min(0, flow[r]) * dt : Math.min(d.cap[r], s.res[r] + flow[r] * dt));
  s.flow = flow;
  s.starving = s.res.food <= 0.01 && flow.food < 0 ? s.starving + dt : 0;
  const mt = Math.max(0, Math.min(100, moraleTarget(s).reduce((a, p) => a + p[1], 0)));
  s.morale += (mt - s.morale) * Math.min(1, dt / 8);
  s.hostLvl = Math.floor(d.hostPts / 25);
  const popMax = Math.min(d.housing, (s.trial && TRIALS[s.trial].popMax) || Infinity);
  if (s.pop < popMax && s.morale > 25 && !s.starving) { s.arrive += dt / ARRIVE * d.m('arrive') * (0.6 + s.morale / 125) * (1 + s.epoch * 0.5); if (s.arrive >= 1) { s.arrive -= 1; s.pop++; if (free(s) > 0) s.jobs[s.star]++; } }
  if (s.morale < 18 || s.starving > 15) { s.leave += dt; if (s.leave > 14) { s.leave = 0; if (s.pop > 2) { s.pop--; fitJobs(s); s.strain += 0.3; say(s, 'A colonist has left.', 'bad'); } } } else s.leave = 0;

  // stability against strain
  const [a, b] = stabRate(s); addStab(s, (a + b) / d.m('stab') * min);
  s.strain += strainRate(s) * min;

  // surveying
  if (has(s, 'survey')) { const site = s.sites.find(x => x.id === s.target); if (site && site.work < site.need) { site.work += (s.jobs.scout * d.rate.scout + d.f('scouts') * d.m('survey')) * dt; if (site.work >= site.need) say(s, `Scouts reached the ${SITES[site.kind].name.toLowerCase()}.`, 'good'); } }

  // directives
  for (const x of [...s.directives]) { const D = DIRECTIVES[x.id]; if (D.kind === 'morale') x.hold = s.morale >= x.n ? x.hold + dt : Math.max(0, x.hold - dt); if (D.kind !== 'deliver') { const [p, n] = directiveProgress(s, x); if (p >= n) finishDirective(s, x); } }
  if (!s.offers.length && s.directives.length < 2 && s.t >= s.nextOffer) offerDirectives(s);

  // encounters
  if (!s.event && s.t >= s.nextEvent) {
    let ids = Object.keys(EVENTS).filter(id => (!EVENTS[id].biome || EVENTS[id].biome === s.biome) && !s.seenEvents.includes(id) && openChoices(s, EVENTS[id]).length >= 2);
    s.nextEvent = s.t + (70 + rnd(s) * 35) / (1 + depthRule(s, 'events'));
    if (ids.length) { const id = pickWeighted(s, ids, x => (EVENTS[x].biome ? 3 : 1)); s.seenEvents.push(id); s.event = { id, until: s.t + 60 }; say(s, `Encounter: ${EVENTS[id].name}.`); }
  }
  if (s.event && s.t >= s.event.until) { const ch = openChoices(s, EVENTS[s.event.id]).filter(c => !c.out.cost || canPay(s, scaled(s, c.out.cost))); const c = ch[ch.length - 1]; if (c) ACT.event(s, c.i); else s.event = null; }

  // helpers bought on the Ark
  if (Math.floor(s.t * 2) !== Math.floor((s.t - dt) * 2)) helpers(s);
  if (Math.floor(s.t / 5) !== Math.floor((s.t - dt) / 5)) s.hist.push([+s.stab.toFixed(2), +s.strain.toFixed(2)]);

  if (s.stab >= goal(s)) { s.won = true; say(s, 'The planet has stabilised.', 'good'); }
  else if (s.strain >= STRAIN_MAX) { s.lost = true; say(s, 'The colony has been evacuated.', 'bad'); }
}
function helpers(s) {
  if (s.flags.foremen) for (const id in s.auto) if (s.auto[id]) ACT.build(s, id);
  if (s.flags.crafter) for (const id in s.autoCraft) if (s.autoCraft[id]) { const c = CRAFTS[id]; if (Object.keys(c.from).every(r => s.res[r] > 0.85 * s.d.cap[r]) && s.res[id] < s.d.cap[id] * 0.98) { const n = Math.min(...Object.keys(c.from).map(r => s.res[r] * 0.12 / c.from[r])); ACT.craft(s, id, n / s.scale); } }
  if (s.flags.steward && s.d.m('eat') > 0.06 && s.flow) {
    if (s.flow.food < 0 && s.res.food < s.d.cap.food * 0.35) { let big = null; for (const j in s.jobs) if (j !== 'grow' && s.jobs[j] && (!big || s.jobs[j] > s.jobs[big])) big = j; if (big) { s.jobs[big]--; s.jobs.grow++; } }
  }
}
export const LEN = s => CALM + stormLen(s);
