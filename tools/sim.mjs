// node tools/sim.mjs [careers] [-q] [--skill=1] [--seed=1000] : plays whole careers with the bot and prints the arc.
import * as M from '../js/meta.js';
import { ARK, GARDEN, MASTERY, SHARDS } from '../js/data.js';
import * as E from '../js/engine.js';
import { play } from './bot.mjs';
const arg = (k, d) => +(process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const careers = +process.argv[2] || 1, verbose = !process.argv.includes('-q'), skill = arg('skill', 0.5), seed = arg('seed', 1000);
export function shop(m) {
  for (let again = true; again;) {
    again = false;
    for (const id in GARDEN) if (M.buyGarden(m, id)) again = true;
    for (const b in MASTERY) if (M.buyMastery(m, b)) again = true;
    const cost = i => M.price(ARK[i], m.ark[i] || 0) * (i === 'crews' ? 0.5 : 1), ids = Object.keys(ARK).filter(i => (m.ark[i] || 0) < ARK[i].max && (ARK[i].lv || 1) <= M.levelOf(m).lv && !['oracle'].includes(i)).sort((a, b) => cost(a) - cost(b));
    if (ids[0] && M.buyArk(m, ids[0])) again = true;
    if (M.buyShard(m, 'memory')) again = true;
  }
}
for (let c = 0; c < careers; c++) {
  const m = M.newMeta(seed + c), per = {}; let fails = 0;
  while (!m.finished && m.stats.runs < 900) {
    const gate = m.sector.nodes.find(n => n.gate), back = fails >= 2 ? Math.floor(fails / 2) : 0, depth = Math.max(0, M.depthLimit(m) - back);
    const node = M.reachable(m, gate) && gate.won == null && fails < 2 ? gate : m.sector.nodes.filter(n => M.reachable(m, n) && !n.gate).sort((a, b) => ((a.won ?? -2) - (b.won ?? -2)) || M.danger(a) - M.danger(b) + (Math.random() - 0.5) * 0.2)[0];
    const sp = M.speciesOpen(m), d = node.gate ? M.sectorCap(m) : depth, str = M.strength(m, d), lv = M.levelOf(m).lv;
    const r = play(M.launch(m, node.id, { depth, cargo: M.cargoOpen(m).sort(() => Math.random() - 0.5), species: sp[Math.floor(Math.random() * sp.length)] }), { skill });
    const w = M.finish(m, r, 'industry'); M.earn(m, 1.5); shop(m); fails = r.won ? 0 : fails + 1;
    const p = (per[r.depth] ??= { n: 0, w: 0, g: 0, s: 0 }); p.n++; p.w += r.won; p.g += r.grade; p.s += str;
    if (verbose) console.log(`#${m.stats.runs} lv${lv} d${r.depth}${node.gate ? 'G' : ''} str ${str.toFixed(2)} ${r.biome.padEnd(8)} ${r.won ? 'WIN ' + r.grade : 'loss '} m${E.budget(r)} fled ${r.fled} pop ${r.pop} ep ${r.epoch} b${Object.values(r.b).reduce((a, b) => a + b, 0)} kinds ${Object.keys(r.b).length} tech ${r.techs.length} mor ${r.morale | 0} | ${r.demands.map(x => x.id + ' ' + (x.got / x.need).toFixed(1)).join(', ')} | +${w.echo} crews ${m.ark.crews || 0}`);
    if (M.gateWon(m) && !m.finished) { M.jump(m); shop(m); }
  }
  console.log(`career ${c}: ${m.finished ? 'finished' : 'stopped'} after ${m.stats.runs} landings (${m.stats.wins} won), about ${(m.stats.runs * 1.6 / 60).toFixed(1)}h with planning, renown ${M.levelOf(m).lv}, sector ${m.sector.n}, crews ${m.ark.crews}`);
  console.log('  ' + Object.entries(per).map(([d, x]) => `d${d}:${x.w}/${x.n} g${(x.g / x.n).toFixed(1)} s${(x.s / x.n).toFixed(2)}`).join('  '));
}
