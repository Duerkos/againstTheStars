// The screen you see while a colony is running.
import { RES, JOBS, CRAFTS, BUILDINGS, EPOCHS, TECHS, EDICTS, BIOMES, TRAITS, SPECIES, PERKS, EVENTS, SITES, DIRECTIVES, BONUSES, DEPTHS, TRIALS } from './data.js';
import * as E from './engine.js';
import { num, time, sign, fxHtml, ico, chips, esc } from './view.js';

const btn = (a, label, on = true, cls = '', extra = '') => `<button data-a="${a}" class="${cls}" ${on ? '' : 'aria-disabled="true"'} ${extra}>${label}</button>`;
const wait = (s, c) => { let w = 0; for (const r in c) { const miss = c[r] - s.res[r]; if (miss > 0) { if (c[r] > s.d.cap[r]) return 'needs storage'; const f = s.flow?.[r] || 0; w = Math.max(w, f > 0 ? miss / f : Infinity); } } return w === 0 ? '' : w === Infinity ? '' : time(w); };

export function outHtml(s, o) {
  const p = [];
  if (o.cost) p.push(`<span class="pay">Pay ${chips(E.scaled(s, o.cost), s.res)}</span>`);
  if (o.give) p.push(`<span>Get ${chips(E.scaled(s, o.give))}</span>`);
  if (o.stab) p.push(`<span class="up">+${o.stab} stability</span>`);
  if (o.strain) p.push(`<span class="${o.strain > 0 ? 'dn' : 'up'}">${o.strain > 0 ? '+' : '−'}${Math.abs(o.strain)} strain</span>`);
  if (o.pop) p.push(`<span class="${o.pop > 0 ? 'up' : 'dn'}">${o.pop > 0 ? '+' : '−'}${Math.abs(o.pop)} colonist${Math.abs(o.pop) > 1 ? 's' : ''}</span>`);
  if (o.draft) p.push(`<span class="up">${o.draft === 'bp' ? 'blueprint' : 'doctrine'} draft</span>`);
  if (o.lose) p.push('<span class="dn">lose a building</span>');
  if (o.perm) p.push(fxHtml(o.perm.fx));
  if (o.buff) p.push(`${fxHtml(o.buff.fx)} <span class="mut">for ${o.buff.dur}s</span>`);
  if (o.odds) p.push(`<span>${Math.round(o.odds.p * 100)}%: ${outHtml(s, o.odds.win)}</span><span>else: ${outHtml(s, o.odds.lose)}</span>`);
  return p.join(' ') || '<span class="mut">nothing happens</span>';
}
export function buildingText(s, id) {
  const b = BUILDINGS[id], d = s.d, p = [];
  if (b.make) for (const r in b.make) if (E.resOpen(s, r)) p.push(`<span class="up">+${num(r === 'credit' ? b.make[r] : b.make[r] * d.machMul * d.m(r))} ${RES[r].name.toLowerCase()}/s</span>`);
  if (b.use) for (const r in b.use) p.push(`<span class="dn">−${num(b.use[r] * d.machMul)} ${RES[r].name.toLowerCase()}/s</span>`);
  if (b.e && d.eOn) { const k = b.e > 0 ? ({ solar: BIOMES[s.biome].solar * d.m('solar'), wind: BIOMES[s.biome].wind * d.m('wind') * (s.storming ? 3 : 1), geo: E.geoOf(s), storm: s.storming ? 6 : 1 }[b.src] ?? 1) * d.m('energy') : d.m('euse'); p.push(`<span class="${b.e > 0 ? 'up' : 'dn'}">${sign(+(b.e * k).toFixed(1))} energy</span>`); }
  if (b.fx) { const fx = {}; for (const k in b.fx) if (!(k in RES) || E.resOpen(s, k)) if (!((k === 'energy' || k === 'solar') && !d.eOn) && !(k === 'hostile' && !E.has(s, 'hostility')) && !(k === 'corrode' && s.depth < 5) && !(k === 'survey' && !E.has(s, 'survey'))) fx[k] = b.fx[k]; p.push(fxHtml(fx)); }
  if (b.note) p.push(`<span class="mut">${b.note}</span>`);
  return p.join(' ');
}
export const perkText = p => PERKS[p].text ? `<span class="up">${PERKS[p].text}</span>` : fxHtml(PERKS[p].fx);

function meters(s) {
  const G = E.goal(s), [a, b] = E.stabRate(s), sr = E.strainRate(s), marks = [1, 2, 3, 4, 5, 7, 9, 11, 13];
  const len = E.LEN(s), into = s.t % len, left = s.storming ? len - into : E.CALM - into, st = BIOMES[s.biome].storm;
  return `<header class="hero"><canvas id="scene" aria-hidden="true"></canvas><div class="hero-top"><div><h1>${esc(s.name)}</h1><p>${BIOMES[s.biome].name} world, depth ${s.depth}${s.traits.length ? '. ' + s.traits.map(t => TRAITS[t].name).join(', ') : ''}${s.trial ? '. Trial: ' + TRIALS[s.trial].name : ''}</p></div>
  <div class="speed" role="group" aria-label="Game speed">${[0, 1, 1.5, 2].filter(v => v <= s.maxSpeed).map(v => btn('speed:' + v, v === 0 ? 'Pause' : v + 'x', true, s.speed === v ? 'on' : '')).join('')}${btn('menu', 'Menu')}</div></div>
  <div class="season"><b>${s.storming ? st.name : 'Calm'}</b> <span>${s.trial && TRIALS[s.trial].always ? 'without end' : `${time(left)} left`}, season ${s.cycle + 1}</span><span class="sv">${s.storming ? 'Now' : 'Then ' + st.name.toLowerCase()}: ${fxHtml(Object.fromEntries(Object.entries(st.fx).filter(([k]) => !(k in RES || k === 'solar' || k === 'energy' || k === 'euse' || k === 'survey') || (k in RES ? E.resOpen(s, k) : k === 'survey' ? E.has(s, 'survey') : s.d.eOn)).map(([k, v]) => [k, +(v * (s.storming ? s.d.sev : (0.55 + 0.1 * s.cycle) * (1 + 0.02 * s.depth) * s.d.m('storm') * (1 + 0.06 * s.hostLvl))).toFixed(2)])))}</span></div></header>
  <section class="meters"><div class="meter stab"><div class="lab"><b>Stability</b><span>${s.stab.toFixed(1)} / ${G}</span><span class="mut">+${(a + b).toFixed(2)}/min</span></div><div class="bar"><i style="width:${Math.min(100, s.stab / G * 100)}%"></i>${marks.filter(m => m < G).map(m => `<u style="left:${m / G * 100}%" class="${s.stab >= m ? 'got' : ''}"></u>`).join('')}</div></div>
  <div class="meter strain${s.strain > 10 ? ' hot' : ''}"><div class="lab"><b>Strain</b><span>${s.strain.toFixed(1)} / ${E.STRAIN_MAX}</span><span class="mut">+${sr.toFixed(2)}/min</span></div><div class="bar"><i style="width:${Math.min(100, s.strain / E.STRAIN_MAX * 100)}%"></i></div></div></section>`;
}

function decisions(s, tips) {
  const o = [];
  if (tips) o.push(`<div class="card tip" data-k="tip"><p>${tips}</p></div>`);
  if (s.event) { const ev = EVENTS[s.event.id]; o.push(`<div class="card event" data-k="ev-${s.event.id}"><div class="ch"><h3>${ev.name}</h3><span class="clock">${time(s.event.until - s.t)}</span></div><p>${ev.text}</p>${E.openChoices(s, ev).map(c => btn('event:' + c.i, `<b>${c.label}</b><small>${outHtml(s, c.out)}</small>`, !c.out.cost || E.canPay(s, E.scaled(s, c.out.cost)), 'opt')).join('')}</div>`); }
  for (const x of s.sites) if (x.work >= x.need) { const S = SITES[x.kind]; o.push(`<div class="card event" data-k="si-${x.id}"><div class="ch"><h3>${S.name}</h3><span class="mut">surveyed</span></div>${E.openChoices(s, S).map(c => btn(`site:${x.id}:${c.i}`, `<b>${c.label}</b><small>${outHtml(s, c.out)}</small>`, !c.out.cost || E.canPay(s, E.scaled(s, c.out.cost)), 'opt')).join('')}</div>`); }
  if (s.drafts.length) { const d = s.drafts[0]; o.push(`<div class="card draft" data-k="dr-${d.kind}"><div class="ch"><h3>${d.kind === 'bp' ? 'Choose a blueprint' : 'Choose a doctrine'}</h3><span class="mut">${s.drafts.length > 1 ? `${s.drafts.length - 1} more waiting` : ''}</span></div>${d.options.map(id => d.kind === 'bp' ? btn('draft:0:' + id, `<b>${BUILDINGS[id].name}</b><small>${buildingText(s, id)}</small><small class="mut">Costs ${chips(E.costOf(s, id))}</small>`, true, 'opt') : btn('draft:0:' + id, `<b>${PERKS[id].name}</b>${PERKS[id].r > 1 ? `<em>${PERKS[id].r === 2 ? 'rare' : 'epic'}</em>` : ''}<small>${perkText(id)}</small>`, true, 'opt r' + PERKS[id].r)).join('')}${btn('reroll:0', `Reroll (${s.rerolls} left)`, s.rerolls > 0, 'thin')}</div>`); }
  if (s.trader) o.push(`<div class="card trade" data-k="trader"><div class="ch"><h3>Trader in orbit</h3><span class="clock">${time(s.trader.until - s.t)}</span></div>${s.trader.wants.map((w, i) => btn('sell:' + i, `<b>Sell ${chips({ [w.res]: w.n }, s.res)}</b><small>for ${chips({ credit: w.pay })} <span class="mut">${w.left} left</span></small>`, w.left > 0 && s.res[w.res] >= w.n, 'opt row')).join('')}${s.trader.sells.map((x, i) => btn('buy:' + i, `<b>${x.what}</b><small>${x.sold ? 'sold' : chips({ credit: x.price }, s.res)}</small>`, !x.sold && s.res.credit >= x.price, 'opt row')).join('')}</div>`);
  // directives
  o.push(`<div class="card dirs" data-k="dirs"><div class="ch"><h3>Directives</h3><span class="mut">+1 stability each</span></div>${s.directives.map((x, i) => { const [p, n] = E.directiveProgress(s, x), D = DIRECTIVES[x.id], ok = D.kind === 'deliver' && p >= n; return `<div class="dir"><div><b>${dirText(s, x)}</b><small>${num(Math.min(p, n))} / ${num(n)}${D.kind === 'morale' ? ' seconds' : ''}, reward ${BONUSES[x.bonus].text}</small><div class="bar thinbar"><i style="width:${Math.min(100, p / n * 100)}%"></i></div></div>${D.kind === 'deliver' ? btn('deliver:' + i, 'Deliver', ok, ok ? 'go' : '') : ''}${btn('drop:' + i, '×', true, 'x', 'aria-label="Abandon this directive, +0.75 strain" title="Abandon, +0.75 strain"')}</div>`; }).join('')}${s.offers.length && s.directives.length < 2 ? `<p class="mut">Pick one to take on:</p>${s.offers.map((x, i) => btn('offer:' + i, `<b>${dirText(s, x)}</b><small>Reward: ${BONUSES[x.bonus].text}</small>`, true, 'opt')).join('')}` : s.directives.length < 2 ? `<p class="mut">Next offer in ${time(s.nextOffer - s.t)}</p>` : ''}</div>`);
  return o.join('');
}
function dirText(s, x) { const D = DIRECTIVES[x.id]; return { deliver: () => `Deliver ${num(x.n)} ${RES[D.res]?.name.toLowerCase()}`, pop: () => `Grow to ${x.n} colonists`, morale: () => `Keep morale at ${x.n} for ${D.hold}s`, tech: () => 'Research a technology', site: () => 'Survey a site', build: () => `Raise ${D.add} buildings`, energy: () => `Have ${x.n} spare energy` }[D.kind](); }

function stores(s) {
  const d = s.d;
  return `<section class="panel stores"><h2>Stores</h2>${Object.keys(RES).filter(r => E.resOpen(s, r)).map(r => { const f = s.flow?.[r] || 0, cap = d.cap[r], full = cap !== Infinity && s.res[r] >= cap * 0.995; return `<div class="res${full ? ' full' : ''}" data-k="${r}">${ico(r)}<span class="rn">${RES[r].name}</span><span class="rv">${num(s.res[r])}${cap === Infinity ? '' : `<small>/${num(cap)}</small>`}</span><span class="rf ${f < -0.005 ? 'dn' : 'up'}">${Math.abs(f) > 0.005 ? sign(+f.toFixed(2)) + '/s' : ''}</span></div>`; }).join('')}
  ${d.eOn ? `<div class="res" data-k="energy">${ico('energy')}<span class="rn">Energy</span><span class="rv">${num(+d.eSupply.toFixed(1))}<small>/${num(+d.eUse.toFixed(1))} used</small></span><span class="rf ${d.eSupply < d.eUse ? 'dn' : 'up'}">${d.eSupply < d.eUse ? Math.round(d.eRatio * 100) + '% power' : ''}</span></div>` : ''}
  <div class="crafts">${Object.keys(CRAFTS).filter(c => E.resOpen(s, c)).map(c => { const F = CRAFTS[c].from; let max = Infinity; for (const r in F) max = Math.min(max, s.res[r] / F[r]); const y = d.m('craft'), unit = s.scale * 2 ** s.epoch; return `<div class="craft" data-k="${c}"><span>Craft ${RES[c].name.toLowerCase()} <small class="mut">${chips(Object.fromEntries(Object.keys(F).map(r => [r, F[r] / y])))}each</small></span>${btn(`craft:${c}:${2 ** s.epoch}`, '+' + num(unit * y), max >= unit)}${btn(`craft:${c}:half`, 'half', max >= unit)}${btn(`craft:${c}:max`, 'max', max >= unit * 0.2)}${s.flags.crafter ? btn('autoCraft:' + c, 'auto', true, s.autoCraft[c] ? 'on' : '') : ''}</div>`; }).join('')}</div></section>`;
}
function people(s) {
  const d = s.d, fr = E.free(s), mt = E.moraleTarget(s);
  return `<section class="panel people"><h2>Colonists <span>${s.pop} / ${d.housing}</span></h2>
  <details class="morale" data-k="mor"><summary><b>Morale ${s.morale.toFixed(0)}</b> <span class="mut">expected ${E.demand(s).toFixed(0)}, workers at ${Math.round(d.morMul * 100)}%</span></summary>${mt.filter(p => p[1]).map(p => `<div><span>${p[0]}</span><span class="${p[1] < 0 ? 'dn' : 'up'}">${sign(Math.round(p[1]))}</span></div>`).join('')}</details>
  ${E.has(s, 'hostility') ? `<div class="host"><span><b>Hostility ${s.hostLvl}</b> <small class="mut">${Math.round(d.hostPts % 25)}/25 to next. Each level: −3 morale, worse storms</small></span>${btn('vigil', s.vigil ? 'End vigil' : 'Hold vigil', true, s.vigil ? 'on' : '', `title="Burns ${num(E.vigilCost(s))} food per second, -25 hostility"`)}</div>` : ''}
  ${Object.keys(JOBS).filter(j => E.jobOpen(s, j)).map(j => `<div class="job" data-k="${j}">${btn('star:' + j, s.star === j ? '★' : '☆', true, 'star' + (s.star === j ? ' on' : ''), `aria-label="Send new colonists to ${JOBS[j].name}" title="New colonists go here"`)}<span class="jn">${JOBS[j].name}<small>${j === 'scout' ? `${num(+(s.jobs[j] * d.rate[j] + d.f('scouts') * d.m('survey')).toFixed(1))} survey/s` : `${num(+(s.jobs[j] * d.rate[j]).toFixed(2))} ${JOBS[j].res}/s`}</small></span>${btn(`job:${j}:-1`, '−', s.jobs[j] > 0, 'sq', `aria-label="Fewer ${JOBS[j].name}"`)}<b class="jc">${s.jobs[j]}</b>${btn(`job:${j}:1`, '+', fr > 0, 'sq', `aria-label="More ${JOBS[j].name}"`)}${btn(`move:${j}`, 'all', fr > 0, 'sq w')}</div>`).join('')}
  <p class="${fr ? 'warn' : 'mut'}">${fr ? `${fr} idle colonist${fr > 1 ? 's' : ''}` : s.pop >= d.housing ? 'No free beds. Build housing to grow.' : 'Everyone has work.'}</p></section>`;
}
const GROUPS = ['Raw', 'Power', 'Industry', 'Colony', 'Knowledge', 'Stability'];
function build(s) {
  const used = E.landUsed(s), full = used >= s.d.land, ec = E.epochCost(s), lim = s.trial && s.epoch >= (TRIALS[s.trial].epochMax ?? 9);
  return `<div class="epoch"><div><b>${EPOCHS[s.epoch].name}</b>${ec && !lim ? ` <span class="mut">Next: ${EPOCHS[s.epoch + 1].name}. Doubles all production, more storage and land, +0.5 stability${E.has(s, 'hostility') ? ', +14 hostility' : ''}</span>` : ' <span class="mut">Fully grown</span>'}</div>${ec && !lim ? btn('epoch', `Advance ${chips(ec, s.res)} <small>${wait(s, ec)}</small>`, E.canPay(s, ec), 'big') : ''}</div>
  <p class="land ${full ? 'warn' : 'mut'}">Land ${used} / ${s.d.land}${full ? '. No room left: raze something or advance.' : ''}</p>
  ${GROUPS.map(g => { const ids = Object.keys(BUILDINGS).filter(id => BUILDINGS[id].group === g && (BUILDINGS[id].ess || s.bps.includes(id)) && E.buildOpen(s, id)); return ids.length ? `<h3 data-k="h${g}">${g}</h3><div class="grid" data-k="g${g}">${ids.map(id => { const c = E.costOf(s, id), ok = E.canPay(s, c) && !full, n = s.b[id] || 0, off = s.off[id] || 0, ru = s.rust[id] || 0, B = BUILDINGS[id]; return `<div class="b${ok ? ' ok' : ''}" data-k="${id}">${btn('build:' + id, `<span class="bt"><b>${B.name}</b><i>${n || ''}</i></span><small>${buildingText(s, id)}</small><span class="bc">${chips(c, s.res)}<small class="mut">${E.canPay(s, c) ? '' : wait(s, c)}</small></span>`, ok, 'bb')}${n || s.flags.foremen ? `<div class="bx">${ru ? btn('repair:' + id, `Repair ${ru} ${chips(E.repairCost(s, id), s.res)}`, E.canPay(s, E.repairCost(s, id)), 'warnb') : ''}${s.flags.foremen ? btn('auto:' + id, 'auto', true, s.auto[id] ? 'on' : '') : ''}${n && (B.use || B.e < 0) ? btn('power:' + id, off ? 'off' : 'on', true, off ? '' : 'on') : ''}${n ? btn('raze:' + id, 'raze', true, '', 'title="Refunds half"') : ''}</div>` : ''}</div>`; }).join('')}</div>` : ''; }).join('')}`;
}
function research(s) {
  return `<p class="mut">One technology per tier. The others close for this landing${s.flags.thesis > 0 ? `, but you may take ${s.flags.thesis} extra at triple price` : ''}.</p>` + TECHS.map((T, i) => { const c = { insight: E.techCost(s, i) }, open = E.techOpen(s, i); return `<div class="tier" data-k="t${i}"><h3>Tier ${i + 1} <span>${open ? chips(c, s.res) + ' ' + wait(s, c) : ''}</span></h3><div class="grid three">${Object.keys(T.picks).map(id => { const got = s.techs.includes(id); return btn('tech:' + id, `<b>${T.picks[id].name}</b><small>${fxHtml(T.picks[id].fx)}</small>`, open && !got && E.canPay(s, c), 'opt' + (got ? ' got' : !open ? ' shut' : '')); }).join('')}</div></div>`; }).join('');
}
function survey(s) {
  return `<p class="mut">Scouts explore one site at a time. ${s.res.relic >= 1 ? 'A relic can be spent in two ways:' : 'Relics can be spent to calm the planet or adopt a doctrine.'}</p>${s.res.relic >= 1 ? `<div class="rowb">${btn('relic:calm', 'Spend 1 relic: −1.75 strain')}${btn('relic:perk', 'Spend 1 relic: doctrine draft')}</div>` : ''}<div class="grid">${s.sites.map(x => { const S = SITES[x.kind], done = x.work >= x.need, on = s.target === x.id, sp = s.jobs.scout * s.d.rate.scout + s.d.f('scouts') * s.d.m('survey'); return `<div class="site${on ? ' on' : ''}" data-k="s${x.id}"><b>${S.name}</b><small class="mut">${E.openChoices(s, S).map(c => c.label.toLowerCase()).join(', ')}</small><div class="bar thinbar"><i style="width:${Math.min(100, x.work / x.need * 100)}%"></i></div>${done ? '<span class="up">Waiting for your choice</span>' : btn('target:' + x.id, on ? `Surveying${sp > 0 ? ', ' + time((x.need - x.work) / sp) : ': assign scouts'}` : 'Send scouts', true, on ? 'on' : '')}</div>`; }).join('') || '<p>Nothing left to find here.</p>'}</div>`;
}
function council(s) {
  return `${E.has(s, 'edicts') ? `<h3>Edicts <span>${s.flags.statute ? 'two' : 'one'} at a time${s.edictCd > s.t ? ', next change in ' + time(s.edictCd - s.t) : ''}</span></h3><div class="grid">${Object.keys(EDICTS).map(e => btn('edict:' + e, `<b>${EDICTS[e].name}</b><small>${fxHtml(EDICTS[e].fx)}</small>`, s.edicts.includes(e) || s.edictCd <= s.t, 'opt' + (s.edicts.includes(e) ? ' got' : ''))).join('')}</div>` : ''}
  <h3>Doctrines</h3><div class="list">${s.perks.map(p => `<div><b>${PERKS[p].name}</b> ${perkText(p)}</div>`).join('') || '<p class="mut">None yet.</p>'}</div>
  <h3>In force</h3><div class="list"><div><b>${SPECIES[s.species].name}</b> ${fxHtml(SPECIES[s.species].fx)}</div><div><b>${BIOMES[s.biome].name}</b> ${fxHtml(BIOMES[s.biome].fx)}</div>${s.traits.map(t => `<div><b>${TRAITS[t].name}</b> ${fxHtml(TRAITS[t].fx)}</div>`).join('')}${s.perms.filter(p => Object.values(p.fx).some(Boolean)).map(p => `<div><b>${p.name}</b> ${fxHtml(p.fx)}</div>`).join('')}${s.buffs.map(b => `<div><b>${b.name}</b> ${fxHtml(b.fx)} <span class="mut">${time(b.until - s.t)}</span></div>`).join('')}${DEPTHS.slice(1, s.depth + 1).map(d => `<div><b>${d.name}</b> <span class="mut">${d.text}</span></div>`).join('')}</div>`;
}

export function landingHtml(s, ui, tips) {
  const tabs = [['build', 'Build'], E.has(s, 'research') && ['research', 'Research'], E.has(s, 'survey') && ['survey', 'Survey'], ['council', 'Council']].filter(Boolean);
  const canTech = E.has(s, 'research') && TECHS.some((T, i) => !s.techs.some(t => E.TECH_BY_ID[t].tier === i) && E.techOpen(s, i) && s.res.insight >= E.techCost(s, i));
  const mark = { research: canTech, survey: E.has(s, 'survey') && s.target == null && s.sites.length > 0 };
  return `${meters(s)}<div class="cols"><aside class="right">${decisions(s, tips)}<div class="card log" data-k="log"><h3>Log</h3>${s.log.slice(0, 12).map(l => `<p class="${l.kind}"><time>${time(l.t)}</time> ${esc(l.text)}</p>`).join('')}</div></aside><div class="left">${stores(s)}${people(s)}</div><main class="mid panel"><nav class="tabs">${tabs.map(([k, n]) => btn('tab:' + k, n + (mark[k] ? '<i class="dot"></i>' : ''), true, ui.tab === k ? 'on' : '')).join('')}</nav><div class="body" data-k="b-${ui.tab}">${ui.tab === 'research' ? research(s) : ui.tab === 'survey' ? survey(s) : ui.tab === 'council' ? council(s) : build(s)}</div></main></div>`;
}
