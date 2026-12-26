import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as E from '../js/engine.js';
import * as M from '../js/meta.js';
import { planHtml, runHtml } from '../js/landing.js';
import { homeHtml, summaryHtml } from '../js/home.js';
import { plan, juggle, play } from '../tools/bot.mjs';
import { readFileSync } from 'node:fs';

const late = seed => { const m = M.newMeta(seed); m.xp = 1e6; m.maxDepth = 20; m.sector.n = 5; for (const id in D.ARK) m.ark[id] = Math.min(D.ARK[id].max, 3); m.ark.crews = 28; m.shard.memory = 6; return m; };

test('every effect key in the data has a label, and every id exists', () => {
  const known = k => assert.ok(D.FX_TEXT[k], `no label for effect "${k}"`);
  const fx = o => Object.keys(o || {}).forEach(known), res = o => Object.keys(o || {}).forEach(r => assert.ok(D.RES[r], r));
  for (const b of Object.values(D.BUILDINGS)) { fx(b.fx); assert.ok(b.price > 0 && b.ratio > 1); res(b.make); res(b.use); }
  for (const set of [D.TRAITS, D.SPECIES, D.EDICTS, D.COMMANDS, D.CARGO, D.ARK, D.SHARDS, D.GARDEN, D.MASTERY]) for (const x of Object.values(set)) fx(x.fx);
  for (const t of D.TECHS) for (const x of Object.values(t.picks)) fx(x.fx);
  for (const b of Object.values(D.BIOMES)) { fx(b.fx); fx(b.storm.fx); fx(b.legacy); }
  for (const p of Object.values(D.PERKS)) if (typeof p.fx === 'object') fx(p.fx); else assert.ok(p.text);
  for (const e of Object.values(D.EVENTS)) for (const c of e.choices) { assert.ok(c.fx, `${e.name}: ${c.label}`); fx(c.fx); }
});

test('a sector is fully connected to its gate', () => {
  for (let i = 0; i < 200; i++) {
    const s = M.newSector(1 + (i % 5), i * 7919), seen = new Set([0]), q = [0];
    while (q.length) { const a = q.pop(); for (const l of s.links) if (l.includes(a)) { const b = l[0] === a ? l[1] : l[0]; if (!seen.has(b)) { seen.add(b); q.push(b); } } }
    assert.equal(seen.size, s.nodes.length); assert.equal(s.nodes.filter(n => n.gate).length, 1);
  }
});

test('early landings offer little, late ones no more than about 40% of all buildings', () => {
  const m = M.newMeta(5), first = M.launch(m, 0); assert.deepEqual(first.sys, []);
  assert.ok(Object.keys(D.BUILDINGS).filter(id => E.buildOpen(first, id)).length <= 13);
  const all = Object.keys(D.BUILDINGS).length; let sum = 0; const n = 12;
  for (let i = 0; i < n; i++) { const r = play(M.launch(late(i), 0, { depth: 12 }), { skill: 0 }); sum += (r.bps.length + Object.values(D.BUILDINGS).filter(b => b.ess).length) / all; }
  assert.ok(sum / n < 0.45 && sum / n > 0.25, `share available: ${(sum / n).toFixed(2)}`);
});

const over = s => s.won || s.lost;
const ok = h => assert.ok(!/undefined|NaN|\[object/.test(h), h.match(/.{0,60}(undefined|NaN|\[object).{0,40}/)?.[0]);

test('stores stay finite, never go negative, and every colonist has a job', () => {
  for (let i = 0; i < 27; i++) {
    const trial = [null, ...Object.keys(D.TRIALS)][i % 9], sp = Object.keys(D.SPECIES)[i % 5], s = M.launch(late(i), i % 3, { depth: i % 21, species: sp, trial, cargo: ['prism', 'seed'] }); plan(s, 0.2); assert.ok(E.ready(s)); E.ACT.start(s);
    while (!over(s) && s.t < 60) { if (s.t % 1 === 0) juggle(s, 1); E.tick(s); for (const r in s.res) assert.ok(Number.isFinite(s.res[r]) && s.res[r] >= 0, `${r} = ${s.res[r]}`); assert.equal(Object.values(s.jobs).reduce((a, b) => a + b, 0), s.pop); }
    assert.ok(over(s), 'a landing always ends');
    if (trial === 'hermit') assert.ok(s.pop <= 16); if (trial === 'village') assert.ok(s.epoch <= 1);
  }
});

test('a landing survives being saved, with every doctrine held', () => {
  const s = M.launch(late(3), 0, { depth: 6 }); plan(s, 0); s.perks = Object.keys(D.PERKS); E.ACT.start(s); E.tick(s);
  const c = JSON.parse(JSON.stringify({ ...s, d: null })); c.d = E.derive(c); c.d = E.derive(c);
  for (let i = 0; i < 100; i++) { E.tick(s); E.tick(c); }
  assert.ok(Math.abs(c.res.ore - s.res.ore) <= s.res.ore * 0.05 + 1); assert.equal(c.rng, s.rng);
});

test('matter is a hard budget, and it is refunded', () => {
  for (let i = 0; i < 20; i++) {
    const s = M.launch(late(i), i % 4, { depth: i }); plan(s, 0); assert.ok(E.matterLeft(s) >= 0); assert.ok(E.ACT.start(s)); const b = JSON.stringify(s.b); assert.equal(E.ACT.place(s, 'hab', 1), false); for (let k = 0; k < 40; k++) E.tick(s); assert.equal(JSON.stringify(s.b), b);
  }
  const s = M.launch(M.newMeta(3), 0), left = E.matterLeft(s); assert.ok(left > 30, 'a first landing has something to spend'); assert.ok(E.ACT.place(s, 'rig', 1)); assert.ok(E.matterLeft(s) < left); E.ACT.place(s, 'rig', -1); assert.equal(E.matterLeft(s), left);
});

test('a year lasts 20 to 30 seconds', () => {
  for (let i = 0; i < 21; i++) { const s = play(M.launch(i % 2 ? late(i) : M.newMeta(i), 0, { depth: i % 2 ? i : 0 }), { skill: 0 }); assert.ok(s.t >= 19 && s.t <= 31, `depth ${s.depth}: ${s.t}s`); }
});

test('the first world: any full plan is a coin toss or better, a considered one nearly always works', () => {
  const rate = skill => { let w = 0; for (let i = 0; i < 40; i++) w += play(M.launch(M.newMeta(i), 0), { skill }).won; return w / 40; };
  const good = rate(0.5), any = rate(0); assert.ok(good >= 0.9, `good ${good}`); assert.ok(any >= 0.5, `any ${any}`);
});

test('the forecast does not touch the plan, and cancelling costs nothing', () => {
  const m = M.newMeta(4), s = M.launch(m, 0), before = JSON.stringify({ ...s, d: null }); E.forecast(s); assert.equal(JSON.stringify({ ...s, d: null }), before);
  const hand = JSON.stringify(s.hand); M.cancel(m, s); assert.equal(m.sector.nodes[0].tries, 0); assert.equal(JSON.stringify(M.launch(m, 0).hand), hand); assert.equal(m.xp, 0);
});

test('an abandoned world keeps the plan, a settled one deals a new hand', () => {
  const m = late(6); m.again = null; let s = M.launch(m, 0, { depth: 20 }); plan(s, 0); const was = JSON.stringify([s.hand, s.bps, s.perks, s.b, s.encounters]);
  E.ACT.start(s); while (!over(s)) E.tick(s); s.won = false; s.lost = true; M.finish(m, s); m.xp = 1e6; s = M.launch(m, 0, { depth: 20 }); assert.equal(JSON.stringify([s.hand, s.bps, s.perks, s.b, s.encounters]), was); assert.ok(m.again.last.got.feed >= 0);
  E.ACT.start(s); while (!over(s)) E.tick(s); s.won = true; s.lost = false; s.grade = 1; M.finish(m, s, 'trade'); assert.notEqual(JSON.stringify(M.launch(m, 0, { depth: 20 }).hand), JSON.stringify(s.hand));
});

test('losing still pays, but only for time spent', () => {
  const m = M.newMeta(1), quit = M.launch(m, 0); E.ACT.start(quit); E.ACT.leave(quit); const q = M.rewards(m, quit); assert.equal(q.xp + q.echo + q.ess, 0);
  const s = M.launch(m, 0); for (const j in s.jw) s.jw[j] = j === 'grow' ? 1 : 0; E.ACT.clear(s); E.ACT.start(s); while (!over(s)) E.tick(s);
  assert.ok(s.lost); const w = M.finish(m, s); assert.ok(w.xp > 0 && m.xp > 0); assert.equal(m.sector.nodes[0].won, null);
});

test('settling, the gate and leaving a sector', () => {
  const m = M.newMeta(9), gate = m.sector.nodes.find(n => n.gate); assert.ok(!M.reachable(m, gate)); assert.equal(M.jump(m), false);
  m.sector.nodes.filter(n => !n.gate).forEach(n => (n.won = 1)); m.maxDepth = 4; assert.ok(M.reachable(m, gate));
  const s = M.launch(m, gate.id); assert.equal(s.depth, 4); s.won = true; s.grade = 2; s.t = 25; M.finish(m, s, 'trade'); assert.equal(m.maxDepth, 4); assert.equal(m.points, 2); m.points = 4; const g = M.launch(m, gate.id); g.won = true; g.grade = 1; g.t = 25; M.finish(m, g, 'trade'); assert.equal(m.maxDepth, 5); assert.ok(M.income(m).echo > 0);
  assert.ok(M.jump(m)); assert.equal(m.sector.n, 2); assert.ok(m.shards >= 5); assert.equal(M.settled(m).length, 0);
});

test('every screen draws at any point', () => {
  const ui = { home: 'sector', node: 0, depth: 3, species: 'terran', cargo: [], trial: null, charter: 'industry' };
  for (let i = 0; i < 6; i++) {
    const m = i ? late(i) : M.newMeta(1), s = M.launch(m, 0, { depth: i ? 4 * i : 0, trial: i === 5 ? 'tempest' : null }); 
    for (const home of ['sector', 'ark', 'garden', 'shards', 'records']) ok(homeHtml(m, { ...ui, home }));
    ok(planHtml(s, E.forecast(s))); plan(s, 0.2); ok(planHtml(s, E.forecast(s), { tip: 'tip', oracle: 2, last: { got: { feed: 1 } } })); E.ACT.start(s); ok(runHtml(s, null));
    while (!over(s)) { if (s.t % 2 === 0) { ok(runHtml(s, 'tip')); juggle(s, 1); } E.tick(s); } ok(summaryHtml(m, s, ui));
  }
});

test('a save from the second version loses only its game speeds', () => {
  const m = JSON.parse(readFileSync(new URL('./save-v2.json', import.meta.url))).m, echo = m.echo, crews = m.ark.crews; M.tidy(m); assert.equal(m.echo, echo + 400); assert.equal(m.ark.crews, crews);
  const s = play(M.launch(m, 0, { depth: 1 }), { skill: 0 }); assert.ok(over(s)); M.finish(m, s, 'trade'); ok(homeHtml(m, { home: 'ark' }));
});

test('a save from the first version keeps its progress', () => {
  const old = JSON.parse(readFileSync(new URL('./save-v1.json', import.meta.url))).m, m = M.upgradeSave(structuredClone(old));
  assert.equal(m.v, 3); assert.equal(m.xp, old.xp); assert.equal(m.maxDepth, old.maxDepth); assert.ok(m.echo > old.echo); assert.equal(M.settled(m).length, old.sector.nodes.filter(n => n.won != null).length);
  const n = m.sector.nodes.find(x => M.reachable(m, x)), s = play(M.launch(m, n.id, { depth: M.depthLimit(m) }), { skill: 0 }); assert.ok(over(s)); ok(homeHtml(m, { home: 'sector', node: n.id, depth: 0, species: 'terran', cargo: [], trial: null }));
});
