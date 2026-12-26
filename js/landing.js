// The two screens of a landing: the plan (no clock) and the run (two or three minutes).
import { RES, JOBS, BUILDINGS, EPOCHS, TECHS, EDICTS, COMMANDS, BIOMES, TRAITS, SPECIES, PERKS, EVENTS, DEMANDS, DEPTHS, TRIALS, CARGO } from './data.js';
import * as E from './engine.js';
import { num, time, sign, fxHtml, ico, chips, esc } from './view.js';

const btn = (a, label, on = true, cls = '', extra = '') => `<button data-a="${a}" class="${cls}" ${on ? '' : 'aria-disabled="true"'} ${extra}>${label}</button>`;
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const SPAN = 180; // seconds shown on the timeline
export const seen = (s, fx) => Object.fromEntries(Object.entries(fx).filter(([k]) => E.fxOpen(s, k)));

const aTown = i => { const n = EPOCHS[i].name.toLowerCase(); return (n[0] === 'a' ? 'an ' : 'a ') + n; };
export function demandText(id, need) {
  const D = DEMANDS[id];
  if (D.res) return `Make ${num(need)} ${RES[D.res].name.toLowerCase()}`;
  if (id === 'epoch') return `Grow into ${aTown(need)}`;
  return { pop: `Grow to ${Math.ceil(need)} colonists`, morale: `Keep morale at ${D.at} for ${Math.ceil(need)} seconds`, build: `Raise ${Math.ceil(need)} buildings` }[id];
}
export const perkText = p => (PERKS[p].text ? `<span class="up">${PERKS[p].text}</span>` : fxHtml(PERKS[p].fx));
export function buildingText(s, id) {
  const b = BUILDINGS[id], d = s.d, p = [];
  for (const r in b.make || {}) if (E.resOpen(s, r)) p.push(`<span class="up">+${num(b.make[r] * d.machMul * d.m(r))} ${RES[r].name.toLowerCase()}/s</span>`);
  for (const r in b.use || {}) p.push(`<span class="dn">−${num(b.use[r] * d.machMul)} ${RES[r].name.toLowerCase()}/s</span>`);
  if (b.e && d.eOn) p.push(`<span class="${b.e > 0 ? 'up' : 'dn'}">${sign(+(b.e * (b.e > 0 ? (d.src[b.src] ?? 1) * d.m('energy') : d.m('euse'))).toFixed(1))} energy</span>`);
  if (b.fx) p.push(fxHtml(seen(s, b.fx)));
  if (b.note) p.push(`<span class="mut">${b.note}</span>`);
  return p.join(' ');
}
function choiceText(s, c) {
  const p = []; if (c.cost) p.push(`<span class="pay">Pay ${chips(scaled(s, c.cost), E.supplies(s))}</span>`); if (c.give) p.push(`<span>Get ${chips(scaled(s, c.give))}</span>`); if (c.fx) p.push(fxHtml(seen(s, c.fx)));
  return p.join(' ');
}
const scaled = (s, c) => Object.fromEntries(Object.entries(c).map(([r, n]) => [r, n * s.scale]));

export function timeline(storms, name, now = null) {
  const at = t => Math.min(100, t / SPAN * 100);
  return `<div class="tl" role="img" aria-label="${storms[0][1] > 9000 ? name + ' without end' : `${name} from ${storms.map(([a, b]) => `${time(a)} to ${time(b)}`).join(', ')}`}">${storms.map(([a, b]) => `<i style="left:${at(a)}%;width:${at(b) - at(a)}%"></i>`).join('')}${now === null ? '' : `<u style="left:${at(now)}%"></u>`}${[0, 60, 120, 180].map(t => `<span style="left:${at(t)}%">${time(t)}</span>`).join('')}</div>`;
}
const sub = s => `${BIOMES[s.biome].name} world, depth ${s.depth}${s.trial ? '. Trial: ' + TRIALS[s.trial].name : ''}`;

// ---------------------------------------------------------------- shares, used by both screens
function workers(s) {
  const tot = Object.keys(JOBS).filter(j => E.jobOpen(s, j)).reduce((a, j) => a + (s.jw[j] || 0), 0) || 1, lock = s.phase === 'run' && s.trial && TRIALS[s.trial].locked;
  return `<section class="panel people"><h2>Workers <span>${s.pop}</span></h2><p class="mut">${s.phase === 'plan' ? 'Set how the crew is split. New arrivals follow the same split.' : 'Shift the split whenever you like.'}</p>
  ${Object.keys(JOBS).filter(j => E.jobOpen(s, j)).map(j => { const w = s.jw[j] || 0, J = JOBS[j]; return `<div class="job" data-k="${j}">${ico(J.res)}<span class="jn"><b>${J.name}</b><small>${s.jobs[j]} at work, ${num(s.jobs[j] * s.d.rate[j])} ${RES[J.res].name.toLowerCase()}/s</small></span>${btn(`jobw:${j}:-1`, '−', !lock && w > 0, 'sq', `aria-label="Smaller share of ${J.name}"`)}<b class="jc">${Math.round(w / tot * 100)}%</b>${btn(`jobw:${j}:1`, '+', !lock && w < 9, 'sq', `aria-label="Larger share of ${J.name}"`)}</div>`; }).join('')}</section>`;
}
const orderOf = s => E.usable(s);
function buildings(s) {
  const run = s.phase === 'run', lock = run && s.trial && TRIALS[s.trial].locked, full = E.landUsed(s) >= s.d.land, nx = run ? E.nextBuild(s) : null, ec = E.epochCost(s);
  const status = !run ? '' : full && !(nx?.wait === 'epoch') ? `<p class="warn">No land left${ec ? '. Growing makes room.' : '.'}</p>` : `<p class="mut">${nx?.wait === 'epoch' ? `Saving up to become ${aTown(s.epoch + 1)}, ${nx.eta < 1 ? 'any moment' : 'about ' + time(nx.eta)}` : nx?.id ? `Next: ${BUILDINGS[nx.id].name.toLowerCase()}` : 'Waiting for materials'}</p>`;
  return `<section class="panel blds"><h2>Buildings <span>${run ? `${E.landUsed(s)} / ${s.d.land}` : `room for ${s.d.land}`}</span></h2>
  ${run ? status : '<p class="mut">The colony builds these by itself, in the proportions you set. Zero means never.</p>'}
  <div class="grid">${orderOf(s).map(id => { const w = s.bw[id] || 0, n = s.b[id] || 0, c = E.costOf(s, id), ok = run && !lock && !full && E.canPay(s, c), B = BUILDINGS[id]; return `<div class="b${ok ? ' ok' : ''}${w ? '' : ' none'}" data-k="${id}"><div class="bh"><span class="jn"><b>${B.name}</b>${run ? `<i>${n || ''}</i>` : ''}</span>${btn(`buildw:${id}:-1`, '−', !lock && w > 0, 'sq', `aria-label="Fewer: ${B.name}"`)}<b class="jc">${w}</b>${btn(`buildw:${id}:1`, '+', !lock && w < 9, 'sq', `aria-label="More: ${B.name}"`)}</div><small>${buildingText(s, id)}</small>${run ? btn('build:' + id, `Build ${chips(c, s.res)}`, ok, 'bn', `aria-label="Build one ${B.name} now"`) : ''}</div>`; }).join('')}</div>
  ${ec ? `<div class="epoch"><div><b>Grow from ${EPOCHS[s.epoch].name.toLowerCase()} to ${EPOCHS[s.epoch + 1].name.toLowerCase()}</b><small class="mut">Doubles everything the colony makes, and adds 10 land. Costs ${chips(ec, run ? s.res : undefined)}</small></div>${btn('grow', s.grow ? 'As soon as possible' : 'Not now', !lock, s.grow ? 'on' : '')}</div>` : ''}</section>`;
}

// ---------------------------------------------------------------- the plan
export const horizon = (m, s) => ((m.ark.oracle || 0) >= 2 ? 400 : (m.ark.oracle || 0) >= 1 ? (s.storms[1]?.[0] ?? 88) : Math.min(60, s.storms[0][0] || 60));
function missing(s) {
  const a = Math.min(E.picksOf(s), s.hand.bp.length) - s.bps.length, b = Math.min(E.creedsOf(s), s.hand.perk.length) - s.perks.length, c = s.encounters.filter(e => e.pick == null).length;
  return [c && 'settle the encounter', a > 0 && `pick ${a} blueprint${a > 1 ? 's' : ''}`, b > 0 && `pick ${b} doctrine${b > 1 ? 's' : ''}`].filter(Boolean);
}
function forecastHtml(s, f) {
  if (!f) return '';
  const warn = []; if (f.hungry !== null) warn.push(`Food runs out at ${time(f.hungry)}`); if (f.dark !== null) warn.push(`Power falls short from ${time(f.dark)}`); if (f.morale < 45) warn.push(`Morale sinks to ${Math.round(f.morale)}`);
  return `<section class="panel fc" aria-live="polite"><h2>Forecast <span>${f.end ? 'to the end' : 'at ' + time(f.t)}</span></h2>
  <p>${f.pop} colonists, ${f.builds} buildings, ${EPOCHS[f.epoch].name.toLowerCase()}, morale ${Math.round(f.morale)}.</p>
  <div class="rates">${Object.keys(RES).filter(r => E.resOpen(s, r)).map(r => `<span title="${RES[r].name}">${ico(r)}${num(f.made[r])}/s</span>`).join('')}</div>
  ${s.demands.map((x, i) => `<div class="fd"><span>${demandText(x.id, E.needOf(s, x))}</span><b class="${f.demands[i] >= 1 ? 'up' : ''}">${f.demands[i] >= 2 ? num(f.demands[i]) + 'x' : Math.round(f.demands[i] * 100) + '%'}</b></div>`).join('')}
  ${warn.map(w => `<p class="warn">${w}.</p>`).join('')}
  ${f.end ? `<p class="${f.won ? 'up' : 'warn'}">${f.won ? `Holds, at grade ${ROMAN[f.grade]}, without you lifting a finger.` : 'Falls short on its own. Your commands can make up some of it.'}</p>` : `<p class="mut">Growth speeds up a lot after this, so small numbers now are normal.</p>`}</section>`;
}
export function planHtml(s, f, tip) {
  const d = s.d, B = BIOMES[s.biome], miss = missing(s), need = s.hand.bp.length > 0;
  const laws = E.has(s, 'edicts'), tiers = s.path.length, col = [];
  s.encounters.forEach((e, i) => { const ev = EVENTS[e.id]; col.push(`<section class="panel" data-k="ev${i}"><h2>${ev.name}</h2><p class="mut">${ev.text}</p><div class="pick three">${ev.choices.map((c, k) => { const old = e.pick === k, base = E.supplies(s), ok = old || Object.keys(c.cost || {}).every(r => base[r] + (e.pick != null ? (ev.choices[e.pick].cost?.[r] || 0) * s.scale : 0) >= c.cost[r] * s.scale); return btn(`encounter:${i}:${k}`, `<b>${c.label}</b><small>${choiceText(s, c)}</small>`, ok, 'opt' + (old ? ' got' : '')); }).join('')}</div></section>`); });
  if (need) col.push(`<section class="panel" data-k="bp"><h2>Blueprints <span>${s.bps.length} of ${E.picksOf(s)} picked</span></h2><p class="mut">Only what you pick here can be built, next to the basics.</p><div class="pick three">${s.hand.bp.map(id => btn('bp:' + id, `<b>${BUILDINGS[id].name}</b><small>${buildingText(s, id)}</small><small>${chips(E.costOf(s, id))}</small>`, s.bps.includes(id) || s.bps.length < E.picksOf(s) || E.picksOf(s) === 1, 'opt' + (s.bps.includes(id) ? ' got' : ''), `aria-pressed="${s.bps.includes(id)}"`)).join('')}</div></section>`);
  col.push(`<section class="panel" data-k="pk"><h2>Doctrine${E.creedsOf(s) > 1 ? 's' : ''} <span>${s.perks.length} of ${E.creedsOf(s)} picked</span></h2><div class="pick three">${s.hand.perk.map(id => btn('perk:' + id, `<b>${PERKS[id].name}</b>${PERKS[id].r > 1 ? `<em>${PERKS[id].r === 2 ? 'rare' : 'epic'}</em>` : ''}<small>${perkText(id)}</small>`, s.perks.includes(id) || s.perks.length < E.creedsOf(s) || E.creedsOf(s) === 1, `opt r${PERKS[id].r}${s.perks.includes(id) ? ' got' : ''}`, `aria-pressed="${s.perks.includes(id)}"`)).join('')}</div><div class="rowb">${btn('reroll', `Deal again (${s.rerolls} left)`, s.rerolls > 0)}</div></section>`);
  if (laws) col.push(`<section class="panel" data-k="law"><h2>Law <span>${s.edicts.length} of ${s.statute ? 2 : 1} passed, optional</span></h2><div class="pick three">${Object.keys(EDICTS).map(e => btn('law:' + e, `<b>${EDICTS[e].name}</b><small>${fxHtml(seen(s, EDICTS[e].fx))}</small>`, true, 'opt' + (s.edicts.includes(e) ? ' got' : ''))).join('')}</div></section>`);
  if (tiers) col.push(`<section class="panel" data-k="tech"><h2>Research <span>scholars unlock these in order</span></h2>${s.path.map((id, i) => `<details class="tier" data-k="t${i}" ${i === 0 && tiers <= 2 ? 'open' : ''}><summary><b>${i + 1}. ${TECHS[i].picks[id].name}</b> <small>${fxHtml(seen(s, TECHS[i].picks[id].fx))}</small> ${chips({ insight: E.techCost(s, i) })}</summary><div class="pick three">${Object.keys(TECHS[i].picks).map(k => btn(`path:${i}:${k}`, `<b>${TECHS[i].picks[k].name}</b><small>${fxHtml(seen(s, TECHS[i].picks[k].fx))}</small>`, true, 'opt' + (k === id ? ' got' : ''))).join('')}</div></details>`).join('')}</section>`);
  return `<header class="hero short"><canvas id="scene" aria-hidden="true"></canvas><div class="hero-top"><div><h1>${esc(s.name)}</h1><p>${sub(s)}</p></div><div class="speed">${btn('cancel', 'Back to the map')}${btn('menu', 'Menu')}</div></div></header>
  <div class="plancols"><div class="world">${tip ? `<div class="card tip" data-k="tip"><p>${tip}</p></div>` : ''}<section class="panel"><h2>What this world asks for</h2><ul class="asks">${s.demands.map(x => `<li>${ico(DEMANDS[x.id].res || { pop: 'people', morale: 'comfort', build: 'ore', epoch: 'shard' }[x.id])}${demandText(x.id, E.needOf(s, x))}</li>`).join('')}</ul><p class="mut">Do all of it before threat fills, in about two and a half minutes.</p>
  <h3>${B.storm.name}</h3>${timeline(s.storms, B.storm.name)}<p>${fxHtml(seen(s, scaleStorm(B.storm.fx, d.sevNext)))}</p>
  <details class="rules" data-k="force"><summary>Everything in force here</summary><div class="list">${force(s)}</div></details></section>${forecastHtml(s, f)}</div>
  <main class="choose">${col.join('')}</main><div class="split">${workers(s)}${buildings(s)}</div></div>
  <div class="dock"><div class="sup"><span class="mut">In the hold</span> ${chips(Object.fromEntries(Object.keys(RES).filter(r => s.res[r] > 0.5).map(r => [r, s.res[r]])))}</div>${btn('start', miss.length ? `First, ${miss.join(' and ')}` : 'Run', !miss.length, 'big run')}</div>`;
}
const scaleStorm = (fx, k) => Object.fromEntries(Object.entries(fx).map(([a, v]) => [a, +(v * k).toFixed(2)]));
function force(s) {
  const row = (n, fx, t) => `<div><b>${n}</b> ${t ? `<span class="mut">${t}</span>` : fxHtml(seen(s, fx))}</div>`;
  return [row(BIOMES[s.biome].name, BIOMES[s.biome].fx), ...s.traits.map(t => row(TRAITS[t].name, TRAITS[t].fx)), row(SPECIES[s.species].name, SPECIES[s.species].fx), ...s.cargo.map(c => `<div><b>${CARGO[c].name}</b> ${CARGO[c].give ? chips(scaled(s, CARGO[c].give)) : fxHtml(CARGO[c].fx)}</div>`), s.trial ? row(TRIALS[s.trial].name, null, TRIALS[s.trial].text) : '', ...DEPTHS.slice(1, s.depth + 1).map(x => row(x.name, null, x.text))].join('');
}

// ---------------------------------------------------------------- the run
function demandCard(s, x) {
  const D = DEMANDS[x.id], need = E.needOf(s, x), next = s.grade && D.res ? E.GRADES[Math.min(5, s.grade)] : 1, p = x.got / (need * next), f = x.got / need;
  const val = x.id === 'epoch' ? `${EPOCHS[x.got].name}` : x.id === 'morale' ? `${Math.floor(Math.min(x.got, need))} / ${Math.ceil(need)}s` : `${num(x.got)} / ${num(D.res ? need * next : Math.ceil(need))}`;
  return `<div class="dm${p >= 1 ? ' met' : ''}" data-k="${x.id}"><b>${demandText(x.id, need * next)}</b><div class="bar"><i style="width:${Math.min(100, p * 100)}%"></i></div><small>${val}${x.met ? `<span class="up">${D.res && f >= 1.1 ? num(f) + 'x' : 'met'}</span>` : ''}</small></div>`;
}
export function runHtml(s, tip) {
  const d = s.d, st = BIOMES[s.biome].storm, next = s.storms.find(([a, b]) => s.t < b), left = E.timeLeft(s), parts = E.threatParts(s), lock = s.trial && TRIALS[s.trial].locked, always = s.trial && TRIALS[s.trial].always;
  const cmds = lock ? '' : Object.keys(COMMANDS).filter(c => COMMANDS[c].lv <= s.lv).map((c, i) => { const C = COMMANDS[c], w = (s.cool[c] || 0) - s.t, on = s.active[c] ? s.active[c] - s.t : 0, full = C.cool * d.m('recharge'); return `<button data-k="${c}" data-a="command:${c}" class="cmd${on ? ' live' : w <= 0 ? ' ready' : ''}" ${w > 0 ? 'aria-disabled="true"' : ''}><i style="width:${on ? on / C.dur * 100 : w > 0 ? Math.max(0, 100 - w / full * 100) : 100}%"></i><b>${C.name}</b><small>${on ? `${Math.ceil(on)}s left` : w > 0 ? `ready in ${Math.ceil(w)}s` : C.text}</small></button>`; }).join('');
  return `<header class="hero"><canvas id="scene" aria-hidden="true"></canvas><div class="hero-top"><div><h1>${esc(s.name)}</h1><p>${EPOCHS[s.epoch].name} of ${s.pop} on a ${BIOMES[s.biome].name.toLowerCase()} world, depth ${s.depth}</p></div>
  <div class="speed" role="group" aria-label="Game speed">${[0, 1, 1.5, 2].filter(v => v <= s.maxSpeed).map(v => btn('speed:' + v, v === 0 ? 'Pause' : v + 'x', true, s.speed === v ? 'on' : '')).join('')}${btn('menu', 'Menu')}</div></div>
  <div class="season"><b>${s.storming ? st.name : 'Calm'}</b> ${always ? 'without end' : next ? `${s.storming ? 'passes' : `until ${st.name.toLowerCase()}`} in ${time((s.storming ? next[1] : next[0]) - s.t)}` : 'until the end'}${s.storming ? `<span class="sv">${fxHtml(seen(s, scaleStorm(st.fx, d.sev)))}</span>` : ''}</div></header>
  <section class="top3"><div class="threat${s.threat > 70 ? ' hot' : ''}"><div class="lab"><b>Threat ${Math.floor(s.threat)}%</b><span>about ${time(left)} left</span><span class="mut">${parts.map(p => `${p[0].toLowerCase()} ${p[1] > 0 ? 'speeds it up' : 'slows it'}`).join(', ')}</span></div><div class="bar"><i style="width:${s.threat}%"></i></div>${timeline(s.storms, st.name, s.t)}</div>
  <div class="dms">${s.demands.map(x => demandCard(s, x)).join('')}</div></section>
  ${s.grade ? `<div class="won"><p><b>This world is yours, grade ${ROMAN[s.grade]}.</b> ${s.grade < 6 ? `Stay for grade ${ROMAN[s.grade + 1]} and a bigger reward. You cannot lose it now.` : 'There is nothing left to prove.'}</p>${btn('finish', 'Settle it now', true, 'big')}</div>` : ''}
  ${tip ? `<div class="card tip" data-k="tip"><p>${tip}</p></div>` : ''}
  <div class="cmds">${cmds}</div>
  <div class="cols"><div class="left"><section class="panel stores"><h2>Stores</h2>${Object.keys(RES).filter(r => E.resOpen(s, r)).map(r => { const f = s.flow[r] || 0; return `<div class="res" data-k="${r}">${ico(r)}<span class="rn">${RES[r].name}</span><span class="rv">${num(s.res[r])}</span><span class="rf ${f < -0.005 ? 'dn' : 'up'}">${Math.abs(f) > 0.005 ? sign(+f.toFixed(2)) + '/s' : ''}</span></div>`; }).join('')}
  ${d.eOn ? `<div class="res" data-k="energy">${ico('energy')}<span class="rn">Energy</span><span class="rv">${num(+d.eSupply.toFixed(1))} / ${num(+d.eUse.toFixed(1))}</span><span class="rf ${d.eRatio < 1 ? 'dn' : 'up'}">${d.eRatio < 1 ? Math.round(d.eRatio * 100) + '% power' : ''}</span></div>` : ''}
  <details class="morale" data-k="mor"><summary><b>Morale ${s.morale.toFixed(0)}</b> <span class="mut">workers at ${Math.round(d.morMul * 100)}%</span></summary>${E.moraleTarget(s).filter(p => Math.round(p[1])).map(p => `<div><span>${p[0]}</span><span class="${p[1] < 0 ? 'dn' : 'up'}">${sign(Math.round(p[1]))}</span></div>`).join('')}</details>
  ${s.path.length ? `<p class="mut">${s.path[s.techs.length] ? `Researching ${E.TECH_BY_ID[s.path[s.techs.length]].name.toLowerCase()}: ${num(s.res.insight)} of ${num(E.techCost(s, s.techs.length))}` : 'All research done'}</p>` : ''}</section>${workers(s)}</div>${buildings(s)}
  <div class="card log" data-k="log"><h3>Log</h3>${s.log.slice(0, 12).map(l => `<p class="${l.kind}"><time>${time(l.t)}</time> ${esc(l.text)}</p>`).join('')}</div></div>`;
}
