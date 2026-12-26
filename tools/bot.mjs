// A reasonable (not perfect) player, used to balance the game and by the tests.
import * as E from '../js/engine.js';
import * as D from '../js/data.js';
const { ACT } = E;
const wants = (s, r) => s.demands.some(d => d.id === r), any = (s, l) => l[Math.floor(E.rnd(s) * l.length)];

// skill 0: takes any blueprints, spends what is left at random and never looks at the forecast.
// skill 1: tries many changes against the full forecast.
export function plan(s, skill = 1) {
  if (skill) for (const l of [s.bps, s.perks]) if (E.rnd(s) < 0.5 && l.length) (l === s.bps ? ACT.bp : ACT.perk)(s, any(s, l)); // change something on a second try
  s.encounters.forEach((e, i) => { if (e.pick == null) ACT.encounter(s, i, Math.floor(E.rnd(s) * 3)); });
  const good = ['all', 'demand', 'jobs', 'arrive', 'housing', 'mach', 'growth'], val = id => { const b = D.BUILDINGS[id]; let v = E.rnd(s) * 1.6; for (const r in b.make || {}) v += wants(s, r) ? 2.2 : 0.8; for (const k in b.fx || {}) v += wants(s, k) ? 1.6 : good.includes(k) ? 1.2 : 0.2; return v; };
  const bh = [...s.hand.bp]; if (skill) { const v = Object.fromEntries(bh.map(b => [b, val(b)])); bh.sort((a, b) => v[b] - v[a]); }
  for (const id of bh) if (!s.bps.includes(id) && s.bps.length < E.picksOf(s)) ACT.bp(s, id);
  for (const id of [...s.hand.perk]) if (!s.perks.includes(id) && s.perks.length < E.creedsOf(s)) ACT.perk(s, id);
  if (E.has(s, 'edicts') && !s.edicts.length) ACT.law(s, skill ? (wants(s, 'insight') ? 'lectures' : s.morale < 55 ? 'holidays' : 'borders') : 'levy');
  const fill = () => { for (let i = 0; i < 40; i++) { const l = E.usable(s).filter(id => E.priceOf(s, id) <= E.matterLeft(s)); if (!l.length) break; ACT.place(s, any(s, l), 1); } };
  fill(); if (!skill) return;
  for (const d of s.demands) { const j = Object.keys(D.JOBS).find(x => D.JOBS[x].res === d.id); if (j && !s.jw[j]) s.jw[j] = 2; } E.assign(s);
  const score = () => { const f = E.forecast(s), made = f.demands.filter((_, i) => !D.DEMANDS[s.demands[i].id].fixed); return f.demands.reduce((a, x) => a + Math.min(1, x), 0) + 0.5 * Math.log2(1 + Math.min(...made)); };
  let best = score();
  for (let i = 0; i < 24 * skill; i++) {
    const jw = { ...s.jw }, b = { ...s.b };
    if (E.rnd(s) < 0.4) ACT.jobw(s, any(s, Object.keys(s.jw)), E.rnd(s) < 0.5 ? 1 : -1); else { for (let k = 0; k < 2; k++) if (Object.keys(s.b).length) ACT.place(s, any(s, Object.keys(s.b)), -1); fill(); }
    const v = score(); if (v > best) best = v; else { s.jw = jw; s.b = b; E.replan(s); }
  }
}
export function juggle(s, skill = 1) { if (!skill) return; if (s.storming) ACT.command(s, 'brace'); ACT.command(s, 'rally'); ACT.command(s, 'drop'); if (s.d.housing - s.pop > 3) ACT.command(s, 'shuttles'); }
export function play(s, { skill = 1, interval = 1.5 } = {}) { plan(s, skill); ACT.start(s); let next = 0; while (!s.won && !s.lost) { if (s.t >= next) { juggle(s, skill); next = s.t + interval; } E.tick(s, 0.25); } return s; }
