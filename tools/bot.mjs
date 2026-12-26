// A reasonable (not perfect) player, used to balance the game and by the tests.
import * as E from '../js/engine.js';
import * as D from '../js/data.js';
const { ACT } = E;
const wants = (s, r) => s.demands.some(d => d.id === r);

// skill 0: takes the first options and never touches the default shares. skill 1: tries plans against the full forecast.
export function plan(s, skill = 1) {
  for (let i = 0; i < s.encounters.length; i++) { const ch = D.EVENTS[s.encounters[i].id].choices.map((_, k) => k).sort(() => E.rnd(s) - 0.5); for (const k of ch) if (ACT.encounter(s, i, k)) break; }
  const val = id => { const b = D.BUILDINGS[id]; let v = E.rnd(s) * 1.6; for (const r in b.make || {}) v += wants(s, r) ? 2.2 : r === 'alloy' ? 1 : 0.4; for (const k in b.fx || {}) v += wants(s, k) ? 1.6 : ['all', 'demand', 'jobs', 'arrive', 'housing', 'mach'].includes(k) ? 1.2 : 0.2; return v; };
  const bh = [...s.hand.bp], ph = [...s.hand.perk]; if (skill) { bh.sort((a, b) => val(b) - val(a)); ph.sort((a, b) => D.PERKS[b].r + E.rnd(s) - D.PERKS[a].r - E.rnd(s)); }
  for (const id of bh) if (!s.bps.includes(id) && s.bps.length < E.picksOf(s)) ACT.bp(s, id);
  for (const id of ph) if (!s.perks.includes(id) && s.perks.length < E.creedsOf(s)) ACT.perk(s, id);
  if (E.has(s, 'edicts')) ACT.law(s, skill ? (wants(s, 'insight') ? 'lectures' : s.morale < 55 ? 'holidays' : 'borders') : 'levy');
  if (!skill) return;
  for (const d of s.demands) { const j = Object.keys(D.JOBS).find(x => D.JOBS[x].res === d.id); if (j) s.jw[j] = Math.max(s.jw[j] || 0, 2); }
  if (E.has(s, 'power')) s.bw.solar = 2;
  const score = () => { const f = E.forecast(s, 400); return f.demands.reduce((a, x) => a + Math.min(1.5, Math.log2(1 + x)), 0) + 1.2 * Math.min(...f.demands.map(x => Math.min(1.2, x))); };
  let best = score();
  for (let i = 0; i < 14 * skill; i++) {
    const jw = { ...s.jw }, bw = { ...s.bw }, k = E.rnd(s), pool = k < 0.5 ? s.jw : s.bw, ids = Object.keys(pool).filter(x => pool !== s.jw || E.jobOpen(s, x)), id = ids[Math.floor(E.rnd(s) * ids.length)];
    pool[id] = Math.max(0, pool[id] + (E.rnd(s) < 0.5 ? 1 : -1)); E.assign(s); const v = score(); if (v > best) best = v; else { s.jw = jw; s.bw = bw; E.assign(s); }
  }
}
export function juggle(s, skill = 1) {
  if (!skill) { if (E.rnd(s) < 0.2) ACT.command(s, 'rally'); return; }
  if (s.storming) ACT.command(s, 'brace'); ACT.command(s, 'rally'); ACT.command(s, 'drop'); if (s.d.housing - s.pop > 5) ACT.command(s, 'shuttles');
  if ((s.flow.food || 0) < 0 && s.res.food < 60 * s.scale && s.jw.grow < 7 && s.d.m('eat') > 0.06) ACT.jobw(s, 'grow', 1);
  if (s.d.eOn && s.d.eRatio < 0.85) ACT.build(s, 'solar');
}
export function play(s, { skill = 1, interval = 4 } = {}) { plan(s, skill); ACT.start(s); let next = 0; while (!s.won && !s.lost) { if (s.t >= next) { juggle(s, skill); next = s.t + interval; } E.tick(s); } return s; }
