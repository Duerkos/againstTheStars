// The two screens of a landing: the plan (spend matter, no clock) and the run (the colony's first year).
import { RES, JOBS, BUILDINGS, EPOCHS, TECHS, EDICTS, COMMANDS, BIOMES, TRAITS, SPECIES, PERKS, EVENTS, DEMANDS, DEPTHS, TRIALS, CARGO } from './data.js';
import * as E from './engine.js';
import { num, sign, fxHtml, ico, chips, esc } from './view.js';

const btn = (a, label, on = true, cls = '', extra = '') => `<button data-a="${a}" class="${cls}" ${on ? '' : 'aria-disabled="true"'} ${extra}>${label}</button>`;
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
export const seen = (s, fx) => Object.fromEntries(Object.entries(fx).filter(([k]) => E.fxOpen(s, k)));
export const dayOf = (s, t) => Math.min(365, Math.floor(t / s.year * 365) + (t < s.year ? 1 : 0));
const aStage = i => { const n = EPOCHS[i].name.toLowerCase(); return (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n; };

export function demandText(id, need) {
  const D = DEMANDS[id];
  if (D.res) return `Make ${num(need)} ${RES[D.res].name.toLowerCase()}`;
  if (id === 'feed') return 'Grow all its own food';
  if (id === 'epoch') return `Grow into ${aStage(need)}`;
  if (id === 'pop') return `Reach ${Math.ceil(need)} colonists`;
  return `Keep morale at ${D.at} for ${Math.round(need / E.YEAR * 365)} days`;
}
const goalIcon = id => ico(DEMANDS[id].res || { feed: 'food', pop: 'people', morale: 'comfort', epoch: 'shard' }[id]);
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

// the year as a strip: four quarters, storms marked
export function yearStrip(s, now = null) {
  const at = t => Math.min(100, t / s.year * 100), name = BIOMES[s.biome].storm.name;
  return `<div class="tl" role="img" aria-label="${name}: ${s.storms.map(([a, b]) => `day ${dayOf(s, a)} to ${dayOf(s, b)}`).join(', ')}">${now === null ? '' : `<em style="width:${at(now)}%"></em>`}${s.storms.map(([a, b]) => `<i style="left:${at(a)}%;width:${at(b) - at(a)}%"></i>`).join('')}${['Spring', 'Summer', 'Autumn', 'Winter'].map((q, i) => `<span style="left:${i * 25}%">${q}</span>`).join('')}</div>`;
}
const sub = s => `${BIOMES[s.biome].name} world, depth ${s.depth}${s.trial ? '. Trial: ' + TRIALS[s.trial].name : ''}`;
const scaleStorm = (fx, k) => Object.fromEntries(Object.entries(fx).map(([a, v]) => [a, +(v * k).toFixed(2)]));

function crew(s) {
  const js = Object.keys(JOBS).filter(j => E.jobOpen(s, j)), tot = js.reduce((a, j) => a + (s.jw[j] || 0), 0) || 1, plan = s.phase === 'plan', lock = !plan && s.trial && TRIALS[s.trial].locked;
  return `<section class="panel people"><h2>Crew <span>${s.pop}${plan ? ' at landing' : ` of ${Math.floor(s.d.housing)} beds`}</span></h2>${plan ? `<p class="mut">More colonists land during the year, up to ${Math.floor(s.d.housing)} beds, and follow the same split.</p>` : ''}
  ${js.map(j => { const w = s.jw[j] || 0, J = JOBS[j]; return `<div class="job" data-k="${j}">${ico(J.res)}<span class="jn"><b>${J.name}</b><small>${s.jobs[j]} make ${num(s.jobs[j] * s.d.rate[j])} ${RES[J.res].name.toLowerCase()}/s${J.use ? `, from ${Object.keys(J.use).map(r => RES[r].name.toLowerCase()).join(' and ')}` : ''}</small></span>${btn(`jobw:${j}:-1`, '−', !lock && w > 0, 'sq', `aria-label="Smaller share: ${J.name}"`)}<b class="jc">${Math.round(w / tot * 100)}%</b>${btn(`jobw:${j}:1`, '+', !lock && w < 9, 'sq', `aria-label="Larger share: ${J.name}"`)}</div>`; }).join('')}</section>`;
}

// ---------------------------------------------------------------- the plan
function missing(s) {
  const a = Math.min(E.picksOf(s), s.hand.bp.length) - s.bps.length, b = Math.min(E.creedsOf(s), s.hand.perk.length) - s.perks.length, c = s.encounters.filter(e => e.pick == null).length;
  return [c && 'an answer to the encounter', a > 0 && `${a} blueprint${a > 1 ? 's' : ''}`, b > 0 && `${b} doctrine${b > 1 ? 's' : ''}`].filter(Boolean);
}
const verdict = x => (x >= 1.15 ? ['up', 'on course'] : x >= 0.85 ? ['', 'close'] : x >= 0.45 ? ['dn', 'short'] : ['dn', 'far off']);
function goals(s, f, last, oracle) {
  const exact = x => (x >= 2 ? num(x) + 'x' : Math.round(x * 100) + '%'), warn = [];
  if (f.hungry !== null) warn.push(`Food runs out around day ${dayOf(s, f.hungry)}. More hydroponics or botanists would fix it.`);
  if (f.dark !== null) warn.push(`Power runs short from day ${dayOf(s, f.dark)}.`);
  if (f.morale < 40) warn.push('Morale will be low, and unhappy crews work slowly.');
  return `<section class="panel goals"><h2>To stand on its own</h2><p class="mut">By day 365 this colony must do all of this, or everyone leaves.</p>
  <div class="gl"><div class="gh"><span></span>${last ? '<span>last try</span>' : ''}<span>this plan</span></div>${s.demands.map((x, i) => { const v = x.id === 'feed' && f.demands[i] < 1 ? ['dn', 'hungry'] : x.id === 'feed' ? ['up', 'on course'] : verdict(f.demands[i]), l = last?.got[x.id]; return `<div class="g" data-k="${x.id}">${goalIcon(x.id)}<b>${demandText(x.id, E.needOf(s, x))}</b>${last ? `<span class="${l >= 1 ? 'up' : 'dn'}">${l === undefined ? '' : exact(l)}</span>` : ''}<span class="${v[0]}">${oracle && x.id !== 'feed' ? exact(f.demands[i]) : v[1]}</span></div>`; }).join('')}</div>
  ${oracle > 1 ? `<p class="${f.won ? 'up' : 'dn'}">${f.won ? `Heading for grade ${ROMAN[f.grade]} without a single command.` : 'Not enough without your commands.'}</p>` : ''}${warn.map(w => `<p class="dn">${w}</p>`).join('')}
  <div class="weather"><b>${BIOMES[s.biome].storm.name}</b> ${fxHtml(seen(s, scaleStorm(BIOMES[s.biome].storm.fx, s.d.sevNext)))}</div>${yearStrip(s)}</section>`;
}
function build(s) {
  const left = E.matterLeft(s), b = E.budget(s);
  return `<section class="panel blds"><h2>Build <span>${Object.values(s.b).reduce((x, y) => x + y, 0)} buildings</span></h2><p class="mut">Everything lands on day one. Each copy costs more than the last.</p>
  <div class="mt"><div class="bar"><i style="width:${Math.max(0, left / b * 100)}%"></i></div><span><b>${left}</b> of ${b} matter left</span>${btn('clear', 'Clear', Object.keys(s.b).length > 0)}</div>
  <div class="rows">${E.usable(s).map(id => { const n = s.b[id] || 0, p = E.priceOf(s, id), ok = p <= left; return `<div class="row${n ? ' has' : ''}" data-k="${id}"><span class="jn"><b>${BUILDINGS[id].name}</b><small>${buildingText(s, id)}</small></span>${btn(`place:${id}:-1`, '−', n > 0, 'sq', `aria-label="Remove one ${BUILDINGS[id].name}"`)}<b class="jc">${n}</b>${btn(`place:${id}:1`, `<b>+</b><small>${p}</small>`, ok, 'sq add', `aria-label="Add one ${BUILDINGS[id].name} for ${p} matter"`)}</div>`; }).join('')}</div></section>`;
}
const pick = (k, title, note, done, chosen, body) => `<details class="panel pk" data-k="${k}" ${done ? '' : 'open'}><summary><h2>${title} <span>${note}</span></h2>${chosen ? `<p>${chosen}</p>` : ''}</summary>${body}</details>`;
export function planHtml(s, f, { tip = null, last = null, oracle = 0 } = {}) {
  const miss = missing(s), left = E.matterLeft(s), col = [], P = E.picksOf(s), C = E.creedsOf(s);
  s.encounters.forEach((e, i) => { const ev = EVENTS[e.id]; col.push(pick('ev' + i, ev.name, e.pick == null ? 'your call' : '', e.pick != null, e.pick == null ? '' : ev.choices[e.pick].label, `<p class="mut">${ev.text}</p><div class="pick three">${ev.choices.map((c, k) => btn(`encounter:${i}:${k}`, `<b>${c.label}</b><small>${fxHtml(seen(s, c.fx))}</small>`, true, 'opt' + (e.pick === k ? ' got' : ''), `aria-pressed="${e.pick === k}"`)).join('')}</div>`)); });
  col.push(pick('bp', 'Blueprints', `${s.bps.length} of ${P}`, s.bps.length >= P, s.bps.map(b => BUILDINGS[b].name).join(', '), `<p class="mut">These join the basics in your build list.</p><div class="pick three">${s.hand.bp.map(id => btn('bp:' + id, `<b>${BUILDINGS[id].name}</b><em>${E.priceOf(s, id, 0)}</em><small>${buildingText(s, id)}</small>`, s.bps.includes(id) || s.bps.length < P || P === 1, 'opt' + (s.bps.includes(id) ? ' got' : ''), `aria-pressed="${s.bps.includes(id)}"`)).join('')}</div>`));
  col.push(pick('pk', C > 1 ? 'Doctrines' : 'Doctrine', `${s.perks.length} of ${C}`, s.perks.length >= C, s.perks.map(b => PERKS[b].name).join(', '), `<div class="pick three">${s.hand.perk.map(id => btn('perk:' + id, `<b>${PERKS[id].name}</b>${PERKS[id].r > 1 ? `<em>${PERKS[id].r === 2 ? 'rare' : 'epic'}</em>` : ''}<small>${perkText(id)}</small>`, s.perks.includes(id) || s.perks.length < C || C === 1, `opt r${PERKS[id].r}${s.perks.includes(id) ? ' got' : ''}`, `aria-pressed="${s.perks.includes(id)}"`)).join('')}</div><div class="rowb">${btn('reroll', `Deal both hands again (${s.rerolls} left)`, s.rerolls > 0)}</div>`));
  if (E.has(s, 'edicts')) col.push(pick('law', 'Law', 'optional', true, s.edicts.map(e => EDICTS[e].name).join(', ') || 'None passed', `<div class="pick three">${Object.keys(EDICTS).map(e => btn('law:' + e, `<b>${EDICTS[e].name}</b><small>${fxHtml(seen(s, EDICTS[e].fx))}</small>`, true, 'opt' + (s.edicts.includes(e) ? ' got' : ''), `aria-pressed="${s.edicts.includes(e)}"`)).join('')}</div>`));
  if (s.path.length) col.push(pick('tech', 'Research', 'in this order', true, s.path.map((id, i) => TECHS[i].picks[id].name).join(', '), s.path.map((id, i) => `<h3>${i + 1}. ${chips({ insight: E.techCost(s, i) })}</h3><div class="pick three">${Object.keys(TECHS[i].picks).map(k => btn(`path:${i}:${k}`, `<b>${TECHS[i].picks[k].name}</b><small>${fxHtml(seen(s, TECHS[i].picks[k].fx))}</small>`, true, 'opt' + (k === id ? ' got' : ''), `aria-pressed="${k === id}"`)).join('')}</div>`).join('')));
  return `<header class="hero short"><canvas id="scene" aria-hidden="true"></canvas><div class="hero-top"><div><h1>${esc(s.name)}</h1><p>${sub(s)}</p></div><div class="speed">${btn('cancel', 'Map')}${btn('menu', 'Menu')}</div></div></header>
  <div class="plancols"><div class="world">${tip ? `<div class="card tip" data-k="tip"><p>${tip}</p></div>` : ''}${goals(s, f, last, oracle)}<details class="panel rules" data-k="force"><summary>Everything in force here</summary><div class="list">${force(s)}</div></details></div>
  <div class="choose">${col.join('')}</div><div class="split">${build(s)}${crew(s)}</div></div>
  <div class="dock"><span class="dl"><b>${left}</b> matter left</span>${btn('start', miss.length ? `First pick ${miss.join(' and ')}` : 'Land and run the year', !miss.length, 'big run')}</div>`;
}
function force(s) {
  const row = (n, fx, t) => `<div><b>${n}</b> ${t ? `<span class="mut">${t}</span>` : fxHtml(seen(s, fx))}</div>`;
  return [row(BIOMES[s.biome].name, BIOMES[s.biome].fx), ...s.traits.map(t => row(TRAITS[t].name, TRAITS[t].fx)), row(SPECIES[s.species].name, SPECIES[s.species].fx), ...s.cargo.map(c => row(CARGO[c].name, CARGO[c].fx)), s.trial ? row(TRIALS[s.trial].name, null, TRIALS[s.trial].text) : '', ...DEPTHS.slice(1, s.depth + 1).map(x => row(x.name, null, x.text))].join('');
}

// ---------------------------------------------------------------- the first year
function goalCard(s, x) {
  const D = DEMANDS[x.id], need = E.needOf(s, x), next = s.grade && D.res ? E.GRADES[Math.min(5, s.grade)] : 1, f = x.got / need;
  const val = x.id === 'epoch' ? EPOCHS[x.got].name : x.id === 'feed' ? (x.met ? 'fed' : s.flow.food < 0 ? 'eating the stores' : '') : x.id === 'morale' ? `morale ${Math.round(s.morale)}` : `${num(x.got)} / ${num(D.res ? need * next : Math.ceil(need))}`;
  return `<div class="dm${x.met ? ' met' : ''}" data-k="${x.id}"><b>${goalIcon(x.id)}${demandText(x.id, need * next)}</b><div class="bar"><i style="width:${Math.min(100, f / next * 100)}%"></i></div><small><span>${val}</span>${D.res && f >= 1 ? `<span class="up">${num(f)}x</span>` : ''}</small></div>`;
}
export function runHtml(s, tip = null) {
  const d = s.d, st = BIOMES[s.biome].storm, lock = s.trial && TRIALS[s.trial].locked;
  const cmds = lock ? '' : Object.keys(COMMANDS).filter(c => COMMANDS[c].lv <= s.lv).map(c => { const C = COMMANDS[c], w = (s.cool[c] || 0) - s.t, on = s.active[c] ? s.active[c] - s.t : 0, full = C.cool * d.m('recharge'); return `<button data-k="${c}" data-a="command:${c}" class="cmd${on ? ' live' : w <= 0 ? ' ready' : ''}" ${w > 0 ? 'aria-disabled="true"' : ''}><i style="width:${on ? on / C.dur * 100 : w > 0 ? Math.max(0, 100 - w / full * 100) : 100}%"></i><b>${C.name}</b><small>${C.text}</small></button>`; }).join('');
  return `<header class="hero"><canvas id="scene" aria-hidden="true"></canvas><div class="hero-top"><div><h1>Day ${dayOf(s, s.t)}</h1><p>${esc(s.name)}, ${EPOCHS[s.epoch].name.toLowerCase()} of ${s.pop}${s.fled ? `, ${s.fled} left` : ''}</p></div>
  <div class="speed">${btn('pause', s.speed ? 'Pause' : 'Resume', true, s.speed ? '' : 'on')}${btn('menu', 'Menu')}</div></div>
  <div class="season"><b>${s.storming ? st.name : `Growth ${num(+(d.boom * d.epochMul).toFixed(1))}x`}</b>${s.storming ? ` <span class="sv">${fxHtml(seen(s, scaleStorm(st.fx, d.sev)))}</span>` : ''}</div></header>
  <section class="top3">${yearStrip(s, s.t)}<div class="dms">${s.demands.map(x => goalCard(s, x)).join('')}</div>
  <p class="state ${s.grade ? 'up' : 'mut'}">${s.grade ? `Self-sustaining, grade ${ROMAN[s.grade]}. Hold it until day 365.` : 'Not self-sustaining yet.'}</p></section>
  <div class="cmds">${cmds}</div>${tip ? `<div class="card tip" data-k="tip"><p>${tip}</p></div>` : ''}
  <div class="cols">${crew(s)}<section class="panel stores"><h2>Output</h2>${Object.keys(RES).filter(r => E.resOpen(s, r)).map(r => { const f = s.flow[r] || 0; return `<div class="res" data-k="${r}">${ico(r)}<span class="rn">${RES[r].name}</span><span class="rv">${num(s.res[r])}</span><span class="rf ${f < -0.005 ? 'dn' : 'up'}">${Math.abs(f) > 0.005 ? sign(+f.toFixed(2)) + '/s' : ''}</span></div>`; }).join('')}
  ${d.eOn ? `<div class="res" data-k="energy">${ico('energy')}<span class="rn">Energy</span><span class="rv">${num(+d.eSupply.toFixed(1))} / ${num(+d.eUse.toFixed(1))}</span><span class="rf ${d.eRatio < 1 ? 'dn' : 'up'}">${d.eRatio < 1 ? Math.round(d.eRatio * 100) + '% power' : ''}</span></div>` : ''}
  <div class="res" data-k="mor">${ico('comfort')}<span class="rn">Morale</span><span class="rv">${Math.round(s.morale)}</span><span class="rf mut">crew at ${Math.round(d.morMul * 100)}%</span></div></section>
  <div class="card log" data-k="log"><h3>Log</h3>${s.log.slice(0, 9).map(l => `<p class="${l.kind}"><time>Day ${dayOf(s, l.t)}</time> ${esc(l.text)}</p>`).join('')}</div></div>`;
}
