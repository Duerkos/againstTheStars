import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import * as E from '../js/engine.js';
import * as M from '../js/meta.js';
import { landingHtml } from '../js/landing.js';
import { play, think } from '../tools/bot.mjs';

const late = seed => { const m = M.newMeta(seed); m.xp = 1e6; m.maxDepth = 20; m.sector.n = 5; for (const id in D.ARK) m.ark[id] = Math.min(D.ARK[id].max, 3); m.ark.crews = 28; m.shard.memory = 6; return m; };

test('every effect key in the data has a label, and every id exists', () => {
  const known = k => assert.ok(D.FX_TEXT[k], `no label for effect "${k}"`);
  const fx = o => Object.keys(o || {}).forEach(known), res = o => Object.keys(o || {}).forEach(r => assert.ok(D.RES[r], r));
  const out = o => { res(o.cost); res(o.give); fx(o.perm?.fx); fx(o.buff?.fx); if (o.odds) { out(o.odds.win); out(o.odds.lose); } };
  for (const b of Object.values(D.BUILDINGS)) { fx(b.fx); res(b.cost); res(b.make); res(b.use); }
  for (const set of [D.TRAITS, D.SPECIES, D.EDICTS, D.ARK, D.SHARDS, D.GARDEN, D.MASTERY]) for (const x of Object.values(set)) fx(x.fx);
  for (const t of D.TECHS) for (const x of Object.values(t.picks)) fx(x.fx);
  for (const b of Object.values(D.BIOMES)) { fx(b.fx); fx(b.storm.fx); fx(b.legacy); }
  for (const p of Object.values(D.PERKS)) if (typeof p.fx === 'object') fx(p.fx); else assert.ok(p.text);
  for (const e of [...Object.values(D.EVENTS), ...Object.values(D.SITES)]) e.choices.forEach(c => out(c.out));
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
  for (let i = 0; i < n; i++) { const r = play(M.launch(late(i), 0, { depth: 12 }), { interval: 8 }); sum += (r.bps.length + Object.values(D.BUILDINGS).filter(b => b.ess).length) / all; }
  assert.ok(sum / n < 0.45 && sum / n > 0.25, `share available: ${(sum / n).toFixed(2)}`);
});

test('stores stay finite, never go negative, and workers never exceed colonists', () => {
  for (let i = 0; i < 24; i++) {
    const trial = [null, ...Object.keys(D.TRIALS)][i % 9], sp = Object.keys(D.SPECIES)[i % 5], s = M.launch(late(i), i % 3, { depth: i % 21, species: sp, trial, cargo: ['relic', 'seed'] }); let next = 0;
    while (!s.won && !s.lost && s.t < 1500) { if (s.t >= next) { think(s); next = s.t + 7; } E.tick(s, 0.25); for (const r in s.res) assert.ok(Number.isFinite(s.res[r]) && s.res[r] >= 0, `${r} = ${s.res[r]}`); assert.ok(E.free(s) >= 0); }
    assert.ok(s.won || s.lost, 'a landing always ends');
    if (trial === 'hermit') assert.ok(s.pop <= 12); if (trial === 'village') assert.ok(s.epoch <= 2);
  }
});

test('a landing survives being saved, with every doctrine held', () => {
  const s = M.launch(late(3), 0, { depth: 6 }); s.perks = Object.keys(D.PERKS); s.drafts = []; E.tick(s, 0.25);
  const c = JSON.parse(JSON.stringify({ ...s, d: null })); c.d = E.derive(c); c.d = E.derive(c);
  for (let i = 0; i < 400; i++) { E.tick(s, 0.25); E.tick(c, 0.25); }
  assert.ok(Math.abs(c.res.ore - s.res.ore) <= s.res.ore * 0.02 + 1); assert.equal(c.rng, s.rng);
});

test('the first world is usually won, in roughly ten minutes', () => {
  let wins = 0, t = 0; const n = 30; for (let i = 0; i < n; i++) { const m = M.newMeta(i), r = play(M.launch(m, 0), { interval: 8 }); if (r.won) { wins++; t += r.t; } }
  assert.ok(wins >= n * 0.7, `won ${wins} of ${n}`); assert.ok(t / wins > 330 && t / wins < 840, `average ${(t / wins / 60).toFixed(1)} min`);
});

test('doing nothing loses, and losing still pays', () => {
  const m = M.newMeta(1), s = M.launch(m, 0); while (!s.won && !s.lost) E.tick(s, 0.25);
  assert.ok(s.lost); const w = M.finish(m, s); assert.ok(w.xp > 0 && m.xp > 0); assert.equal(m.sector.nodes[0].won, null);
});

test('settling, the gate and leaving a sector', () => {
  const m = M.newMeta(9), gate = m.sector.nodes.find(n => n.gate); assert.ok(!M.reachable(m, gate)); assert.equal(M.jump(m), false);
  m.sector.nodes.filter(n => !n.gate).forEach(n => (n.won = 1)); m.maxDepth = 4; assert.ok(M.reachable(m, gate));
  const s = M.launch(m, gate.id); assert.equal(s.depth, 4); s.won = true; s.stab = 20; s.t = 500; M.finish(m, s, 'trade'); assert.equal(m.maxDepth, 5); assert.ok(M.income(m).echo > 0);
  assert.ok(M.jump(m)); assert.equal(m.sector.n, 2); assert.ok(m.shards >= 5); assert.equal(M.settled(m).length, 0);
});

test('the landing screen draws at any point of a run', () => {
  for (let i = 0; i < 5; i++) { const s = M.launch(late(i), 0, { depth: 5 * i }); s.maxSpeed = 2; for (let k = 0; k < 300 && !s.won && !s.lost; k++) { if (k % 25 === 0) { for (const tab of ['build', 'research', 'survey', 'council']) { const h = landingHtml(s, { tab }, null); assert.ok(!/undefined|NaN|\[object/.test(h), h.match(/.{60}(undefined|NaN|\[object).{40}/)?.[0]); } think(s); } E.tick(s, 1); } }
});
