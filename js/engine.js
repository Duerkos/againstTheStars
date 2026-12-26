// The rules of a single landing. No DOM in here: the simulator runs this file too.
// A landing has two phases: 'plan' (no clock, everything can be changed) and 'run'.
import { RES, JOBS, FLAT, BUILDINGS, EPOCHS, TECHS, EDICTS, COMMANDS, BIOMES, TRAITS, SPECIES, CARGO, PERKS, EVENTS, DEMANDS, DEPTHS, TRIALS, PICKS, CREEDS } from './data.js';

export const SCALE = 1.6;              // how much bigger everything is per depth
export const LENGTH = 150;             // seconds until threat fills when nothing speeds it up or calms it
export const COST = 2, EPOCH_COST = 3, ARRIVE = 5, DEMAND = 0.85; // balance knobs over data.js
export const TICK = 0.25;
const BUILD_GAP = 0.5;
export const GRADES = [1, 2, 4, 8, 16, 32];

const TECH_BY_ID = {}; TECHS.forEach((t, tier) => { for (const id in t.picks) TECH_BY_ID[id] = { ...t.picks[id], tier }; });
export { TECH_BY_ID };

// ---------- random numbers that survive a save
export function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function draw(s, list, w = () => 1) {
  let sum = 0; for (const x of list) sum += w(x);
  let r = rnd(s) * sum, out = list[list.length - 1];
  for (const x of list) { r -= w(x); if (r <= 0) { out = x; break; } }
  list.splice(list.indexOf(out), 1); return out;
}

// ---------- what is open, and what the depth changes
const rule = (depth, key) => { let v = 0; for (let i = 1; i <= depth; i++) v += DEPTHS[i][key] || 0; return v; };
const RES_SYS = { crystal: 'power', insight: 'research', comfort: 'comfort', circuit: 'circuit' };
export const has = (s, sys) => s.sys.includes(sys);
export const resOpen = (s, r) => !RES_SYS[r] || has(s, RES_SYS[r]);
export const jobOpen = (s, j) => resOpen(s, JOBS[j].res);
export const fxOpen = (s, k) => (k in RES_SYS ? resOpen(s, k) : ['energy', 'euse', 'solar', 'wind'].includes(k) ? has(s, 'power') : k === 'techcost' ? has(s, 'research') : true);
export const buildOpen = (s, id) => { const b = BUILDINGS[id]; return b.lv <= s.lv && Object.keys(b.cost).every(r => resOpen(s, r)); };
export const usable = s => Object.keys(BUILDINGS).filter(id => buildOpen(s, id) && (BUILDINGS[id].ess || s.bps.includes(id)));
export const geoOf = s => BIOMES[s.biome].geo + s.traits.reduce((a, t) => a + (TRAITS[t].geo || 0), 0);

// Storms are known in advance: [start, end] in seconds
export function stormsFor(depth, trial) {
  if (trial && TRIALS[trial].always) return [[0, 9999]];
  const k = 1 + rule(depth, 'stormLen'), l = [[38, 38 + 16 * k], [88, 88 + 20 * k]];
  if (rule(depth, 'storms')) l.push([128, 128 + 14 * k]);
  return l;
}
// A world always asks for the same things at the same depth, so a build can be improved on
export function demandsFor(node, depth, sys) {
  const s = { rng: (node.seed ^ 0x51ED27) | 0 }, S = { sys }, B = BIOMES[node.biome], n = 3 + rule(depth, 'demands');
  let made = Object.keys(DEMANDS).filter(k => DEMANDS[k].res && resOpen(S, DEMANDS[k].res)), fixed = Object.keys(DEMANDS).filter(k => DEMANDS[k].fixed);
  const out = [], push = k => { const D = DEMANDS[k], v = 0.85 + rnd(s) * 0.3; out.push({ id: k, need: D.res ? D.base * v * SCALE ** depth * DEMAND * Math.min(1, 0.6 + 0.1 * depth) : k === 'epoch' ? D.base + (depth >= 8 ? 1 : 0) : Math.round(D.base * v * (1 + depth * (k === 'morale' ? 0.01 : 0.02))) }); };
  const want = B.wants.filter(k => made.includes(k)); push(draw(s, want.length ? want : [...made])); made = made.filter(k => k !== out[0].id);
  while (out.length < n) { const fromFixed = out.length === 2 || !made.length || (out.length > 2 && rnd(s) < 0.35 && fixed.length); push(fromFixed ? draw(s, fixed) : draw(s, made)); }
  return out;
}

// ---------- effects: bonuses from the same kind of source add up, different kinds multiply
function fold(M, F, list) {
  const sum = {};
  for (const [fx, n] of list) for (const k in fx) { if (FLAT.has(k)) F[k] = (F[k] || 0) + fx[k] * n; else sum[k] = (sum[k] || 0) + fx[k] * n; }
  for (const k in sum) M[k] = (M[k] ?? 1) * Math.max(0.05, 1 + sum[k]);
}
const lawFx = s => s.edicts.map(e => [EDICTS[e].fx, 1]);
const chosen = s => s.encounters.filter(e => e.pick != null).map(e => EVENTS[e.id].choices[e.pick]);

export function derive(s) {
  const M = {}, F = {}, prev = s.d || { eSupply: 0, eUse: 0, eRatio: 1 }, B = BIOMES[s.biome], g = (...l) => fold(M, F, l);
  for (const layer of s.metaFx) { if (layer.mul) for (const k in layer.mul) M[k] = (M[k] ?? 1) * layer.mul[k]; if (layer.fx) g([layer.fx, 1]); }
  g([B.fx, 1]); g(...s.traits.map(t => [TRAITS[t].fx, 1])); g([SPECIES[s.species].fx, 1]);
  const dl = []; for (let i = 1; i <= s.depth; i++) if (DEPTHS[i].fx) dl.push([DEPTHS[i].fx, 1]); g(...dl);
  if (s.trial && TRIALS[s.trial].fx) g([TRIALS[s.trial].fx, 1]);
  g(...s.techs.map(t => [TECH_BY_ID[t].fx, 1])); g(...lawFx(s));
  g(...chosen(s).filter(c => c.fx).map(c => [c.fx, 1])); g(...s.cargo.map(c => CARGO[c]).filter(c => c.fx).map(c => [c.fx, 1]));
  g(...s.perks.map(p => { const f = PERKS[p].fx; return [typeof f === 'function' ? f(s, prev, JOBS) : f, 1]; }));
  if (s.waystation) g([{ supply: 0.6 }, 1]);
  const live = Object.keys(s.active); if (live.length) g(...live.map(c => [COMMANDS[c].fx, 1]));
  if (s.corroded) g([{ mach: -s.corroded }, 1]);

  const eOn = has(s, 'power'), ratio = prev.eRatio, list = [];
  for (const id in s.b) { const b = BUILDINGS[id]; if (b.fx && s.b[id]) list.push([b.fx, s.b[id] * (b.e < 0 && eOn ? ratio : 1)]); }
  g(...list);
  const m = k => M[k] ?? 1, f = k => F[k] ?? 0, base = stormBase(s, m);
  let sev = 0;
  if (s.storming) { sev = base; const fx = {}; for (const k in B.storm.fx) fx[k] = FLAT.has(k) ? B.storm.fx[k] * sev : Math.max(-0.92, B.storm.fx[k] * sev); g([fx, 1]); }
  let eSupply = 0, eUse = 0;
  const src = { solar: B.solar * m('solar'), wind: B.wind * m('wind') * (s.storming ? 3 : 1), geo: geoOf(s), storm: s.storming ? 6 : 1 };
  if (eOn) { for (const id in s.b) { const b = BUILDINGS[id]; if (b.e > 0) eSupply += b.e * s.b[id] * (src[b.src] ?? 1) * m('energy'); else if (b.e) eUse -= b.e * s.b[id] * m('euse'); } if (SPECIES[s.species].drain) eUse += s.pop * SPECIES[s.species].drain; }
  let eRatio = eUse > 0 ? Math.min(1, eSupply / eUse) : 1; if (s.perks.includes('darkgrid')) eRatio = Math.max(eRatio, 0.65);
  const epochMul = 2 ** s.epoch, morMul = 0.5 + s.morale / 100, rate = {};
  for (const j in JOBS) { const J = JOBS[j]; rate[j] = J.rate * m(J.res) * m('all') * m('jobs') * (J.craft ? m('craft') : 1) * morMul * epochMul; }
  return { M, F, m, f, rate, epochMul, morMul, machMul: m('all') * m('mach') * epochMul, eSupply, eUse, eRatio, eOn, src, sev, sevNext: base, housing: 8 + f('housing') + f('pop'), land: Math.max(8, Math.floor(30 + 10 * s.epoch + f('land'))) };
}
const stormBase = (s, m) => (0.7 + 0.25 * Math.min(2, s.stormNo)) * m('storm') * (s.trial && TRIALS[s.trial].always ? 0.5 : 1);
export const landUsed = s => Object.values(s.b).reduce((a, b) => a + b, 0);
export function costOf(s, id, extra = 0) { const b = BUILDINGS[id], out = {}, k = b.ratio ** ((s.b[id] || 0) + extra) * s.d.m('cost') * s.scale * COST; for (const r in b.cost) out[r] = b.cost[r] * k; return out; }
export const epochCost = s => { const c = EPOCHS[s.epoch + 1]?.cost; if (!c || (s.trial && s.epoch >= (TRIALS[s.trial].epochMax ?? 9))) return null; const o = {}; for (const r in c) o[r] = c[r] * s.scale * EPOCH_COST; return o; };
export const techCost = (s, tier) => TECHS[tier].cost * s.scale * s.d.m('techcost');
export const canPay = (s, c) => Object.keys(c).every(r => s.res[r] + 1e-9 >= c[r]);
const pay = (s, c) => { for (const r in c) s.res[r] = Math.max(0, s.res[r] - c[r]); };

// ---------- a new landing, in its planning phase
// o: { seed, node, species, cargo, depth, trial, lv, sys, metaFx, rare, statute, waystation, plan }
export function newRun(o) {
  const n = o.node, s = { v: 2, phase: 'plan', rng: o.seed | 0, name: n.name, node: n.id, seed: n.seed, biome: n.biome, traits: n.traits, species: o.species, depth: o.depth, trial: o.trial || null, cargo: o.cargo,
    lv: o.lv, sys: o.sys, metaFx: o.metaFx, rare: o.rare || 0, statute: !!o.statute, waystation: !!o.waystation, scale: SCALE ** o.depth,
    t: 0, threat: 0, storming: false, stormNo: 0, corroded: 0, storms: stormsFor(o.depth, o.trial), demands: demandsFor(n, o.depth, o.sys).map(d => ({ ...d, got: 0, met: false })),
    res: {}, flow: {}, pop: 6, arrive: 0, leave: 0, morale: 55, comforted: false, starving: false, epoch: 0, grow: true,
    jobs: {}, jw: { grow: 2, drill: 3, smith: 1 }, b: {}, bw: {}, builds: 0, nextBuild: 0, bps: [], perks: [], hand: { bp: [], perk: [] }, rerolls: 0, techs: [], path: [], edicts: [], encounters: [],
    active: {}, cool: {}, grade: 0, metThreat: null, won: false, lost: false, hist: [], log: [], d: null };
  for (const r in RES) s.res[r] = 0;
  if (has(s, 'encounter')) { const pool = Object.keys(EVENTS).filter(e => !EVENTS[e].biome || EVENTS[e].biome === s.biome); s.encounters.push({ id: draw(s, pool, e => (EVENTS[e].biome ? 2.5 : 1)), pick: null }); }
  TECHS.forEach((T, i) => { if (has(s, 'research') && T.lv <= s.lv) s.path.push(o.plan?.path?.[i] && T.picks[o.plan.path[i]] ? o.plan.path[i] : Object.keys(T.picks)[0]); });
  if (has(s, 'power')) s.jw.prospect = 1; if (has(s, 'research')) s.jw.study = 1; if (has(s, 'comfort')) s.jw.artisan = 1; if (has(s, 'circuit')) s.jw.engineer = 0;
  const ew = { hab: 3, farm: 2, rig: 3, smelter: 1, commons: 1, solar: 1, resonator: 1, lab: 1 };
  for (const id of usable(s)) s.bw[id] = ew[id] ?? 1;
  if (o.plan) { for (const j in s.jw) if (o.plan.jw?.[j] != null) s.jw[j] = o.plan.jw[j]; for (const id in s.bw) if (o.plan.bw?.[id] != null) s.bw[id] = o.plan.bw[id]; }
  s.lastBw = o.plan?.bw || {};
  s.d = derive(s); s.rerolls = 1 + s.d.f('rerolls'); deal(s); replan(s);
  return s;
}
export const picksOf = s => Math.max(1, PICKS(s.lv) + s.d.f('picks')), creedsOf = s => Math.max(1, CREEDS(s.lv) + s.d.f('creeds'));
function deal(s) {
  const bp = Object.keys(BUILDINGS).filter(id => !BUILDINGS[id].ess && buildOpen(s, id) && !s.bps.includes(id) && !(BUILDINGS[id].needs === 'geo' && geoOf(s) <= 0));
  const pk = Object.keys(PERKS).filter(id => (PERKS[id].lv || 1) <= s.lv && !s.perks.includes(id)), rar = [0, 6, 3 + s.rare, 1.2 + s.rare];
  const nb = Math.max(picksOf(s) + 2, 3 + picksOf(s) + s.d.f('offers')), np = 2 + creedsOf(s);
  s.hand.bp = [...s.bps]; s.hand.perk = [...s.perks];
  while (s.hand.bp.length < nb && bp.length) s.hand.bp.push(draw(s, bp, id => (BUILDINGS[id].lv >= s.lv - 1 ? 1.6 : 1)));
  while (s.hand.perk.length < np && pk.length) s.hand.perk.push(draw(s, pk, id => rar[PERKS[id].r]));
}
export function supplies(s) { // what is in the hold once every planned choice is paid for
  const k = s.scale * s.d.m('supply'), o = { food: 80 * k, ore: 150 * k, alloy: 6 * k }, add = (g, q) => { for (const r in g) if (resOpen(s, r)) o[r] = (o[r] || 0) + g[r] * q; };
  for (const c of s.cargo) add(CARGO[c].give, s.scale); for (const c of chosen(s)) { add(c.give, s.scale); add(c.cost, -s.scale); }
  return o;
}
// Keep the planning screen's numbers true after every change
export function replan(s) {
  while (s.bps.length > picksOf(s)) dropBp(s, s.bps.at(-1));
  while (s.perks.length > creedsOf(s)) s.perks.pop();
  s.d = derive(s); s.pop = Math.max(2, 6 + s.d.f('pop')); if (s.trial && TRIALS[s.trial].popMax) s.pop = Math.min(s.pop, TRIALS[s.trial].popMax);
  const o = supplies(s); for (const r in RES) s.res[r] = Math.max(0, o[r] || 0);
  s.morale = Math.max(5, Math.min(100, moraleTarget(s).reduce((a, p) => a + p[1], 0))); assign(s); s.d = derive(s);
}
const dropBp = (s, id) => { s.bps = s.bps.filter(x => x !== id); delete s.bw[id]; };

// ---------- workers follow their shares
export function assign(s) {
  const js = Object.keys(JOBS).filter(j => jobOpen(s, j) && s.jw[j] > 0), sum = js.reduce((a, j) => a + s.jw[j], 0), out = {}; for (const j in JOBS) out[j] = 0;
  if (sum) { let left = s.pop; const part = js.map(j => { const x = s.pop * s.jw[j] / sum, n = Math.floor(x + 1e-9); out[j] = n; left -= n; return [x - n, j]; }).sort((a, b) => b[0] - a[0]); for (let i = 0; left > 0; i++, left--) out[part[i % part.length][1]]++; }
  s.jobs = out;
}

// ---------- the colony builds itself: always the building furthest behind its share
export function nextBuild(s) {
  if (landUsed(s) >= s.d.land) return null;
  const ids = usable(s).filter(id => s.bw[id] > 0).sort((a, b) => ((s.b[a] || 0) + 0.5) / s.bw[a] - ((s.b[b] || 0) + 0.5) / s.bw[b]);
  const reserve = s.grow && epochCost(s), eta = c => { let w = 0; for (const r in c) { const miss = c[r] - s.res[r]; if (miss > 0) w = Math.max(w, (s.flow[r] || 0) > 0 ? miss / s.flow[r] : Infinity); } return w; };
  if (reserve && eta(reserve) < 14) return { wait: 'epoch', eta: eta(reserve) };
  for (const id of ids) { if (id === 'hab' || id === 'longhouse') { if (s.d.housing > s.pop + 14 + s.epoch * 8) continue; } const c = costOf(s, id), w = eta(c); if (w === 0) return { id }; if (w < 4) return { id, wait: true, eta: w }; }
  return null;
}
function buildOne(s, id) { const c = costOf(s, id); if (!canPay(s, c) || landUsed(s) >= s.d.land) return false; pay(s, c); s.b[id] = (s.b[id] || 0) + 1; s.builds++; return true; }

export function say(s, text, kind = '') { s.log.unshift({ t: Math.floor(s.t), text, kind }); if (s.log.length > 30) s.log.pop(); }

// ---------- actions
const planning = s => s.phase === 'plan', running = s => s.phase === 'run' && !s.won && !s.lost, tweak = s => planning(s) || (running(s) && !(s.trial && TRIALS[s.trial].locked));
export const ACT = {
  bp(s, id) { if (!planning(s) || !s.hand.bp.includes(id)) return false; if (s.bps.includes(id)) dropBp(s, id); else { if (s.bps.length >= picksOf(s)) { if (picksOf(s) > 1) return false; dropBp(s, s.bps[0]); } s.bps.push(id); s.bw[id] = s.lastBw[id] ?? 2; } replan(s); return true; },
  perk(s, id) { if (!planning(s) || !s.hand.perk.includes(id)) return false; if (s.perks.includes(id)) s.perks = s.perks.filter(x => x !== id); else { if (s.perks.length >= creedsOf(s)) { if (creedsOf(s) > 1) return false; s.perks = []; } s.perks.push(id); } replan(s); return true; },
  reroll(s) { if (!planning(s) || s.rerolls < 1) return false; s.rerolls--; deal(s); return true; },
  encounter(s, i, k) { const e = s.encounters[i]; if (!planning(s) || !e) return false; const old = e.pick; e.pick = k; if (Object.values(supplies(s)).some(v => v < 0)) { e.pick = old; return false; } replan(s); while (s.hand.perk.length < 2 + creedsOf(s) || s.hand.bp.length < picksOf(s) + 2) { const n = s.hand.perk.length + s.hand.bp.length; deal(s); if (s.hand.perk.length + s.hand.bp.length === n) break; } return true; },
  law(s, id) { if (!planning(s) || !has(s, 'edicts')) return false; if (s.edicts.includes(id)) s.edicts = s.edicts.filter(e => e !== id); else { if (s.edicts.length >= (s.statute ? 2 : 1)) s.edicts.shift(); s.edicts.push(id); } replan(s); return true; },
  path(s, tier, id) { if (!TECHS[tier]?.picks[id] || !tweak(s) || tier >= s.path.length || tier < s.techs.length) return false; s.path[tier] = id; return true; },
  jobw(s, j, n) { if (!tweak(s) || !jobOpen(s, j)) return false; s.jw[j] = Math.max(0, Math.min(9, (s.jw[j] || 0) + n)); if (Object.keys(s.jw).every(x => !s.jw[x])) s.jw[j] = 1; assign(s); s.d = derive(s); return true; },
  buildw(s, id, n) { if (!tweak(s) || !(id in s.bw)) return false; s.bw[id] = Math.max(0, Math.min(9, s.bw[id] + n)); return true; },
  grow(s) { if (!tweak(s)) return false; s.grow = !s.grow; return true; },
  build(s, id) { return running(s) && tweak(s) && usable(s).includes(id) && buildOne(s, id); },
  command(s, id) {
    const C = COMMANDS[id]; if (!running(s) || !tweak(s) || C.lv > s.lv || (s.cool[id] || 0) > s.t) return false;
    s.cool[id] = s.t + C.cool * s.d.m('recharge'); if (C.dur) s.active[id] = s.t + C.dur;
    if (id === 'drop') for (const r in RES) { const n = Math.max(0, s.made?.[r] || 0) * 8; s.res[r] += n; count(s, r, n); }
    if (id === 'shuttles') { s.pop += Math.max(0, Math.ceil((popMax(s) - s.pop) / 2)); assign(s); }
    say(s, `${C.name}.`); return true;
  },
  start(s) { if (!planning(s)) return false; replan(s); s.phase = 'run'; s.nextBuild = 0; for (const c in COMMANDS) s.cool[c] = c === 'rally' ? 0 : 6; say(s, `Landed on ${s.name}.`); return true; },
  finish(s) { if (!running(s) || !s.grade) return false; s.won = true; return true; },
  leave(s) { s[s.grade ? 'won' : 'lost'] = true; s.fled = true; return true; },
};
const popMax = s => Math.min(Math.floor(s.d.housing), (s.trial && TRIALS[s.trial].popMax) || Infinity);
const count = (s, r, n) => { for (const d of s.demands) if (d.id === r) d.got += n; };
export const ready = s => s.bps.length >= Math.min(picksOf(s), s.hand.bp.length) && s.perks.length >= Math.min(creedsOf(s), s.hand.perk.length) && s.encounters.every(e => e.pick != null);

export function moraleTarget(s) {
  const d = s.d, p = [['Base', 52], ['Buildings, laws and world', d.f('morale')], ['Crowding', -s.pop * 0.25]];
  if (has(s, 'comfort')) p.push(['Comforts', s.comforted ? 14 : -3]);
  if (s.starving) p.push(['Hunger', -30]);
  if (d.eOn && d.eRatio < 0.95) p.push(['Power cuts', -10 * (1 - d.eRatio)]);
  return p;
}
export const needOf = (s, d) => (d.need * (DEMANDS[d.id].fixed ? (d.id === 'epoch' ? 1 : Math.max(0.5, s.d.m('demand'))) : s.d.m('demand')));
// Threat fills in about LENGTH seconds, slowly at first. These make it faster or slower:
export function threatParts(s) {
  const p = []; if (s.storming) p.push(['Storm', 0.3]); if (s.starving) p.push(['Hunger', 0.6]); if (s.morale < 45) p.push(['Low morale', (45 - s.morale) / 60]); if (s.morale > 70) p.push(['High morale', -Math.min(0.15, (s.morale - 70) / 200)]);
  return p;
}
export const threatRate = s => 100 / LENGTH * (0.45 + 0.95 * Math.min(1.3, s.t / LENGTH)) * s.d.m('threat') * (1 + threatParts(s).reduce((a, p) => a + p[1], 0));

// Seconds until threat fills if things stay as they are, storms included
export function timeLeft(s) {
  const other = threatParts(s).reduce((a, p) => a + (p[0] === 'Storm' ? 0 : p[1]), 1), m = s.d.m('threat'); let x = s.threat, t = s.t;
  while (x < 100 && t < s.t + 900) { x += 100 / LENGTH * (0.45 + 0.95 * Math.min(1.3, t / LENGTH)) * m * (other + (s.storms.some(([a, b]) => t >= a && t < b) ? 0.3 : 0)); t++; }
  return t - s.t;
}

// ---------- time
export function tick(s, dt = TICK) {
  if (!running(s)) return;
  s.t += dt; for (const c in s.active) if (s.active[c] <= s.t) delete s.active[c];
  const inStorm = s.storms.some(([a, b]) => s.t >= a && s.t < b);
  if (inStorm !== s.storming) { s.storming = inStorm; if (inStorm) say(s, `${BIOMES[s.biome].storm.name}.`, 'bad'); else { s.stormNo++; const c = rule(s.depth, 'corrosion'); if (c) s.corroded = Math.min(0.6, s.corroded + c); say(s, 'The sky clears.', 'good'); } }
  const d = (s.d = derive(s)), flow = {}, made = {}; for (const r in RES) flow[r] = made[r] = 0;
  const make = (r, n) => { flow[r] += n; made[r] += n; };
  const limit = (use, k, x) => { for (const r in use) { const need = use[r] * k * x * dt; if (need > 0) x *= Math.min(1, Math.max(0, s.res[r] + flow[r] * dt) / need); } for (const r in use) flow[r] -= use[r] * k * x; return x; };
  for (const j in JOBS) if (!JOBS[j].use) make(JOBS[j].res, s.jobs[j] * d.rate[j]);
  const stormFood = s.storming ? 1 + Math.max(-0.92, (BIOMES[s.biome].storm.fx.food || 0) * d.sev) : 1, late = [];
  for (const id in s.b) { const b = BUILDINGS[id]; if (!b.make || !s.b[id]) continue; if (b.use) { late.push(id); continue; } const k = s.b[id] * (b.e < 0 && d.eOn ? d.eRatio : 1) * d.machMul; for (const r in b.make) make(r, b.make[r] * k * d.m(r) / (b.sealed ? stormFood : 1)); }
  const eat = s.pop * 0.26 * s.scale ** 0.85 * d.epochMul ** 0.8 * (d.m('eat') <= 0.06 ? 0 : d.m('eat')); flow.food -= eat;
  // crafters use at the pace they work, before their own bonuses
  for (const j in JOBS) if (JOBS[j].use && s.jobs[j]) { const J = JOBS[j], x = limit(J.use, d.m('all') * d.m('jobs') * d.morMul * d.epochMul, s.jobs[j]); make(J.res, x * d.rate[j]); }
  for (const id of late) { const b = BUILDINGS[id], x = limit(b.use, d.machMul, s.b[id] * (b.e < 0 && d.eOn ? d.eRatio : 1)); for (const r in b.make) make(r, b.make[r] * x * d.machMul * d.m(r)); }
  if (has(s, 'comfort')) { const c = s.pop * 0.018 * s.scale ** 0.9 * d.epochMul ** 0.8; s.comforted = s.res.comfort + made.comfort * dt > c * dt * 2; if (s.comforted) flow.comfort -= c; }
  for (const r in RES) { s.res[r] = Math.max(0, s.res[r] + flow[r] * dt); count(s, r, made[r] * dt); }
  s.flow = flow; s.made = made; s.starving = s.res.food <= 0.01 && flow.food < 0;
  // people
  const mt = Math.max(0, Math.min(100, moraleTarget(s).reduce((a, p) => a + p[1], 0))); s.morale += (mt - s.morale) * Math.min(1, dt / 4);
  if (s.pop < popMax(s) && !s.starving) { s.arrive += dt / ARRIVE * d.m('arrive') * (0.5 + s.morale / 100) * (1 + s.epoch * 0.45) * (1 + s.pop / 40); while (s.arrive >= 1 && s.pop < popMax(s)) { s.arrive--; s.pop++; } assign(s); }
  if (s.starving || s.morale < 15) { s.leave += dt; if (s.leave > 5 && s.pop > 3) { s.leave = 0; s.pop--; assign(s); say(s, 'A colonist has left.', 'bad'); } } else s.leave = 0;
  // growing
  if (s.grow) { const c = epochCost(s); if (c && canPay(s, c)) { pay(s, c); s.epoch++; say(s, `${EPOCHS[s.epoch].name} reached. Everything the colony makes has doubled.`, 'good'); s.d = derive(s); } }
  if (s.t >= s.nextBuild) { let n = 0; for (let b = nextBuild(s); b?.id && !b.wait && n < 1 + s.epoch && buildOne(s, b.id); b = nextBuild(s)) n++; if (n) s.nextBuild = s.t + BUILD_GAP; }
  while (s.techs.length < s.path.length) { const c = { insight: techCost(s, s.techs.length) }; if (!canPay(s, c)) break; pay(s, c); const id = s.path[s.techs.length]; s.techs.push(id); say(s, `Researched ${TECH_BY_ID[id].name}.`, 'good'); }
  // demands and threat
  let low = Infinity, all = true, anyMade = false;
  for (const x of s.demands) {
    if (x.id === 'pop') x.got = Math.max(x.got, s.pop); if (x.id === 'build') x.got = s.builds; if (x.id === 'epoch') x.got = s.epoch; if (x.id === 'morale' && s.morale >= DEMANDS.morale.at) x.got += dt;
    const need = needOf(s, x);
    if (!x.met && x.got >= need) { x.met = true; s.threat = Math.max(0, s.threat - 8); say(s, 'Demand met. Threat falls by 8.', 'good'); }
    if (!x.met) all = false; if (!DEMANDS[x.id].fixed) { anyMade = true; low = Math.min(low, x.got / need); }
  }
  if (all) { const g = GRADES.filter(v => low >= v).length || 1; if (g > s.grade) { if (!s.grade) { s.metThreat = s.threat; say(s, 'Every demand is met. The world is yours.', 'good'); } s.grade = g; } }
  s.threat += threatRate(s) * dt;
  if (Math.floor(s.t / 2) !== Math.floor((s.t - dt) / 2)) s.hist.push([+s.threat.toFixed(1), +Math.min(...s.demands.map(x => x.got / needOf(s, x))).toFixed(3)]);
  if (s.threat >= 100) { s.threat = 100; if (s.grade) s.won = true; else s.lost = true; }
}
export const progress = s => s.demands.reduce((a, x) => a + Math.min(1, x.got / needOf(s, x)), 0) / s.demands.length;

// Play the plan forward without touching it. until: seconds
export function forecast(s, until) {
  const c = JSON.parse(JSON.stringify({ ...s, d: null, log: [], hist: [] })); c.d = derive(c); if (c.phase === 'plan') ACT.start(c);
  let hungry = null, dark = null, n = 0; while (running(c) && c.t < until && n++ < 2000) { tick(c, 0.5); if (c.starving && hungry === null) hungry = c.t; if (c.d.eOn && c.d.eRatio < 0.8 && dark === null) dark = c.t; }
  return { t: c.t, end: c.won || c.lost, won: c.won || c.grade > 0, grade: c.grade, pop: c.pop, builds: c.builds, epoch: c.epoch, morale: c.morale, flow: c.flow, made: c.made, hungry, dark, demands: c.demands.map(x => x.got / needOf(c, x)) };
}
