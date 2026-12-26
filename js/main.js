import { BIOMES, TECHS, CRAFTS, SYSTEMS } from './data.js';
import * as E from './engine.js';
import * as M from './meta.js';
import { patch, num, time } from './view.js';
import { landingHtml } from './landing.js';
import { homeHtml, summaryHtml, menuHtml } from './home.js';
import { drawScene } from './scene.js';

const KEY = 'against-the-stars-2', app = document.getElementById('app'), toastEl = document.getElementById('toast');
let m, run, ui, tips = null, lastSave = 0;
const freshUi = () => ({ tab: 'build', home: 'sector', node: null, depth: 0, species: 'terran', cargo: [], trial: null, charter: 'industry', menu: false, set: { pauseEvents: false } });

// ---------- saving
const pack = () => JSON.stringify({ m, run: run && { ...run, d: null }, ui: { ...ui, menu: false, jumpAsk: false, leaveAsk: false, wipeAsk: false }, at: Date.now() });
function unpack(str) {
  const o = JSON.parse(str); if (!o?.m || o.m.v !== 2 || !o.m.sector?.nodes) throw new Error('not a save');
  const base = M.newMeta(1); m = { ...base, ...o.m, stats: { ...base.stats, ...o.m.stats } }; ui = { ...freshUi(), ...o.ui, set: { ...freshUi().set, ...o.ui?.set } };
  run = o.run || null; if (run) { run.d = E.derive(run); run.d = E.derive(run); }
  const away = Math.min(M.awayCap(m), Math.max(0, (Date.now() - (o.at || Date.now())) / 60000));
  if (away > 2) { const g = M.earn(m, away); if (g.echo >= 1) toast(`While you were away your colonies sent ${num(g.echo)} echoes.`); if (run && !run.won && !run.lost) run.speed = 0; }
}
let mem = null;
function save() { lastSave = Date.now(); mem = pack(); try { localStorage.setItem(KEY, mem); } catch { /* private windows: play on without saving */ } }
function start() { let s = null; try { s = localStorage.getItem(KEY); } catch { /* none */ } if (s) try { unpack(s); return; } catch (e) { console.warn('Could not read the save', e); try { localStorage.setItem(KEY + '-broken', s); } catch { /* full */ } } m = M.newMeta(); run = null; ui = freshUi(); }

let toastT; function toast(t) { toastEl.textContent = t; toastEl.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => (toastEl.className = ''), 5000); }

// ---------- a short guide, shown until the first world is settled
function advice(s) {
  if (m.stats.wins > 0) { const lv = M.levelOf(m).lv; if (s.t < 50 && lv > (m.seenLv || 1)) { const k = Object.keys(SYSTEMS).filter(x => +x <= lv && +x > (m.seenLv || 1)); if (k.length) return k.map(x => `<b>${SYSTEMS[x][1]}.</b> ${SYSTEMS[x][2]}`).join('<br>'); } if (s.t >= 50) m.seenLv = lv; return null; }
  if (s.drafts.length && s.t < 60) return '<b>Welcome down.</b> Choose the blueprints below. They decide what kind of colony this will be. The clock can be paused at any time.';
  if (!s.b.rig) return '<b>Ore builds everything.</b> Put colonists on drilling, then raise a drill rig under Build.';
  if ((s.flow?.food || 0) < 0 && s.res.food < 60) return '<b>Food is running down.</b> Move a colonist to the growers, or build a hydro bay.';
  if (s.pop >= s.d.housing && !s.b.hab) return '<b>No free beds.</b> A habitat lets more colonists land.';
  if (!s.directives.length && s.offers.length) return '<b>Take on a directive.</b> Each one is worth a point of stability. You can hold two.';
  if (s.res.alloy < 5 && !s.b.smelter) return '<b>You will want alloy.</b> Craft a little by hand under Stores, or build a smelter.';
  if (s.storming) return '<b>Storms get worse every season.</b> Keep some food in store before each one.';
  if (s.epoch === 0) return `<b>Save up for Town.</b> It doubles everything the colony makes. You need storage for it, so build a depot.`;
  return '<b>Strain or stability, whichever fills first.</b> Keep morale above what people expect and it adds stability by itself.';
}

// ---------- drawing
function render() {
  let html;
  if (run && (run.won || run.lost)) html = summaryHtml(m, run, ui);
  else if (run) { run.maxSpeed = [1, 1.5, 2][m.ark.clock || 0]; html = landingHtml(run, ui, advice(run)); }
  else html = homeHtml(m, ui);
  const P = run && !run.d ? null : run ? BIOMES[run.biome].pal : null, st = document.documentElement.style;
  for (const [k, v] of [['--bg', P?.bg], ['--panel', P?.panel], ['--line', P?.line], ['--acc', P?.acc]]) P ? st.setProperty(k, v) : st.removeProperty(k);
  patch(app, `<div class="${run ? (run.won || run.lost ? 'over' : 'landing') : 'home'}" data-k="${run ? 'run' : 'home'}">${html}</div>${ui.menu ? `<div data-k="menu">${menuHtml(m, ui, run && !run.won && !run.lost)}</div>` : ''}`);
}

// ---------- input
const click = {
  speed: v => { run.speed = +v; }, menu: () => { ui.menu = !ui.menu; ui.leaveAsk = ui.wipeAsk = false; }, tab: t => { ui.tab = t; },
  home: t => { if (run && (run.won || run.lost)) { const out = M.finish(m, run, ui.charter); run = null; ui.home = 'sector'; ui.trial = null; ui.jumpAsk = false; ui.depth = M.depthLimit(m); toast(out.miles.length ? `Milestone reached. +${2 * out.miles.length}% production for good.` : `+${num(out.echo)} echoes.`); scrollTo(0, 0); } else if (t) { ui.home = t; ui.jumpAsk = false; } save(); },
  node: i => { ui.node = +i; ui.depth = Math.min(ui.depth, M.depthLimit(m)); if (innerWidth < 1000) requestAnimationFrame(() => app.querySelector('.plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); },
  depth: d => { ui.depth = Math.max(0, Math.min(M.depthLimit(m), Math.min(ui.depth, M.depthLimit(m)) + +d)); },
  species: k => { ui.species = k; }, trial: k => { ui.trial = ui.trial === k ? null : k; },
  cargo: k => { ui.cargo = ui.cargo.includes(k) ? ui.cargo.filter(x => x !== k) : [...ui.cargo, k].slice(-M.cargoSlots(m)); },
  land: () => { const n = m.sector.nodes[ui.node]; if (!n || !M.reachable(m, n)) return; run = M.launch(m, ui.node, { species: ui.species, cargo: ui.cargo, depth: Math.min(ui.depth, M.depthLimit(m)), trial: M.levelOf(m).lv >= 12 ? ui.trial : null }); run.speed = 1; ui.tab = 'build'; ui.charter = n.charter || 'industry'; scrollTo(0, 0); save(); },
  charter: k => { ui.charter = k; }, ark: id => M.buyArk(m, id), garden: id => M.buyGarden(m, id), mastery: b => M.buyMastery(m, b), shard: id => M.buyShard(m, id),
  jump: () => { if (!ui.jumpAsk) { ui.jumpAsk = true; return; } ui.jumpAsk = false; M.jump(m); ui.node = null; ui.depth = M.depthLimit(m); save(); },
  leave: () => { if (!ui.leaveAsk) { ui.leaveAsk = true; return; } ui.menu = ui.leaveAsk = false; E.ACT.leave(run); },
  set: k => { ui.set[k] = !ui.set[k]; },
  export: async () => { const t = document.getElementById('save'); t.value = btoa(unescape(encodeURIComponent(pack()))); t.select(); try { await navigator.clipboard.writeText(t.value); toast('Save copied.'); } catch { toast('Select the text and copy it.'); } },
  import: () => { const keep = pack(); try { unpack(decodeURIComponent(escape(atob(document.getElementById('save').value.trim())))); ui.menu = false; save(); toast('Save loaded.'); } catch { unpack(keep); toast('That text is not a save from this game.'); } },
  wipe: () => { if (!ui.wipeAsk) { ui.wipeAsk = true; return; } m = M.newMeta(); run = null; ui = freshUi(); save(); },
};
function act(str) {
  const [a, x, y] = str.split(':');
  if (click[a]) return click[a](x, y);
  if (!run || run.won || run.lost) return;
  if (a === 'craft') { const F = CRAFTS[x].from; let max = Infinity; for (const r in F) max = Math.min(max, run.res[r] / F[r]); return E.ACT.craft(run, x, (y === 'max' ? max : y === 'half' ? max / 2 : +y * run.scale) / run.scale); }
  if (a === 'move') { for (const j in run.jobs) if (j !== x && E.free(run) === 0) break; return E.ACT.job(run, x, E.free(run)); }
  const num2 = z => (z !== undefined && z !== '' && !isNaN(z) ? +z : z);
  if (E.ACT[a]) { const r = E.ACT[a](run, num2(x), num2(y)); if (!run.d) run.d = E.derive(run); return r; }
}
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; act(b.dataset.a); render(); });
app.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); act(e.target.dataset.a); render(); } });
addEventListener('keydown', e => { if (e.target.matches?.('textarea,input')) return; if (e.key === 'Escape' && ui.menu) { ui.menu = false; render(); } if (run && !run.won && !run.lost && e.key === 'p') { run.speed = run.speed ? 0 : 1; render(); } });

// ---------- time
let last = performance.now(), acc = 0, waiting = false;
const needs = s => !!s.event || s.drafts.length > 0 || s.sites.some(x => x.work >= x.need);
function step() {
  const now = performance.now(); let dt = Math.min(120, (now - last) / 1000); last = now;
  M.earn(m, dt / 60);
  if (run && !run.won && !run.lost && run.speed && !ui.menu) {
    const need = needs(run);
    if (need && !waiting && ui.set.pauseEvents) run.speed = 0;
    waiting = need;
    // nobody is looking and a decision is on a timer: hold the clock
    if (!(document.hidden && run.event)) { acc += dt * run.speed; let n = 0; while (acc >= 0.2 && !run.won && !run.lost && n++ < 1300) { E.tick(run, 0.2); acc -= 0.2; if (document.hidden && run.event) { acc = 0; break; } } if (run.won || run.lost) save(); }
  }
  if (!document.hidden) render();
  if (Date.now() - lastSave > 10000) save();
}
function frame(now) { const cv = document.getElementById('scene'); if (cv && run && !document.hidden) drawScene(cv, run, now); }
start(); render(); setInterval(step, 200); setInterval(() => requestAnimationFrame(frame), 50);
addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
// for the curious, and for tests
globalThis.game = { get m() { return m; }, get run() { return run; }, act, render, save };
