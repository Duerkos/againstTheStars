// node tools/sim.mjs [careers] : plays whole careers with the bot and prints the arc.
import * as M from '../js/meta.js';
import { ARK, SHARDS, GARDEN, MASTERY, BIOMES, MAX_DEPTH, TRIALS } from '../js/data.js';
import { play } from './bot.mjs';
const careers = +process.argv[2] || 1, verbose = !process.argv.includes('-q'), interval = +(process.argv.find(a => a.startsWith('--look='))?.slice(7) || 6);
export function shop(m) {
  for (let again = true; again;) {
    again = false;
    for (const id in GARDEN) if (M.buyGarden(m, id)) again = true;
    for (const b in MASTERY) if (M.buyMastery(m, b)) again = true;
    const ids = Object.keys(ARK).filter(i => (m.ark[i] || 0) < ARK[i].max && (ARK[i].lv || 1) <= M.levelOf(m).lv && !['foremen', 'steward', 'crafter', 'clock'].includes(i));
    const c = ids.sort((a, b) => M.price(ARK[a], m.ark[a] || 0) * (a === 'crews' ? 0.5 : 1) - M.price(ARK[b], m.ark[b] || 0) * (b === 'crews' ? 0.5 : 1))[0];
    if (c && M.buyArk(m, c)) again = true;
    if (M.buyShard(m, 'memory')) again = true;
  }
}
for (let c = 0; c < careers; c++) {
  const m = M.newMeta(1000 + c); let fails = 0, perDepth = {}, line = [], idle = 0;
  while (!m.finished && m.stats.runs < 400) {
    const cap = M.sectorCap(m); let nodes = m.sector.nodes.filter(n => M.reachable(m, n) && !n.gate), depth = Math.max(0, M.depthLimit(m) - (fails >= 2 ? 1 + ((fails / 3) | 0) : 0)), node;
    const gate = m.sector.nodes.find(n => n.gate);
    if (M.reachable(m, gate) && gate.won == null && fails < 2) node = gate;
    else node = nodes.sort((a, b) => ((a.won ?? -2) - (b.won ?? -2)) || M.danger(a) - M.danger(b))[0];
    const cargo = M.cargoOpen(m).sort(() => Math.random() - 0.5), sp = M.speciesOpen(m); const lv = M.levelOf(m).lv;
    const str = M.strength(m, node.gate ? M.sectorCap(m) : depth);
    const r = play(M.launch(m, node.id, { depth, cargo, species: sp[Math.floor(Math.random() * sp.length)] }), { interval });
    const out = M.finish(m, r, 'industry'); M.earn(m, r.t / 60 + 1); shop(m);
    fails = r.won ? 0 : fails + 1; const pd = (perDepth[r.depth] ??= { n: 0, w: 0, t: 0 }); pd.n++; pd.w += r.won; pd.t += r.won ? r.t : 0;
    if (verbose) console.log(`str ${str.toFixed(2)} #${m.stats.runs} lv${lv} d${r.depth}${node.gate ? 'G' : ''} ${r.biome.padEnd(8)} ${r.won ? 'WIN ' : 'loss'} ${(r.t / 60).toFixed(1)}m stab ${r.stab.toFixed(1)} strain ${r.strain.toFixed(1)} pop ${r.pop} ep ${r.epoch} b${r.stats.built} land ${Object.values(r.b).reduce((a, b) => a + b, 0)}/${r.d.land} dir ${r.stats.directives} site ${r.stats.sites} tech ${r.techs.length} bp ${r.bps.length} perk ${r.perks.length} mor ${r.morale.toFixed(0)} host ${r.hostLvl} +${out.echo}e crews ${m.ark.crews || 0} kinds ${Object.keys(r.b).filter(k => r.b[k]).length}`);
    if (M.gateWon(m) && !m.finished) M.jump(m), M.earn(m, 0), shop(m);
  }
  console.log(`career ${c}: ${m.finished ? 'finished' : 'stopped'} after ${m.stats.runs} landings (${m.stats.wins} won), ${(m.stats.time / 3600).toFixed(1)}h in landings, renown ${M.levelOf(m).lv}, sector ${m.sector.n}`);
  console.log('  ' + Object.entries(perDepth).map(([d, x]) => `d${d}:${x.w}/${x.n} ${(x.t / Math.max(1, x.w) / 60).toFixed(1)}m`).join('  '));
}
