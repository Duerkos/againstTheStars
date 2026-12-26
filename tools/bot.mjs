// A reasonable (not perfect) player, used to balance the game and by the tests.
import * as E from '../js/engine.js';
import * as D from '../js/data.js';
const { ACT } = E;
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

export function think(s, skill = 1) {
  const d = s.d, flow = s.flow || {}, open = r => E.resOpen(s, r);
  // drafts: rate options roughly by whether they help what is short
  while (s.drafts.length) {
    const dr = s.drafts[0], val = id => {
      if (dr.kind === 'perk') return D.PERKS[id].r + E.rnd(s) * 1.5;
      const b = D.BUILDINGS[id]; let v = E.rnd(s) * 1.5;
      if (b.fx?.stabpm) v += 2.5; if (b.make?.food && d.m('food') < 1) v += 1.5; if (b.make?.alloy) v += 2; if (b.make?.circuit) v += 1.5; if (b.src && !(b.src === 'geo' && E.geoOf(s) < 0.8)) v += 1; if (b.fx?.all) v += 2; if (b.make?.ore || b.fx?.ore) v += 1; if (b.fx?.morale > 0) v += 0.7; return v;
    };
    ACT.draft(s, 0, skill < 0.5 ? dr.options[0] : dr.options.map(o => [val(o), o]).sort((a, b) => b[0] - a[0])[0][1]);
  }
  if (s.event) { const ch = E.openChoices(s, D.EVENTS[s.event.id]).filter(c => !c.out.cost || E.canPay(s, E.scaled(s, c.out.cost))); if (ch.length) { const v = o => (o.stab || 0) * 2 - (o.strain || 0) * 1.3 + (o.draft ? 1.6 : 0) + (o.give ? 0.7 : 0) + (o.pop || 0) * 0.3 + (o.buff ? 0.3 : 0) - (o.lose ? 0.8 : 0) + (o.odds ? o.odds.p * v(o.odds.win) + (1 - o.odds.p) * v(o.odds.lose) : 0); ACT.event(s, ch.sort((a, b) => v(b.out) - v(a.out))[0].i); } }
  // directives
  if (s.offers.length && s.directives.length < 2) {
    const ease = x => { const k = D.DIRECTIVES[x.id]; if (k.kind === 'deliver') { const f = Math.max(0.0001, flow[k.res] || 0); const viaCraft = D.CRAFTS[k.res] ? 45 : 999; return Math.min(viaCraft, Math.max(0, x.n - s.res[k.res]) / f) + (x.n > d.cap[k.res] ? 500 : 0); } return { pop: 35, morale: s.morale > x.n ? 40 : 300, tech: 70, site: 60, build: 30, energy: 60 }[k.kind]; };
    ACT.offer(s, s.offers.map((x, i) => [ease(x), i]).sort((a, b) => a[0] - b[0])[0][1]);
  }
  const wanted = {}; for (let i = s.directives.length; i--;) { const x = s.directives[i], k = D.DIRECTIVES[x.id]; if (k.kind === 'deliver') { wanted[k.res] = x.n; ACT.deliver(s, i); } }
  // sites
  if (E.has(s, 'survey')) {
    for (const x of [...s.sites]) if (x.work >= x.need) { const ch = E.openChoices(s, D.SITES[x.kind]).filter(c => !c.out.cost || E.canPay(s, E.scaled(s, c.out.cost))); if (ch.length) ACT.site(s, x.id, ch.sort((a, b) => ((b.out.stab || 0) + (b.out.perm ? 0.5 : 0)) - ((a.out.stab || 0) + (a.out.perm ? 0.5 : 0)))[0].i); }
    if (s.target == null || !s.sites.some(x => x.id === s.target && x.work < x.need)) { const x = s.sites.find(y => y.work < y.need); s.target = x ? x.id : null; }
    if (s.res.relic >= 1 && s.strain > 5) ACT.relic(s, 'calm');
  }
  // workers
  const need = {}; const pop = s.pop;
  const eat = -(Math.min(0, (flow.food || 0) - s.jobs.grow * d.rate.grow)); // what growers must cover
  need.grow = d.m('eat') <= 0.06 ? 0 : Math.min(pop, Math.ceil(eat * (s.res.food < d.cap.food * 0.5 ? 1.25 : 0.95) / d.rate.grow));
  let left = pop - need.grow; const w = { drill: 1, prospect: open('crystal') ? 0.45 : 0, study: E.has(s, 'research') ? 0.4 : 0, scout: E.has(s, 'survey') && s.target != null ? 0.22 : 0 };
  for (const [j, r] of [['drill', 'ore'], ['prospect', 'crystal']]) if (s.res[r] > d.cap[r] * 0.9) w[j] *= 0.3;
  if (wanted.crystal) w.prospect += 0.4;
  const tw = sum(w); for (const j in w) need[j] = Math.floor(left * w[j] / tw);
  if (left && w.scout && !need.scout) need.scout = 1;
  for (const j in s.jobs) s.jobs[j] = 0; for (const j in need) s.jobs[j] = Math.min(need[j], E.free(s)); s.jobs.drill += E.free(s);
  // tech, epoch, edicts
  if (E.has(s, 'research')) for (let t = 0; t < D.TECHS.length; t++) if (E.techOpen(s, t)) { const ids = Object.keys(D.TECHS[t].picks).filter(i => !s.techs.includes(i)); ACT.tech(s, ids[Math.floor(E.rnd(s) * ids.length)]); }
  ACT.epoch(s); if (E.has(s, 'edicts') && !s.edicts.length) ACT.edict(s, s.morale > 62 ? 'levy' : 'holidays');
  if (E.has(s, 'hostility')) { const v = s.hostLvl > 1 && s.res.food > d.cap.food * 0.5; if (v !== s.vigil) ACT.vigil(s); }
  if (s.trader) { s.trader.wants.forEach((x, i) => { if (s.res[x.res] > x.n * 2) ACT.sell(s, i); }); s.trader.sells.forEach((x, i) => ACT.buy(s, i)); }
  for (const id in s.rust) if (s.rust[id]) ACT.repair(s, id);
  // saving up for the next epoch once it is within reach
  const ec = E.epochCost(s), saving = ec && Object.keys(ec).every(r => ec[r] <= d.cap[r]) && s.res.ore > ec.ore * 0.45;
  // crafts
  const alloyWant = Math.max(8 * s.scale, ec ? ec.alloy : 0, wanted.alloy || 0, d.cap.alloy * 0.4);
  if (s.res.alloy < alloyWant && s.res.ore > (saving ? ec.ore * 0.7 : d.cap.ore * 0.3)) ACT.craft(s, 'alloy', s.res.ore * 0.35 / 15 / s.scale);
  if (open('comfort') && s.res.comfort < Math.max(d.cap.comfort * 0.3, wanted.comfort || 0) && s.res.food > d.cap.food * 0.5) ACT.craft(s, 'comfort', s.res.food * 0.25 / 12 / s.scale);
  if (open('circuit') && s.res.circuit < Math.max(d.cap.circuit * 0.5, wanted.circuit || 0) && s.res.crystal > d.cap.crystal * 0.4 && s.res.alloy > d.cap.alloy * 0.3) ACT.craft(s, 'circuit', s.res.crystal * 0.4 / 12 / s.scale);
  // buildings
  for (let k = 0; k < 4; k++) {
    let best = null, bv = 0;
    for (const id in D.BUILDINGS) {
      const b = D.BUILDINGS[id]; if (!(b.ess || s.bps.includes(id)) || !E.buildOpen(s, id)) continue;
      const c = E.costOf(s, id), n = s.b[id] || 0; if (!E.canPay(s, c)) continue;
      if (saving && !b.fx?.stabpm && c.ore > s.res.ore * 0.08) continue;
      let v = 1; const surplus = d.eSupply - d.eUse, eu = -Math.min(0, b.e || 0);
      if (d.eOn && eu > surplus) v = 0.05;
      if (id === 'hab' || id === 'longhouse') v = pop >= d.housing - 1 ? 6 : 0.2;
      else if (b.e > 0) v = surplus < 4 ? 5 : 0.3; else if (b.fx?.stabpm) v *= 6; else if (id === 'depot') v = (ec && (ec.ore > d.cap.ore || ec.alloy > d.cap.alloy)) || s.res.ore > d.cap.ore * 0.8 ? 6 : 0.4;
      else if (b.fx?.morale > 3) v *= s.morale < 64 ? 5 : 0.8; else if (id === 'smelter' || b.make?.alloy) v *= 4 / (1 + n * 0.4); else if (b.fx?.all) v *= 4; else v *= 3 / (1 + n * 0.25);
      if (!d.eOn && (b.fx?.energy || b.fx?.solar)) v = 0;
      v *= 0.6 + 0.8 * E.rnd(s); if (v > bv) { bv = v; best = id; }
    }
    if (!best || bv < 0.35 || !ACT.build(s, best)) break;
  }
}
// interval: seconds between looks at the screen
export function play(s, { interval = 4, skill = 1, max = 1800 } = {}) {
  let next = 0; while (!s.won && !s.lost && s.t < max) { if (s.t >= next) { think(s, skill); next = s.t + interval; } E.tick(s, 0.25); } return s;
}
