// Everything that outlives a landing: the sector map, the Ark, essences, shards.
import { ARK, GARDEN, MASTERY, SHARDS, TRIALS, BIOMES, TRAITS, SYSTEMS, MILESTONES, CARGO, SPECIES, DEPTHS_PER_SECTOR, MAX_DEPTH } from './data.js';
import { newRun, rnd, goal, SCALE } from './engine.js';

export const MAX_LV = 18;
export const xpFor = lv => Math.round(15 * lv ** 1.55);
export const levelOf = m => { let lv = 1, x = m.xp; while (lv < MAX_LV && x >= xpFor(lv)) { x -= xpFor(lv); lv++; } return { lv, into: x, need: xpFor(lv) }; };
export const systems = lv => Object.keys(SYSTEMS).filter(k => +k <= lv).map(k => SYSTEMS[k][0]);
export const rewardMul = depth => 1.62 ** depth;

const A = ['Vel', 'Or', 'Kas', 'Thal', 'Min', 'Qua', 'Ser', 'Ub', 'Ny', 'Pel', 'Dra', 'Ish', 'Cor', 'Lum', 'Har', 'Eo'], B = ['ara', 'ion', 'eth', 'uma', 'ix', 'ovar', 'une', 'ast', 'iri', 'ond', 'essa', 'ule'];

export function newSector(n, seed) {
  const s = { rng: seed | 0 }, nodes = [], links = [], cols = [1, 2, 3, 3, 2, 1], names = new Set();
  const biomes = Object.keys(BIOMES); let bag = [];
  const early = n === 1 ? ['verdant', 'dune', 'volcanic'] : null;
  cols.forEach((c, x) => {
    for (let i = 0; i < c; i++) {
      if (!bag.length) bag = [...biomes];
      let k = Math.floor(rnd(s) * bag.length);
      let biome = early && x < 2 ? early[nodes.length] : bag.splice(k, 1)[0];
      if (early && x < 2) bag = bag.filter(b => b !== biome);
      let name; do name = A[Math.floor(rnd(s) * A.length)] + B[Math.floor(rnd(s) * B.length)]; while (names.has(name)); names.add(name);
      const pool = Object.keys(TRAITS), traits = [], cnt = n === 1 && x === 0 ? 0 : x === 5 ? 3 : 1 + (rnd(s) < 0.25 + 0.12 * x ? 1 : 0);
      while (traits.length < cnt) { const t = pool.splice(Math.floor(rnd(s) * pool.length), 1)[0]; if ((t === 'springs' || t === 'quiet' || t === 'veins') && x === 5) continue; traits.push(t); }
      nodes.push({ id: nodes.length, x, y: (i + 0.5) / c + (rnd(s) - 0.5) * 0.12, dx: (rnd(s) - 0.5) * 0.35, name, biome, traits, seed: Math.floor(rnd(s) * 1e9), won: null, charter: null, tries: 0, gate: x === 5 });
    }
  });
  const col = x => nodes.filter(a => a.x === x), link = (a, b) => { if (!links.some(l => l[0] === a.id && l[1] === b.id)) links.push([a.id, b.id]); };
  for (let x = 1; x < cols.length; x++) {
    const L = col(x - 1), R = col(x);
    R.forEach(b => link(L.reduce((p, q) => (Math.abs(q.y - b.y) < Math.abs(p.y - b.y) ? q : p)), b));
    L.forEach(a => { if (!links.some(l => l[0] === a.id)) link(a, R.reduce((p, q) => (Math.abs(q.y - a.y) < Math.abs(p.y - a.y) ? q : p))); });
    if (L.length > 1 && R.length > 1) { const a = L[Math.floor(rnd(s) * L.length)], b = R[Math.floor(rnd(s) * R.length)]; link(a, b); }
  }
  return { n, nodes, links };
}

export function newMeta(seed = (Math.random() * 2 ** 31) | 0) {
  return { v: 2, seed, rng: seed, xp: 0, echo: 0, ess: { verdant: 0, dune: 0, glacial: 0, volcanic: 0, tidal: 0, hollow: 0 }, shards: 0,
    ark: {}, garden: [], mastery: {}, shard: {}, trials: {}, miles: [], maxDepth: 0, finished: false,
    sector: newSector(1, seed), stats: { runs: 0, wins: 0, time: 0, best: null, jumps: 0 }, last: null, seenLv: 1 };
}
export const neighbours = (m, id) => m.sector.links.filter(l => l.includes(id)).map(l => m.sector.nodes[l[0] === id ? l[1] : l[0]]);
export const sectorCap = m => Math.min(MAX_DEPTH, m.sector.n * DEPTHS_PER_SECTOR);
export const gateNeed = m => 6 + Math.min(3, m.sector.n);
export const settled = m => m.sector.nodes.filter(n => n.won != null);
export const depthLimit = m => Math.min(m.maxDepth, sectorCap(m));
export function reachable(m, n) {
  if (n.gate) return gateReady(m);
  return n.x === 0 || n.won != null || neighbours(m, n.id).some(o => o.won != null);
}
export const gateReady = m => settled(m).length >= gateNeed(m) && m.maxDepth >= sectorCap(m);

// ---------- permanent effects handed to a landing
export const legacyMul = n => (1 + 0.15 * n.won) * (n.charter === 'industry' ? 2 : 1);
export function metaFx(m) {
  const out = [], add = (def, lvl) => { if (!def.fx || !lvl) return; if (def.pow) { const mul = {}; for (const k in def.fx) mul[k] = (1 + def.fx[k]) ** lvl; out.push({ mul }); } else { const fx = {}; for (const k in def.fx) fx[k] = def.fx[k] * lvl; out.push({ fx }); } };
  for (const id in m.ark) add(ARK[id], m.ark[id]);
  for (const id in m.shard) add(SHARDS[id], m.shard[id]);
  for (const id in m.mastery) add(MASTERY[id], m.mastery[id]);
  const join = l => { const fx = {}; for (const [f, k] of l) for (const key in f) fx[key] = (fx[key] || 0) + f[key] * k; if (l.length) out.push({ fx }); };
  join(m.garden.map(g => [GARDEN[g].fx, 1]));
  join(Object.keys(m.trials).map(t => [TRIALS[t].reward, 1]));
  join(settled(m).map(n => [BIOMES[n.biome].legacy, legacyMul(n)]));
  if (m.miles.length) out.push({ fx: { all: 0.02 * m.miles.length } });
  return out;
}
// How well the Ark's permanent bonuses match what a depth asks for. 1 is an even fight.
export function strength(m, depth) {
  const p = { all: 1, jobs: 1, mach: 1, food: 1, ore: 1, alloy: 1 };
  for (const l of metaFx(m)) for (const k in p) p[k] *= l.mul?.[k] ?? 1 + (l.fx?.[k] || 0);
  return p.all * Math.sqrt(p.jobs * p.mach) * Math.cbrt(p.food * p.ore * p.alloy) / SCALE ** depth;
}
export const cargoSlots = m => (levelOf(m).lv >= 2 ? 1 : 0) + (m.ark.cargo || 0);
export const cargoOpen = m => { const sys = systems(levelOf(m).lv), need = { prism: 'power', archive: 'research', luxuries: 'comfort', relic: 'survey' }; return Object.keys(CARGO).filter(c => !need[c] || sys.includes(need[c])); };
export const speciesOpen = m => Object.keys(SPECIES).filter(k => k === 'terran' || m.ark['s_' + k]);

export function launch(m, id, { species = 'terran', cargo = [], depth = 0, trial = null } = {}) {
  const n = m.sector.nodes[id], lv = levelOf(m).lv, a = m.ark, sh = m.shard;
  n.tries++;
  return newRun({ seed: (Math.random() * 2 ** 31) | 0, name: n.name, node: id, biome: n.biome, traits: n.traits, species, cargo: cargo.slice(0, cargoSlots(m)), trial,
    depth: n.gate ? sectorCap(m) : depth, lv, sys: systems(lv), metaFx: metaFx(m), start: a.hold ? { ore: 12 * a.hold, food: 15 * a.hold } : null,
    extraBp: sh.ancestral || 0, extraPerk: sh.creed || 0, rare: sh.rare || 0,
    flags: { foremen: !!a.foremen, steward: !!a.steward, crafter: !!a.crafter, thesis: a.thesis || 0, statute: !!sh.statute, waystation: neighbours(m, id).some(o => o.charter === 'waystation') } });
}

// ---------- what a landing pays
export const echoMul = m => 1 + SHARDS.chorus.fx.echo * (m.shard.chorus || 0);
export const danger = n => 1 + n.traits.reduce((a, t) => a + TRAITS[t].w, 0) + (n.gate ? 0.5 : 0);
export function rewards(m, r) {
  const n = m.sector.nodes[r.node], part = r.won ? 1 : 0.4 * Math.min(1, r.stab / goal(r));
  const swift = r.won && r.t < 600 ? 0.25 : 0, mul = rewardMul(r.depth) * danger(n) * (1 + swift) * echoMul(m);
  return { echo: Math.round(12 * mul * part), ess: Math.round(4 * (1 + r.depth * 0.55) ** 1.25 * danger(n) * part * (1 + swift) * (r.won && n.won == null ? 1.5 : 1)), xp: Math.round(30 * (1 + 0.3 * r.depth) * (r.won ? 1 : 0.35 + 0.25 * Math.min(1, r.stab / goal(r)))), swift };
}
export function finish(m, r, charter) {
  const n = m.sector.nodes[r.node], w = rewards(m, r), before = levelOf(m).lv;
  m.echo += w.echo; m.ess[r.biome] += w.ess; m.xp += w.xp; m.stats.runs++; m.stats.time += r.t;
  if (r.won) {
    m.stats.wins++; n.won = Math.max(n.won ?? 0, r.depth); if (charter) n.charter = charter;
    if (r.depth >= m.maxDepth) m.maxDepth = Math.min(MAX_DEPTH, r.depth + 1);
    if (r.trial) m.trials[r.trial] = 1;
    if (!m.stats.best || r.t < m.stats.best) m.stats.best = r.t;
    if (n.gate && r.depth >= MAX_DEPTH) m.finished = true;
  }
  const fresh = checkMiles(m, r);
  return { ...w, levels: Array.from({ length: levelOf(m).lv - before }, (_, i) => before + 1 + i), miles: fresh };
}
export function checkMiles(m, r) { const out = []; for (const id in MILESTONES) if (!m.miles.includes(id) && MILESTONES[id].ok(m, r)) { m.miles.push(id); out.push(id); } return out; }

// ---------- colonies work while you play, and for a while when you do not
export function income(m) { // per minute
  const lanes = 1 + 0.2 * (m.ark.lanes || 0), e = { echo: 0, ess: {} };
  for (const n of settled(m)) {
    const nb = neighbours(m, n.id).filter(o => o.won != null).length, k = lanes * (1 + 0.15 * nb) * (n.charter === 'trade' ? 3 : 1);
    e.echo += 12 * rewardMul(n.won) * 0.006 * k * echoMul(m); e.ess[n.biome] = (e.ess[n.biome] || 0) + 4 * (1 + n.won * 0.55) ** 1.25 * 0.006 * k;
  }
  return e;
}
export function earn(m, minutes) { const i = income(m); m.echo += i.echo * minutes; for (const b in i.ess) m.ess[b] += i.ess[b] * minutes; return { echo: i.echo * minutes, ess: i.ess }; }
export const awayCap = m => 60 * (2 + 2 * (m.shard.sleep || 0)); // minutes

// ---------- shops
export const price = (def, lvl) => Math.ceil(def.cost * def.ratio ** lvl);
export function buyArk(m, id) { const d = ARK[id], l = m.ark[id] || 0, p = price(d, l); if (l >= d.max || m.echo < p || (d.lv || 1) > levelOf(m).lv) return false; m.echo -= p; m.ark[id] = l + 1; return true; }
export function buyShard(m, id) { const d = SHARDS[id], l = m.shard[id] || 0, p = price(d, l); if (l >= d.max || m.shards < p) return false; m.shards -= p; m.shard[id] = l + 1; return true; }
export const masteryPrice = (m, b) => Math.ceil(5 * 1.32 ** (m.mastery[b] || 0));
export function buyMastery(m, b) { const p = masteryPrice(m, b); if (m.ess[b] < p) return false; m.ess[b] -= p; m.mastery[b] = (m.mastery[b] || 0) + 1; return true; }
export function buyGarden(m, id) { const c = GARDEN[id].cost; if (m.garden.includes(id) || Object.keys(c).some(b => m.ess[b] < c[b])) return false; for (const b in c) m.ess[b] -= c[b]; m.garden.push(id); return true; }

// ---------- leaving a sector
export const gateWon = m => m.sector.nodes.some(n => n.gate && n.won != null);
export const jumpShards = m => 1 + m.sector.n + Math.floor(settled(m).length / 3) + (settled(m).length >= m.sector.nodes.length ? 1 : 0);
export function jump(m) {
  if (!gateWon(m)) return false;
  m.shards += jumpShards(m); m.stats.jumps++;
  m.sector = newSector(m.sector.n + 1, (Math.random() * 2 ** 31) | 0); checkMiles(m, null); return true;
}
