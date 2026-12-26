// The rules of a single landing. No DOM in here: the simulator runs this file too.
// A landing has two phases: 'plan' (spend matter, split the crew, no clock) and 'run' (the first year).
import { RES, JOBS, FLAT, BUILDINGS, EPOCHS, TECHS, EDICTS, COMMANDS, BIOMES, TRAITS, SPECIES, CARGO, PERKS, EVENTS, DEMANDS, DEPTHS, TRIALS, PICKS, CREEDS } from './data.js';

export const SCALE = 1.7;              // how much more is asked for per depth
export const YEAR = 25;                // seconds in a colony's first year
export const MATTER = 100;             // building budget before bonuses
export const EPOCH_COST = 1, ARRIVE = 1.3, DEMAND = 1, GROWTH = 0.05; // balance knobs over data.js
export const TICK = 0.125;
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
export const buildOpen = (s, id) => { const b = BUILDINGS[id]; return b.lv <= s.lv && Object.keys({ ...b.make, ...b.use }).every(r => resOpen(s, r)); };
export const usable = s => Object.keys(BUILDINGS).filter(id => buildOpen(s, id) && (BUILDINGS[id].ess || s.bps.includes(id)));
export const geoOf = s => BIOMES[s.biome].geo + s.traits.reduce((a, t) => a + (TRAITS[t].geo || 0), 0);

// Storms are known in advance, as [start, end] parts of the year
export function stormsFor(depth, trial) {
  if (trial && TRIALS[trial].always) return [[0, 1]];
  const k = 1 + rule(depth, 'stormLen'), l = [[0.25, 0.25 + 0.11 * k], [0.58, 0.58 + 0.13 * k]];
  if (rule(depth, 'storms')) l.push([0.86, Math.min(1, 0.86 + 0.09 * k)]);
  return l;
}
// A world always asks for the same things at the same depth, so a build can be improved on
export function demandsFor(node, depth, sys) {
  const s = { rng: (node.seed ^ 0x51ED27) | 0 }, S = { sys }, B = BIOMES[node.biome], n = 3 + rule(depth, 'demands');
  let made = Object.keys(DEMANDS).filter(k => DEMANDS[k].res && resOpen(S, DEMANDS[k].res)), fixed = ['pop', 'morale', 'epoch'];
  const out = [{ id: 'feed', need: 1 }], push = k => {
    const D = DEMANDS[k], v = 0.85 + rnd(s) * 0.3;
    out.push({ id: k, need: D.res ? D.base * v * SCALE ** depth * DEMAND * Math.min(1, 0.6 + 0.1 * depth) : k === 'epoch' ? D.base + (depth >= 8 ? 1 : 0) - (depth < 2 ? 1 : 0) : Math.round(D.base * v * (1 + depth * 0.02)) });
  };
  const want = B.wants.filter(k => made.includes(k)); push(draw(s, want.length ? want : [...made])); made = made.filter(k => k !== out[1].id);
  while (out.length < n) { const fromFixed = out.length === 2 ? rnd(s) < 0.6 : !made.length || (rnd(s) < 0.35 && fixed.length > 1); push(fromFixed ? draw(s, fixed) : draw(s, made)); }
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
  if (s.waystation) g([{ supply: 0.15 }, 1]);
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
  const epochMul = 2 ** s.epoch, boom = Math.exp(GROWTH * m('growth') * s.t), morMul = 0.5 + s.morale / 100, rate = {};
  for (const j in JOBS) { const J = JOBS[j]; rate[j] = J.rate * m(J.res) * m('all') * boom * m('jobs') * (J.craft ? m('craft') : 1) * morMul * epochMul; }
  return { M, F, m, f, rate, epochMul, morMul, boom, machMul: m('all') * m('mach') * epochMul * boom, eSupply, eUse, eRatio, eOn, src, sev, sevNext: base, housing: 8 + f('housing') + f('pop') };
}
const stormBase = (s, m) => (0.7 + 0.25 * Math.min(2, s.stormNo)) * m('storm') * (s.trial && TRIALS[s.trial].always ? 0.5 : 1);
// ---------- matter: a fixed budget that pays for every building before the landing
export const budget = s => Math.max(20, Math.floor(MATTER * s.d.m('supply') + s.d.f('matter')));
export const priceOf = (s, id, n = s.b[id] || 0) => Math.max(1, Math.round(BUILDINGS[id].price * BUILDINGS[id].ratio ** n * s.d.m('cost')));
export const spent = s => { let x = 0; for (const id in s.b) for (let i = 0; i < s.b[id]; i++) x += priceOf(s, id, i); return x; };
export const matterLeft = s => budget(s) - spent(s);
export const epochCost = s => { const c = EPOCHS[s.epoch + 1]?.cost; if (!c || (s.trial && s.epoch >= (TRIALS[s.trial].epochMax ?? 9))) return null; const o = {}; for (const r in c) o[r] = c[r] * s.scale * EPOCH_COST; return o; };
export const techCost = (s, tier) => TECHS[tier].cost * s.scale * s.d.m('techcost');
export const canPay = (s, c) => Object.keys(c).every(r => s.res[r] + 1e-9 >= c[r]);
const pay = (s, c) => { for (const r in c) s.res[r] = Math.max(0, s.res[r] - c[r]); };

// ---------- a new landing, in its planning phase
// o: { seed, node, species, cargo, depth, trial, lv, sys, metaFx, rare, statute, waystation, plan, again }
export const STARTER = { hab: 1, farm: 1, rig: 2, smelter: 1 };
export function newRun(o) {
  const n = o.node, s = { v: 3, phase: 'plan', rng: o.seed | 0, name: n.name, node: n.id, seed: n.seed, biome: n.biome, traits: n.traits, species: o.species, depth: o.depth, trial: o.trial || null, cargo: o.cargo,
    lv: o.lv, sys: o.sys, metaFx: o.metaFx, rare: o.rare || 0, statute: !!o.statute, waystation: !!o.waystation, scale: SCALE ** o.depth,
    t: 0, year: YEAR, storming: false, stormNo: 0, corroded: 0, storms: [], demands: demandsFor(n, o.depth, o.sys).map(d => ({ ...d, got: 0, met: false })),
    res: {}, flow: {}, pop: 6, arrive: 0, leave: 0, fled: 0, morale: 55, comforted: false, starving: false, surplus: 0, epoch: 0,
    jobs: {}, jw: { grow: 2, drill: 3, smith: 1 }, b: {}, bps: [], perks: [], hand: { bp: [], perk: [] }, rerolls: 0, techs: [], path: [], edicts: [], encounters: [],
    active: {}, cool: {}, grade: 0, metAt: null, won: false, lost: false, hist: [], log: [], d: null };
  for (const r in RES) s.res[r] = 0;
  if (has(s, 'encounter')) { const pool = Object.keys(EVENTS).filter(e => !EVENTS[e].biome || EVENTS[e].biome === s.biome); s.encounters.push({ id: draw(s, pool, e => (EVENTS[e].biome ? 2.5 : 1)), pick: null }); }
  TECHS.forEach((T, i) => { if (has(s, 'research') && T.lv <= s.lv) s.path.push(o.plan?.path?.[i] && T.picks[o.plan.path[i]] ? o.plan.path[i] : Object.keys(T.picks)[0]); });
  if (has(s, 'power')) s.jw.prospect = 1; if (has(s, 'research')) s.jw.study = 1; if (has(s, 'comfort')) s.jw.artisan = 1; if (has(s, 'circuit')) s.jw.engineer = 0;
  if (o.plan) for (const j in s.jw) if (o.plan.jw?.[j] != null) s.jw[j] = o.plan.jw[j];
  if (!o.again) { // never start with nobody on something the world asks for, or on what that is made of
    const man = r => { const j = Object.keys(JOBS).find(x => JOBS[x].res === r); if (!s.jw[j]) s.jw[j] = 1; Object.keys(JOBS[j].use || {}).forEach(man); };
    s.demands.forEach(x => DEMANDS[x.id].res && man(DEMANDS[x.id].res));
  }
  s.d = derive(s); s.rerolls = 1 + s.d.f('rerolls');
  const A = o.again; // a second try at the same world starts from the plan that failed
  if (A) {
    s.encounters.forEach((e, i) => { if (A.encounters[i]?.id === e.id) e.pick = A.encounters[i].pick; });
    s.edicts = has(s, 'edicts') ? A.edicts.filter(e => EDICTS[e]).slice(0, s.statute ? 2 : 1) : []; s.d = derive(s);
    s.hand = { bp: A.hand.bp.filter(id => BUILDINGS[id] && buildOpen(s, id)), perk: A.hand.perk.filter(id => PERKS[id]) };
    s.bps = A.bps.filter(id => s.hand.bp.includes(id)); s.perks = A.perks.filter(id => s.hand.perk.includes(id));
  }
  deal(s, !!A); s.b = { ...(o.plan?.b || STARTER) }; replan(s);
  return s;
}
export const picksOf = s => Math.max(1, PICKS(s.lv) + s.d.f('picks')), creedsOf = s => Math.max(1, CREEDS(s.lv) + s.d.f('creeds'));
function deal(s, keep) { // keep: only add what is missing from the hand
  if (!keep) s.hand = { bp: [...s.bps], perk: [...s.perks] };
  const bp = Object.keys(BUILDINGS).filter(id => !BUILDINGS[id].ess && buildOpen(s, id) && !s.hand.bp.includes(id) && !(BUILDINGS[id].needs === 'geo' && geoOf(s) <= 0));
  const pk = Object.keys(PERKS).filter(id => (PERKS[id].lv || 1) <= s.lv && !s.hand.perk.includes(id)), rar = [0, 6, 3 + s.rare, 1.2 + s.rare];
  const nb = Math.max(picksOf(s) + 2, 3 + picksOf(s) + s.d.f('offers')), np = 2 + creedsOf(s);
  while (s.hand.bp.length < nb && bp.length) s.hand.bp.push(draw(s, bp, id => (BUILDINGS[id].lv >= s.lv - 1 ? 1.6 : 1)));
  while (s.hand.perk.length < np && pk.length) s.hand.perk.push(draw(s, pk, id => rar[PERKS[id].r]));
}
// Keep the planning screen's numbers true after every change
export function replan(s) {
  s.d = derive(s);
  while (s.bps.length > picksOf(s)) s.bps.pop();
  while (s.perks.length > creedsOf(s)) s.perks.pop();
  const ok = usable(s); for (const id in s.b) if (!ok.includes(id) || s.b[id] <= 0) delete s.b[id];
  s.d = derive(s);
  while (matterLeft(s) < 0) { const id = Object.keys(s.b).sort((a, b) => priceOf(s, b, s.b[b] - 1) - priceOf(s, a, s.b[a] - 1))[0]; if (!id) break; if (!--s.b[id]) delete s.b[id]; }
  s.pop = Math.max(2, 6 + s.d.f('pop')); if (s.trial && TRIALS[s.trial].popMax) s.pop = Math.min(s.pop, TRIALS[s.trial].popMax);
  s.year = YEAR * s.d.m('year'); s.storms = stormsFor(s.depth, s.trial).map(([a, b]) => [a * s.year, b * s.year]);
  for (const r in RES) s.res[r] = 0; s.res.food = eatOf(s) * 5;
  s.morale = Math.max(5, Math.min(100, moraleTarget(s).reduce((a, p) => a + p[1], 0))); assign(s); s.d = derive(s); s.d = derive(s);
}
export const eatOf = s => s.pop * 0.26 * s.scale ** 0.85 * s.d.epochMul ** 0.8 * (s.d.m('eat') <= 0.06 ? 0 : s.d.m('eat'));

// ---------- workers follow their shares
export function assign(s) {
  const js = Object.keys(JOBS).filter(j => jobOpen(s, j) && s.jw[j] > 0), sum = js.reduce((a, j) => a + s.jw[j], 0), out = {}; for (const j in JOBS) out[j] = 0;
  if (sum) { let left = s.pop; const part = js.map(j => { const x = s.pop * s.jw[j] / sum, n = Math.floor(x + 1e-9); out[j] = n; left -= n; return [x - n, j]; }).sort((a, b) => b[0] - a[0]); for (let i = 0; left > 0; i++, left--) out[part[i % part.length][1]]++; }
  s.jobs = out;
}

export function say(s, text, kind = '') { s.log.unshift({ t: s.t, text, kind }); if (s.log.length > 20) s.log.pop(); }

// ---------- actions
const planning = s => s.phase === 'plan', running = s => s.phase === 'run' && !s.won && !s.lost, tweak = s => planning(s) || (running(s) && !(s.trial && TRIALS[s.trial].locked));
const toggle = (list, id, max) => { if (list.includes(id)) list.splice(list.indexOf(id), 1); else { if (list.length >= max) { if (max > 1) return false; list.pop(); } list.push(id); } return true; };
export const ACT = {
  bp(s, id) { if (!planning(s) || !s.hand.bp.includes(id) || !toggle(s.bps, id, picksOf(s))) return false; replan(s); return true; },
  perk(s, id) { if (!planning(s) || !s.hand.perk.includes(id) || !toggle(s.perks, id, creedsOf(s))) return false; replan(s); return true; },
  reroll(s) { if (!planning(s) || s.rerolls < 1) return false; s.rerolls--; deal(s); return true; },
  encounter(s, i, k) { const e = s.encounters[i]; if (!planning(s) || !e) return false; e.pick = k; replan(s); deal(s, true); return true; },
  law(s, id) { if (!planning(s) || !has(s, 'edicts')) return false; if (s.edicts.includes(id)) s.edicts = s.edicts.filter(e => e !== id); else { if (s.edicts.length >= (s.statute ? 2 : 1)) s.edicts.shift(); s.edicts.push(id); } replan(s); return true; },
  path(s, tier, id) { if (!TECHS[tier]?.picks[id] || !planning(s) || tier >= s.path.length) return false; s.path[tier] = id; return true; },
  place(s, id, n) { if (!planning(s) || !usable(s).includes(id) || (n > 0 && matterLeft(s) < priceOf(s, id)) || (n < 0 && !s.b[id])) return false; s.b[id] = (s.b[id] || 0) + Math.sign(n); replan(s); return true; },
  clear(s) { if (!planning(s)) return false; s.b = {}; replan(s); return true; },
  jobw(s, j, n) { if (!tweak(s) || !jobOpen(s, j)) return false; s.jw[j] = Math.max(0, Math.min(9, (s.jw[j] || 0) + n)); if (Object.keys(s.jw).every(x => !s.jw[x])) s.jw[j] = 1; assign(s); s.d = derive(s); return true; },
  command(s, id) {
    const C = COMMANDS[id]; if (!running(s) || !tweak(s) || C.lv > s.lv || (s.cool[id] || 0) > s.t) return false;
    s.cool[id] = s.t + C.cool * s.d.m('recharge'); if (C.dur) s.active[id] = s.t + C.dur;
    if (id === 'drop') for (const r in RES) { const n = Math.max(0, s.made?.[r] || 0) * 2; s.res[r] += n; count(s, r, n); }
    if (id === 'shuttles') { s.pop += Math.max(0, Math.ceil((popMax(s) - s.pop) / 2)); assign(s); }
    say(s, `${C.name}.`); return true;
  },
  start(s) { if (!planning(s)) return false; replan(s); s.phase = 'run'; for (const c in COMMANDS) s.cool[c] = 0; say(s, `Touchdown on ${s.name}.`); return true; },
  leave(s) { s.lost = true; s.left = true; return true; },
};
const popMax = s => Math.min(Math.floor(s.d.housing), (s.trial && TRIALS[s.trial].popMax) || Infinity);
const count = (s, r, n) => { for (const d of s.demands) if (d.id === r) d.got += n; };
export const ready = s => s.bps.length >= Math.min(picksOf(s), s.hand.bp.length) && s.perks.length >= Math.min(creedsOf(s), s.hand.perk.length) && s.encounters.every(e => e.pick != null);

export function moraleTarget(s) {
  const d = s.d, p = [['Base', 57], ['Buildings, laws and world', d.f('morale')], ['Crowding', -s.pop * 0.25]];
  if (has(s, 'comfort')) p.push(['Comforts', s.comforted ? 14 : -3]);
  if (s.starving) p.push(['Hunger', -30]);
  if (d.eOn && d.eRatio < 0.95) p.push(['Power cuts', -10 * (1 - d.eRatio)]);
  return p;
}
export const needOf = (s, d) => (['feed', 'epoch'].includes(d.id) ? d.need : d.need * (DEMANDS[d.id].fixed ? Math.max(0.5, s.d.m('demand')) : s.d.m('demand')));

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
  const eat = eatOf(s); flow.food -= eat;
  // crafters use at the pace they work, before their own bonuses
  for (const j in JOBS) if (JOBS[j].use && s.jobs[j]) { const J = JOBS[j], x = limit(J.use, d.m('all') * d.boom * d.m('jobs') * d.morMul * d.epochMul, s.jobs[j]); make(J.res, x * d.rate[j]); }
  for (const id of late) { const b = BUILDINGS[id], x = limit(b.use, d.machMul, s.b[id] * (b.e < 0 && d.eOn ? d.eRatio : 1)); for (const r in b.make) make(r, b.make[r] * x * d.machMul * d.m(r)); }
  if (has(s, 'comfort')) { const c = s.pop * 0.018 * s.scale ** 0.9 * d.epochMul ** 0.8; s.comforted = s.res.comfort + made.comfort * dt > c * dt * 2; if (s.comforted) flow.comfort -= c; }
  for (const r in RES) { s.res[r] = Math.max(0, s.res[r] + flow[r] * dt); count(s, r, made[r] * dt); }
  s.flow = flow; s.made = made; s.starving = s.res.food <= 0.01 && flow.food < 0;
  s.surplus += (flow.food / Math.max(0.01, eat) - s.surplus) * Math.min(1, dt / 0.8); // food left over, as a share of what is eaten
  // people
  const mt = Math.max(0, Math.min(100, moraleTarget(s).reduce((a, p) => a + p[1], 0))); s.morale += (mt - s.morale) * Math.min(1, dt / 1.2);
  if (s.pop < popMax(s) && !s.starving) { s.arrive += dt / ARRIVE * d.m('arrive') * (0.5 + s.morale / 100) * (1 + s.epoch * 0.3); while (s.arrive >= 1 && s.pop < popMax(s)) { s.arrive--; s.pop++; } assign(s); }
  if (s.starving || s.morale < 15) { s.leave += dt; if (s.leave > 1 && s.pop > 2) { s.leave = 0; s.pop--; s.fled++; assign(s); say(s, s.starving ? 'Hungry. A colonist has left.' : 'Miserable. A colonist has left.', 'bad'); } } else s.leave = 0;
  // the colony grows as soon as it has what the next stage takes
  const c = epochCost(s); if (c && canPay(s, c)) { pay(s, c); s.epoch++; say(s, `${EPOCHS[s.epoch].name}. Output doubles.`, 'good'); s.d = derive(s); }
  while (s.techs.length < s.path.length) { const c = { insight: techCost(s, s.techs.length) }; if (!canPay(s, c)) break; pay(s, c); const id = s.path[s.techs.length]; s.techs.push(id); say(s, `${TECH_BY_ID[id].name}.`, 'good'); }
  check(s, dt);
  if (Math.floor(s.t * 4) !== Math.floor((s.t - dt) * 4)) s.hist.push(s.demands.map(x => +Math.min(1, x.got / needOf(s, x)).toFixed(3)));
  if (s.t >= s.year) { if (s.grade) s.won = true; else s.lost = true; }
}
// The colony stands on its own while every goal is met, food included
function check(s, dt) {
  let low = Infinity, all = true;
  for (const x of s.demands) {
    if (x.id === 'feed') x.got = Math.max(0, Math.min(1, 1 + s.surplus)); if (x.id === 'pop') x.got = Math.max(x.got, s.pop); if (x.id === 'epoch') x.got = s.epoch; if (x.id === 'morale' && s.morale >= DEMANDS.morale.at) x.got += dt;
    const need = needOf(s, x), met = x.got >= need - 1e-9; if (met && !x.met && x.id !== 'feed') say(s, 'Goal met.', 'good'); x.met = met; if (!met) all = false; if (!DEMANDS[x.id].fixed) low = Math.min(low, x.got / need);
  }
  s.grade = all ? GRADES.filter(v => low >= v).length || 1 : 0; if (s.grade && s.metAt === null) { s.metAt = s.t; say(s, 'The colony stands on its own.', 'good'); }
}
export const progress = s => s.demands.reduce((a, x) => a + Math.min(1, x.got / needOf(s, x)), 0) / s.demands.length;

// Play the plan forward without touching it. until: seconds
export function forecast(s, until = Infinity) {
  const c = JSON.parse(JSON.stringify({ ...s, d: null, log: [], hist: [] })); if (c.phase === 'plan') { c.d = derive(c); ACT.start(c); }
  let hungry = null, dark = null; while (running(c) && c.t < until) { tick(c, 0.25); if (c.starving && hungry === null) hungry = c.t; if (c.d.eOn && c.d.eRatio < 0.8 && dark === null) dark = c.t; }
  return { t: c.t, end: c.won || c.lost, won: c.won, grade: c.grade, pop: c.pop, fled: c.fled, epoch: c.epoch, morale: c.morale, flow: c.flow, made: c.made || {}, hungry, dark, demands: c.demands.map(x => x.got / needOf(c, x)) };
}
