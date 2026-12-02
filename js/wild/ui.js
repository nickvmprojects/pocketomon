// Pocketomon · Wildlands UI (region 2). Same app conventions as the Rift: taps only select, moving/buying/selling
// is drag-only (plus the Buy/Sell buttons in the details sheet). Separate saves, rank and opponents.
import * as D from './data.js?v=0.8.5';
import * as R from './run.js?v=0.8.5';
import { simulate, previewTeam } from './battle.js?v=0.8.5';
import { monImg } from './art.js?v=0.8.5';
import { isEvo, evoProgress, typesOf } from './abil.js?v=0.8.5';
import { LIBRARY } from './snapdata.js?v=0.8.5';
import { IC } from '../icons.js?v=0.7.7';
import { sfx, unlock as unlockAudio, setMuted } from '../sfx.js?v=0.7.7';
import { FxLayer } from '../fx.js?v=0.8.5';
import { renderLab } from './lab.js?v=0.8.5';

const { MON, TYPES, RULES, TRINKET } = D;
const $app = document.getElementById('app'), $modal = document.getElementById('modal'), $toast = document.getElementById('toast');
const KEY_RUN = 'pocketomon.wild.run.v1', KEY_PROF = 'pocketomon.wild.profile.v1';
const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
try { localStorage.setItem('pocketomon.region', 'wild'); } catch { /* */ }

let run = load(KEY_RUN);
if (run && run.v !== 1) run = null;
let prof = Object.assign({ rank: 0, peakRank: 0, runs: 0, champs: 0, bestWins: 0, speed: 2, seen: '', mute: !!(load('pocketomon.profile.v1') || {}).mute, caught: [], spotted: [], bestKO: null }, load(KEY_PROF) || {});
setMuted(prof.mute);
document.body.classList.toggle('lowfx', !!prof.lowfx);
let ui = { screen: run && run.phase !== 'over' ? 'run' : 'title', sel: null, pending: null, battle: null, dexTier: 1, lowfx: !!prof.lowfx };
const saveRun = () => store(KEY_RUN, run), saveProf = () => store(KEY_PROF, prof);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => (Math.abs(n) >= 100 ? Math.round(n) : Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
const SPLASHES = ['No dimensions. Just animals.', 'Gotta pet \'em all!', 'Ties go to you. Always.', 'Free-range, grass-fed brawls', 'The duckling never stops growing', 'Please do not lick the frog', 'Right column faces the enemy!', 'Shiny ones are 1 in 33'];
let toastT = 0;
function toast(msg) { if (!msg) return; $toast.textContent = msg; $toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('show'), 1900); }

// ---------------------------------------------------------------- discovery (Wilddex)
const caught = new Set(prof.caught), spotted = new Set(prof.spotted);
function spot(ids) { let n = 0; for (const id of ids) if (id && MON[id] && id !== 'legegg' && !spotted.has(id)) { spotted.add(id); n++; } if (n) { prof.spotted = [...spotted]; saveProf(); } }
function discover() {
  if (!run || !run.team) return;
  const ids = [...run.team, ...run.bench].filter(Boolean).map(m => m.id).filter(id => id !== 'legegg');
  spot(ids); if (run.shop) spot(run.shop.filter(o => o && o.mon).map(o => o.mon.id));
  let n = 0; for (const id of ids) if (!caught.has(id)) { caught.add(id); n++; }
  if (n) { prof.caught = [...caught]; saveProf(); }
}

// ---------------------------------------------------------------- shared bits
const nameOf = (m) => (isEvo(m) ? MON[m.id].evo.name : MON[m.id].name);
const typeStyle = (m) => { const t = typesOf(m); const a = TYPES[t[0]], b = TYPES[t[1] || t[0]]; return `--tc:${a.color};--td:${a.dark};--tc2:${b.color}`; };
const typeChips = (m) => typesOf(m).map(k => `<span class="tchip" style="--tc:${TYPES[k].color}" title="${TYPES[k].name}">${TYPES[k].icon}</span>`).join('');
const stars = (l) => (l <= 3 ? '★'.repeat(l) : `★${l}`);
// ability text: {n} = n × level, {=n} fixed, {%n} n × level %, {xN} N × level times, {lv} battle level-ups granted
function tpl(text, lvl) {
  return esc(text).replace(/\{(=|%|x)?([\d.]+|lv)\}/g, (_, k, n) => {
    if (n === 'lv') return `<b class="num">${D.lvGrant(lvl)}</b>`;
    const v = Number(n);
    if (k === '=') return `<b class="num">${v}</b>`;
    if (k === '%') return `<b class="num">${fmt(v * lvl)}%</b>`;
    if (k === 'x') return `<b class="num">${fmt(v * lvl)}×</b>`;
    return `<b class="num">${fmt(v * lvl)}</b>`;
  });
}
export const kwHtml = (t) => t.replace(/\*\*(.+?)\*\*/g, (_, w) => D.KEYWORDS[w] ? `<b class="kw" data-act="kw" data-k="${w}">${w}</b>` : `<b>${w}</b>`);
// battle-start numbers of an animal where it stands (team slots include positions, trinkets and Ongoing abilities)
function effOf(m, zone, i) {
  if (zone === 'team' && ui.prev && ui.prev.units[i]) return ui.prev.units[i];
  const key = JSON.stringify([m.uid, m.lvl, m.perm, m.shiny, m.evo, run ? run.trinkets.length : 0]);
  effOf.c = effOf.c || new Map();
  if (!effOf.c.has(key)) {
    const team = { mons: [m, null, null, null, null, null], maxHp: 1e6, trinkets: run ? run.trinkets : [], wins: run ? run.wins : 0 };
    effOf.c.set(key, previewTeam(team).units[0]);
    if (effOf.c.size > 300) effOf.c.clear();
  }
  return effOf.c.get(key);
}
function baseOf(m) { // level numbers with no buffs, for the glow
  const def = MON[m.id], L = m.lvl || 1, sh = m.shiny && def.shiny.k === 'stats' ? 1.25 : 1;
  const v = (k) => (def.cast[k] || 0) * D.castMult(def, k, L) * sh;
  return { dmg: v('dmg'), heal: v('heal'), shield: v('shield'), burn: v('burn'), poison: v('poison') };
}
const buffCls = (r) => (r < 1.04 ? (r < 0.96 ? 'nerf' : '') : r < 1.25 ? 'b1' : r < 1.75 ? 'b2' : r < 2.5 ? 'b3' : 'b4');
const FXI = { burn: '🔥', poison: '☠️', heal: '💚', shield: '🛡️' };
function statBadges(m, e) {
  const b = baseOf(m); let out = '';
  if (e.dmg > 0.5) out += `<span class="sb hit ${buffCls(b.dmg ? e.dmg / b.dmg : 2)}">${fmt(e.dmg)}</span>`;
  for (const k of ['burn', 'poison', 'heal', 'shield']) if (e[k] > 0.5) { out += `<span class="sb fxb ${buffCls(b[k] ? e[k] / b[k] : 2)}">${FXI[k]}${fmt(e[k])}</span>`; break; }
  if (e.multi > 1) out += `<span class="sb mc">×${e.multi}</span>`;
  return `<div class="sbadges">${out}</div>`;
}
function card(m, o = {}) {
  if (!m) return `<div class="card empty wcard ${o.sel ? 'sel' : ''} ${o.target ? 'target' : ''}" data-z="${o.zone}" data-i="${o.i}">${o.label ? `<span class="slotno">${o.label}</span>` : ''}</div>`;
  const def = MON[m.id], shop = o.price !== undefined, dex = o.zone === 'dex';
  const unknown = dex && !caught.has(m.id);
  const e = dex ? baseOf({ ...m, lvl: 1 }) : effOf(m, o.zone, o.i);
  const lv = m.lvl && !dex && !shop ? `<span class="lvtag l${Math.min(3, m.lvl)}">${stars(m.lvl)}</span>` : '';
  return `<div class="card wcard t${def.tier} ${o.sel ? 'sel' : ''} ${o.target ? 'target' : ''} ${o.small ? 'small' : ''} ${unknown ? 'unknown' : ''} ${m.lvl >= 2 && !shop ? 'lv' + Math.min(3, m.lvl) : ''} ${m.shiny ? 'shiny' : ''}" data-z="${o.zone}" data-i="${o.i}" style="${typeStyle(m)}">
    <div class="art">${monImg(m)}</div>
    <div class="c-top"><span class="tierpill t${def.tier}">T${def.tier}</span>${lv}<span class="tchips">${typeChips(m)}</span></div>
    ${m.shiny && !dex ? '<i class="shinymark">✦</i>' : ''}${isEvo(m) ? '<i class="evomark">EVO</i>' : ''}${m.id === 'legegg' && m.hatch ? `<i class="hatchpeek" title="Hatches into ${esc(MON[m.hatch].name)}">${monImg(m.hatch)}</i>` : ''}${o.locked ? `<div class="lock">${IC.lock}</div>` : ''}
    ${o.own ? `<div class="own ${o.own.startsWith('MERGE') ? 'merge' : ''}">${o.own}</div>` : ''}
    ${o.small || dex ? '' : statBadges(m, e)}
    <div class="nm"><span class="nmt">${unknown && !spotted.has(m.id) ? '???' : esc(nameOf(m))}</span>${shop ? `<span class="price ${run && run.gold < o.price ? 'no' : ''}">${o.price}</span>` : ''}</div></div>`;
}
function castLine(m, e) {
  const b = baseOf(m), bits = [];
  const n = (k, label) => { if (e[k] > 0.5) { const r = b[k] ? e[k] / b[k] : 2, c = buffCls(r); bits.push(`${label} ${c && c !== 'nerf' && b[k] ? `<span class="was">${fmt(b[k])}</span>→` : ''}<b class="${c}">${fmt(e[k])}</b>`); } };
  n('dmg', 'Deal'); n('heal', 'Heal'); n('shield', 'Shield'); n('burn', '<b class="kw" data-act="kw" data-k="Burn">Burn</b>'); n('poison', '<b class="kw" data-act="kw" data-k="Poison">Poison</b>');
  if (e.multi > 1) bits.push(`<b class="kw" data-act="kw" data-k="Multicast">Multicast</b> <b>${e.multi}</b>`);
  return bits.length ? bits.join(' · ') : '<span class="dim">No direct effect (yet)</span>';
}
function permLines(m) {
  const p = m.perm || {}, out = [];
  const L = { dmg: 'Damage', heal: 'Heal', shield: 'Shield', burn: 'Burn', poison: 'Poison', multi: 'Multicast', spd: '% Cooldown Speed', pdmg: '% Damage', pheal: '% Heal', pshield: '% Shield', hpb: 'team HP bonus', sell: 'Sell Value' };
  for (const [k, v] of Object.entries(p)) if (v && L[k]) out.push(`${v > 0 ? '+' : ''}${fmt(v)}${k.startsWith('p') || k === 'spd' ? '' : ' '}${L[k]}`);
  if ((m.xtypes || []).length) out.push(`gained type: ${m.xtypes.map(k => TYPES[k].name).join(', ')}`);
  return out.length ? `<div class="srcs"><span class="b1">💪 Earned: ${out.join(' · ')}</span></div>` : '';
}
function mergeNote(m) {
  if (m.id === 'legegg') return 'Eggs don\'t merge. Keep it on your team or bench until it hatches.';
  if (m.id === 'duckling') return `Merge with another level ${m.lvl} Duckling → level ${m.lvl + 1} (+1 Multicast). No cap.`;
  const need = R.copiesNeeded(run, m);
  if (m.lvl === 1) return `Merge ${need} copies → level 2 (numbers ×2).`;
  if (m.lvl === 2) return 'Merge with another level 2 → level 3 (numbers ×3).';
  return m.id === 'mantis' ? 'Max merge level. Wins keep levelling it up.' : 'Max level from merging.';
}
function detail(m, ctx) {
  const def = MON[m.id], lvl = m.lvl || 1;
  const e = ctx.eff || (ctx.zone === 'dex' ? baseOf({ ...m, lvl: 1 }) : effOf(m, ctx.zone, ctx.i));
  if (ctx.zone === 'dex') { e.multi = def.cast.multi || 1; }
  let btns = '', note = '';
  if (ctx.zone === 'shop') {
    const price = R.offerPrice(run, ctx.i);
    const copies = R.owned(run).filter(o => o.m.id === m.id && o.m.lvl === 1).length, need = R.copiesNeeded(run, m);
    if (m.id === 'duckling' && R.owned(run).some(o => o.m.id === 'duckling' && o.m.lvl === m.lvl)) note = `<div class="note good">You own a level ${m.lvl} Duckling: buying this merges them!</div>`;
    else if (m.id === 'duckling' && R.owned(run).some(o => o.m.id === 'duckling')) note = `<div class="note">Ducklings only merge with the same level. You'll need another level ${m.lvl}.</div>`;
    else if (copies >= need - 1) note = `<div class="note good">You own ${copies}: buying this merges them into level 2!</div>`;
    else if (copies) note = `<div class="note">You own ${copies}. Get ${need} to merge into level 2.</div>`;
    btns = `<button class="primary" data-act="buy" ${run.gold < price ? 'disabled' : ''}>Buy · <span class="g">${IC.coin}${price}</span></button>
      <button data-act="lock">${run.shopLocked ? IC.unlock + ' Unlock shop' : IC.lock + ' Lock shop'}</button>`;
  } else if ((ctx.zone === 'team' || ctx.zone === 'bench') && !ctx.info) {
    btns = `<button data-act="sell">${IC.trash} Sell · <span class="g">+${R.sellValue(run, m)}</span></button>`;
    note = `<div class="note dim">${mergeNote(m)}</div>`;
  }
  const unknown = ctx.zone === 'dex' && !caught.has(m.id);
  const ep = evoProgress(m);
  const eggBlock = m.id === 'legegg' && m.hatch ? `<div class="note good eggnote"><span class="lab-mon">${monImg(m.hatch)}</span> Hatches into <b>${esc(MON[m.hatch].name)}</b> (tier 5)${m.hatchDay && run ? (m.hatchDay - run.day > 0 ? ` at the start of day ${m.hatchDay}, in ${m.hatchDay - run.day} day${m.hatchDay - run.day > 1 ? 's' : ''}` : ' tomorrow') : ''}.</div>` : '';
  const shinyBlock = `<div class="trigline shinyl ${m.shiny ? '' : 'dimmed'}"><i>✦</i><span>${m.shiny ? '<b>Shiny</b>' : 'If shiny'}: ${esc(D.shinyText(def))}</span></div>`;
  // one pane per preview: now, the next levels, and the evolved form; tabs switch panes (action "pv")
  const pane = (pm, pe, pv) => {
    const L = pm.lvl || 1;
    const evoBlock = def.evo ? (isEvo(pm)
      ? `<div class="trigline evo"><i>🧬</i><span><b>Evolved into ${esc(def.evo.name)}</b>: ${kwHtml(tpl(def.evo.text, L))}</span></div>`
      : `<div class="trigline evo dimmed"><i>🧬</i><span>Evolves into <b>${esc(def.evo.name)}</b>${ep && ctx.zone !== 'dex' ? ` (${ep.have}/${ep.need} ${ep.unit})` : ''}: ${kwHtml(tpl(def.evo.text, L))}</span></div>`) : '';
    return `<div class="pvpane" data-pv="${pv}" ${pv ? 'hidden' : ''}>
    <div class="d-head"><div class="d-art">${monImg(pm)}</div>
      <div class="d-id"><div class="d-coord">${typesOf(pm).map(k => `${TYPES[k].icon} ${TYPES[k].name}`).join(' · ')}</div>
      <div class="d-name">${esc(nameOf(pm))} ${ctx.zone === 'dex' && !pv ? '' : `<span class="lvtxt">${stars(L)}</span>`}${pm.shiny ? ' <span class="shinytxt">✦ SHINY</span>' : ''}</div>
      <div class="d-meta"><span class="tierpill t${def.tier}">Tier ${def.tier}</span> <span class="num">⏱ ${fmt(pe.cd || def.cd)}s</span>${pe.spd ? ` <span class="b1">+${fmt(pe.spd)}% speed</span>` : ''} <span class="num">${IC.coin}${def.cost}</span></div></div></div>
    ${unknown ? '<div class="note">Not caught yet: own one in a run to add it to your Wilddex.</div>' : ''}
    <div class="castl">${castLine(pm, pe)}</div>
    ${def.text ? `<div class="desc">${kwHtml(tpl(def.text, L))}</div>` : ''}
    ${evoBlock}</div>`;
  };
  const prevE = (pm) => ({ ...baseOf(pm), multi: (def.cast.multi || 1) + (def.lvlMulti ? (pm.lvl || 1) - 1 : 0) });
  const tabs = [[ctx.zone === 'dex' ? 'Lv 1' : 'Now', m, e]];
  const top = m.id === 'duckling' ? lvl + 2 : m.id === 'legegg' ? 0 : 3;
  for (let L = lvl + 1; L <= top; L++) { const pm = { ...m, lvl: L, perm: {} }; tabs.push([`Lv ${L}`, pm, prevE(pm)]); }
  if (def.evo && !isEvo(m)) { const pm = { ...m, evo: true, perm: {}, lvl: def.evo.when === 'lvl3' ? Math.max(lvl, 3) : lvl }; tabs.push(['Evo 🧬', pm, prevE(pm)]); }
  const tabRow = tabs.length > 1 && !unknown && ctx.zone !== 'battle' ? `<div class="pvtabs">${tabs.map(([t], k) => `<button class="${k ? '' : 'sel'}" data-act="pv" data-pv="${k}">${t}</button>`).join('')}</div>` : '';
  const panes = (unknown ? tabs.slice(0, 1) : tabs).map(([, pm, pe], k) => pane(pm, pe, k)).join('');
  return `<div class="detail wdetail ${m.shiny ? 'isshiny' : ''} ${ctx.sheet ? 'sheet' : ''} ${ctx.zone === 'shop' ? 'top' : ''} ${unknown ? 'unknown' : ''}" style="${typeStyle(m)}">
    ${ctx.sheet ? `<button class="sheetx icon" data-act="${ctx.zone === 'battle' ? 'bclose' : 'deselect'}">${IC.close}</button>` : ''}
    ${tabRow}${panes}
    ${eggBlock}${m.id === 'legegg' ? '' : shinyBlock}
    ${ctx.zone !== 'dex' ? permLines(m) : ''}
    <div class="flavor">${esc(def.flavor || '')}</div>${note}
    ${btns ? `<div class="btns">${btns}</div>` : ''}</div>`;
}
function trinketIcons(list) {
  const counts = {}; for (const t of list) counts[t] = (counts[t] || 0) + 1;
  return Object.entries(counts).map(([t, n]) => `<span class="trk ${TRINKET[t].tier === 0 ? 'junk' : ''}" data-act="trinket" data-id="${t}">${TRINKET[t].icon}${n > 1 ? `<sub>×${n}</sub>` : ''}</span>`).join('');
}
const maxL = () => (run ? R.maxLives(run) : RULES.startLives);
function winPips(w) { let h = ''; for (let i = 0; i < RULES.winsToChampion; i++) h += `<i class="${i < w ? 'on' : ''}"></i>`; return `<span class="pips">${h}</span>`; }
function lifeHearts(l) { let h = ''; for (let i = 0; i < maxL(); i++) h += i < l ? `<i class="on">${IC.heart}</i>` : `<i>${IC.heartO}</i>`; return `<span class="hearts">${h}</span>`; }
function topbar() {
  const rk = D.RANKS[prof.rank], ids = [...new Set(run.trinkets)], MAXT = 6;
  return `<header class="topbar wild">
    <div class="tb-day"><small>DAY</small><b>${run.day}</b>${run.mode === 'ranked' ? `<span class="mode" style="color:${rk.color}">${rk.icon}</span>` : ''}</div>
    <div class="tb-track"><div class="tb-w">${winPips(run.wins)}<span class="num">${run.wins}/${RULES.winsToChampion}</span></div>${lifeHearts(run.lives)}</div>
    <div class="tb-gold">${IC.coin}<b>${run.gold}</b></div>
    <button class="icon" data-act="menu" aria-label="Menu">${IC.menu}</button></header>
    <div class="infobar"><span class="ib-pw" title="Power (for fun)">${IC.bolt}${R.runPower(run)}</span><span class="ib-hp" title="Team HP">${IC.hp}${ui.prev ? ui.prev.maxHp : D.teamHp(run.day)}</span><span class="ib-rk" title="Shop rank">🏪T${R.shopRank(run)}</span>
      <span class="trks">${trinketIcons(run.trinkets.filter(t => ids.indexOf(t) < MAXT))}${ids.length > MAXT ? `<span class="trk more" data-act="menu">+${ids.length - MAXT}</span>` : ''}</span></div>`;
}
const COLN = ['Back', 'Mid', 'Front'];
function teamRows(opts = {}) {
  const tgt = opts.target, isSel = (z, i) => ui.sel && ui.sel.zone === z && ui.sel.i === i;
  const tOk = (m) => tgt && R.validTarget(run, tgt, m);
  return `<div class="zlabel zteam"><b>Team</b><span>right column faces the enemy →</span></div>
    <div class="zone team wteam">${run.team.map((m, i) => card(m, { zone: 'team', i, sel: isSel('team', i), label: COLN[i % 3], target: tOk(m) })).join('')}</div>
    <div class="zlabel zbench"><b>Bench</b><span>doesn't fight</span></div>
    <div class="zone bench" style="--n:${run.bench.length}">${run.bench.map((m, i) => card(m, { zone: 'bench', i, sel: isSel('bench', i), target: tOk(m), small: true })).join('')}</div>`;
}

// ---------------------------------------------------------------- screens
function computePreview() { ui.prev = run && run.team && run.phase !== 'over' ? R.teamPreview(run) : null; }
function render() {
  computePreview();
  if (ui.battle) return;
  if (ui.screen === 'dex') return renderDex();
  if (ui.screen === 'lab') return renderLab($app, () => { ui.screen = 'title'; render(); });
  if (ui.screen === 'title' || !run) return renderTitle();
  if (run.phase === 'over') return renderOver();
  discover();
  if (run.phase === 'event') { if (R.ensurePassable(run)) saveRun(); renderEvent(); return playCelebrations(); }
  renderShop(); playCelebrations();
}

// ---------------------------------------------------------------- celebrations: merges, gifts, evolutions, shiny
let celebrating = false;
function playCelebrations() {
  if (celebrating || !run || !run.celebrate || !run.celebrate.length) return;
  celebrating = true;
  const next = () => {
    const q = run.celebrate;
    if (!q.length) { celebrating = false; saveRun(); return; }
    let item = q.shift();
    if (item.k === 'gift' && TRINKET[item.id].tier === 0) {
      const ids = [item.id];
      while (q.length && q[0].k === 'gift' && TRINKET[q[0].id].tier === 0) ids.push(q.shift().id);
      item = { k: 'junk', ids };
    }
    showCelebration(item, next);
  };
  next();
}
function confetti(n) {
  const cols = ['#ffcc3d', '#ff8f6b', '#7bd389', '#4cc9f0', '#c77dff', '#efe9dc']; let h = '';
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 160; h += `<i class="conf" style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d - 40)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;background:${cols[i % cols.length]};animation-delay:${Math.round(Math.random() * 120)}ms"></i>`; }
  return h;
}
function showCelebration(item, done) {
  const el = document.createElement('div'); el.className = 'celebrate'; let dur = 1500;
  const owned = (id) => (R.owned(run).find(o => o.m.id === id) || {}).m || { id, lvl: 1 };
  if (item.k === 'merge' || item.k === 'evo' || item.k === 'shiny' || item.k === 'hatch') {
    const m = owned(item.id), def = MON[item.id];
    const title = item.k === 'evo' ? 'EVOLVED!' : item.k === 'shiny' ? 'SHINY!' : item.k === 'hatch' ? 'HATCHED!' : `LEVEL ${item.lvl}${item.lvl >= 3 ? '!!' : '!'}`;
    const sub = item.k === 'evo' ? `${esc(def.name)} → ${esc(def.evo.name)}` : `${esc(nameOf(m))}${item.k === 'merge' ? ` <span class="stars">${stars(item.lvl)}</span>` : ''}`;
    el.innerHTML = `<div class="cel-box merge l${Math.min(3, item.lvl || 3)}" style="${typeStyle(m)}"><div class="burst"></div>${confetti(item.k === 'merge' && item.lvl < 3 ? 28 : 44)}
      <div class="cel-art wart">${monImg(m)}</div><div class="cel-title">${title}</div><div class="cel-sub">${sub}</div>
      ${item.k === 'evo' ? `<div class="cel-desc">${kwHtml(tpl(def.evo.text, m.lvl || 1)).replace(/<[^>]+>/g, '')}</div>` : ''}</div>`;
    dur = item.k === 'merge' && item.lvl < 3 ? 1500 : 2200; sfx.merge(item.k === 'merge' ? Math.min(3, item.lvl) : 3);
    if (navigator.vibrate) navigator.vibrate(item.k === 'merge' && item.lvl < 3 ? 30 : [30, 40, 60]);
  } else if (item.k === 'gift') {
    const t = TRINKET[item.id];
    el.innerHTML = `<div class="cel-box gift"><div class="giftbox">${IC.gift}</div><div class="gift-open">${confetti(20)}<div class="cel-ticon">${t.icon}</div><div class="cel-title sm">${esc(t.name)}</div>
      <div class="cel-sub"><span class="tierpill t${t.tier}">${D.TIER_NAMES[t.tier]}</span></div><div class="cel-desc">${esc(t.desc)}</div></div></div>`;
    dur = 2000; sfx.gift();
  } else {
    const counts = {}; for (const id of item.ids) counts[id] = (counts[id] || 0) + 1;
    el.innerHTML = `<div class="cel-box gift junkgift"><div class="giftbox small">${IC.gift}</div><div class="gift-open"><div class="cel-ticon">${Object.keys(counts).map(id => TRINKET[id].icon + (counts[id] > 1 ? `<sub>×${counts[id]}</sub>` : '')).join(' ')}</div>
      <div class="cel-title sm">Junk ×${item.ids.length}</div><div class="cel-desc">No effect, but every one counts as a trinket!</div></div></div>`;
    dur = 1300; sfx.coin();
  }
  document.body.appendChild(el);
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.classList.add('out'); setTimeout(() => { el.remove(); done(); }, 180); };
  el.addEventListener('click', close); setTimeout(close, dur);
}
function dayIntro() {
  if (!run || run.phase === 'over' || REDUCED) return;
  const old = document.querySelector('.dayintro'); if (old) old.remove();
  const el = document.createElement('div'); el.className = 'dayintro';
  const left = RULES.winsToChampion - run.wins;
  el.innerHTML = `<div class="di-box"><div class="di-k">${run.mode === 'ranked' ? 'RANKED RUN' : 'WILDLANDS RUN'} · ${left} WIN${left === 1 ? '' : 'S'} TO CHAMPION</div>
    <div class="di-day"><small>DAY</small>${run.day}</div><div class="di-track">${winPips(run.wins)}</div><div class="di-lives">${lifeHearts(run.lives)}</div>
    <div class="di-s">Team HP ${D.teamHp(run.day)} · shop up to tier ${R.shopRank(run)}${R.isEventDay(run.day) ? ' · event today' : ` · next event day ${run.day + (4 - ((run.day - 1) % 4))}`}</div></div>`;
  document.body.appendChild(el); sfx.day();
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.addEventListener('click', close); setTimeout(close, 1500);
}

// ---------------------------------------------------------------- title: a parade of animals
let splashI = Math.floor(Math.random() * SPLASHES.length);
const PARADE = D.MONS.map(m => m.id).sort(() => Math.random() - 0.5);
function regionSwitch() {
  return `<div class="regions"><a class="reg" href="./?rift=1" data-act="toRift"><span>🌀</span><b>Rift</b><small>multiverse</small></a><span class="reg sel"><span>🌿</span><b>Wildlands</b><small>plain animals</small></span></div>`;
}
function renderTitle() {
  const rk = D.RANKS[prof.rank], canContinue = run && run.phase !== 'over', seenNew = prof.seen === D.VERSION;
  const row = (ids, cls) => `<div class="parade ${cls}"><div class="ptrack">${[...ids, ...ids].map(id => `<span class="pm" style="--tc:${TYPES[MON[id].types[0]].color}">${monImg(id)}</span>`).join('')}</div></div>`;
  $app.innerHTML = `<div class="title wildtitle">
    ${regionSwitch()}
    <div class="t-kick">${D.REGION.tag}</div>
    <h1 class="logo wlogo">POCKET<span class="o"></span>MON</h1>
    <div class="wsub">WILDLANDS</div>
    <div class="splash" data-act="splash">${esc(SPLASHES[splashI % SPLASHES.length])}</div>
    <div class="wild-hero">${row(PARADE.slice(0, 22), 'p1')}${row(PARADE.slice(22, 44), 'p2')}${row(PARADE.slice(44), 'p3')}</div>
    <div class="t-stats">
      <div class="ts" style="--rc:${rk.color}"><b>${rk.icon} ${rk.name}</b><small>rank</small></div>
      <div class="ts"><b>${caught.size}<i>/${D.MONS.length}</i></b><small>caught</small></div>
      <div class="ts"><b>${prof.bestKO ? prof.bestKO.toFixed(1) + 's' : '—'}</b><small>best KO</small></div>
      <div class="ts"><b>${prof.champs}</b><small>titles</small></div>
    </div>
    <div class="menu">
      ${canContinue ? `<button class="primary big" data-act="continue">${IC.play} Continue <small>day ${run.day} · ${run.mode}</small></button>` : ''}
      <div class="btnrow2"><button class="${canContinue ? '' : 'primary'} big" data-act="new" data-mode="normal">New run</button>
        <button class="big ranked" data-act="new" data-mode="ranked" style="--rc:${rk.color}">Ranked ${rk.icon}</button></div>
      <div class="btnrow"><button data-act="help">${IC.book}<span>How to play</span></button><button data-act="dex">${IC.grid}<span>Wilddex</span></button><button data-act="news">${IC.spark}<span>What's new</span>${seenNew ? '' : '<span class="dot"></span>'}</button></div>
    </div>
    <div class="t-foot"><button class="icon snd" data-act="mute" aria-label="Sound">${prof.mute ? IC.soundOff : IC.soundOn}</button><span class="ver">Wildlands · v${D.VERSION} · <button class="lablink" data-act="lab">lab</button></span></div></div>`;
}
function renderEvent() {
  const ev = run.event, pend = ui.pending !== null ? ev.choices[ui.pending] : null;
  const isSel = ui.sel, selM = isSel && (isSel.zone === 'team' ? run.team : run.bench)[isSel.i];
  $app.innerHTML = `${topbar()}<main class="fit eventfit">
    <div class="evhead"><div class="kick">${ev.trainer ? 'BEFORE YOU SET OUT' : ev.comeback ? 'LAST LIFE · PICK ONE' : `DAY ${run.day} EVENT · PICK ONE`}</div><h2>${esc(ev.title)}</h2>
    ${pend ? `<div class="note pick">Tap a glowing animal for <b>${esc(pend.title)}</b> <button class="small" data-act="cancelpick">Cancel</button></div>` : ''}</div>
    <div class="choices tarot ${ev.trainer ? 'big' : ''}">${ev.choices.map((c, i) => {
      const blocked = R.choiceBlocked(run, c), mon = c.id && MON[c.id] && (c.kind === 'wild' || c.kind === 'egg');
      return `<button class="choice ${ui.pending === i ? 'sel' : ''} ${mon && c.kind === 'wild' ? 'hasmon' : ''}" data-act="choose" data-i="${i}" ${blocked ? 'disabled' : ''} ${mon ? `style="${typeStyle({ id: c.id })}"` : ''}>
        <div class="c-num">${ROMAN[i + 1]}</div>
        ${mon && c.kind === 'wild' ? `<div class="c-mon wart">${monImg(c.id)}</div>` : `<div class="c-ic">${c.icon}</div>`}
        <div class="c-t">${esc(c.title)}</div><div class="c-d">${esc(c.desc)}</div>${blocked ? `<div class="c-x">${blocked}</div>` : ''}</button>`;
    }).join('')}</div>
    ${run.trainers.length ? `<div class="evteam">${teamRows({ target: pend && pend.needsTarget ? pend : null })}</div>`
      : `<div class="evintro"><div class="dims">${D.TYPE_KEYS.map(k => `<i>${TYPES[k].icon}</i>`).join('')}</div>
         <p>64 animals, 11 types, one 3×2 grid. The right column faces the enemy. Buy animals, merge copies, and fight one 30 second battle a day.</p>
         <p class="dim">Your trainer's perk lasts the whole run. Merges give trinkets; events come every 4 days. Win ${RULES.winsToChampion} before you lose your lives.</p></div>`}
  </main>${selM && !pend ? detail(selM, { zone: isSel.zone, i: isSel.i, sheet: true, info: true }) : ''}${giftPanel()}`;
}
function giftPanel() {
  const q = R.currentGift(run); if (!q) return '';
  saveRun();
  if (q.kind === 'trainer') return `<div class="popup"><div class="tpick"><div class="kick">TRAINER'S WHISTLE</div><h2>Pick another trainer</h2><div class="sub">You keep their perk too.</div>
    <div class="choices">${q.options.map(id => { const t = D.TRAINER[id]; return `<button class="choice row" data-act="pickgift" data-id="${id}"><div class="c-ic">${t.face}</div><div class="c-t">${esc(t.name)}</div><div class="c-d">${esc(t.perk)}</div></button>`; }).join('')}</div></div></div>`;
  return `<div class="popup"><div class="tpick"><div class="kick">${q.why === 'merge' ? `MERGE BONUS · TIER ${q.tier} TRINKET` : q.why === 'comeback' ? 'SECOND WIND · TIER 4 TRINKET' : 'GIFT'}</div><h2>${q.greedy ? 'Take them all!' : 'Pick a trinket'}</h2>
    <div class="sub">Trinkets last the whole run.${run.giftQueue.length > 1 ? ` (${run.giftQueue.length - 1} more after this)` : ''}</div>
    <div class="choices">${q.options.map(id => { const t = TRINKET[id]; return `<button class="choice row" data-act="pickgift" data-id="${id}">
      <div class="c-ic">${t.icon}</div><div class="c-t">${esc(t.name)} <span class="ttier t${t.tier}">${D.TIER_NAMES[t.tier]}</span>${t.unique ? ' <span class="uniq">UNIQUE</span>' : ''}</div><div class="c-d">${esc(t.desc)}</div></button>`; }).join('')}</div></div></div>`;
}
function renderShop() {
  const sel = ui.sel; let selM = null, ctx = null;
  if (sel) {
    if (sel.zone === 'shop') { const o = run.shop[sel.i]; if (o && o.mon) { selM = R.offerInst(run, sel.i); ctx = { zone: 'shop', i: sel.i, locked: o.locked, sheet: true }; } }
    else { selM = (sel.zone === 'team' ? run.team : run.bench)[sel.i]; if (selM) ctx = { zone: sel.zone, i: sel.i, sheet: true }; }
    if (!selM) ui.sel = null;
  }
  const rc = R.rerollCostNow(run), freeR = run.freeRerolls + run.rerollBank;
  const gp = giftPanel();
  const ownTag = (m) => {
    if (m.id === 'duckling') return R.owned(run).some(o => o.m.id === 'duckling' && o.m.lvl === m.lvl) ? 'MERGE ▲' : '';
    const n = R.owned(run).filter(x => x.m.id === m.id && x.m.lvl === 1).length;
    return n ? (n >= R.copiesNeeded(run, m) - 1 ? 'MERGE ▲' : `own ${n}`) : '';
  };
  const n = run.shop.length, cols = n > 5 ? 3 : 3;
  const pend = [];
  if (run.pend.fly.length) pend.push(`🪶 next Flying +${run.pend.fly.reduce((a, f) => a + f.v, 0)} Multicast`);
  if (run.pend.toxic.length) pend.push(`☠️ next animal becomes Toxic`);
  if (run.onlyTier) pend.push(`🧪 tier ${run.onlyTier.tier} only (${run.onlyTier.left} more)`);
  $app.innerHTML = `${topbar()}<main class="fit shopfit" data-act-bg="1">
    ${teamRows()}
    <div class="zlabel zshop"><b>Shop</b><span>${R.shopOdds(run).map((v, i) => v ? `T${i + 1} ${v}%` : '').filter(Boolean).join(' · ')}${run.sale ? ' · <b class="good">SALE −5</b>' : ''}${pend.length ? ' · ' + pend.join(' · ') : ''}</span></div>
    <div class="zone shop" style="--c:${cols};--r:${Math.ceil(n / cols)}">${run.shop.map((o, i) => o.mon ? card(R.offerInst(run, i), {
      zone: 'shop', i, price: R.offerPrice(run, i), locked: o.locked, sel: sel && sel.zone === 'shop' && sel.i === i, own: ownTag(o.mon),
    }) : '<div class="card sold">SOLD</div>').join('')}</div>
  </main>${gp}
  ${selM ? detail(selM, ctx) : ''}
  <footer class="actionbar" id="actionbar">
    <button class="icon shoplock ${run.shopLocked ? 'on' : ''}" data-act="lock" aria-label="${run.shopLocked ? 'Unlock shop' : 'Lock shop'}">${run.shopLocked ? IC.lock : IC.unlock}</button>
    ${run.shopLocked ? `<button class="reroll locked" data-act="reroll">${IC.unlock}<span>Unlock shop</span></button>`
      : `<button class="reroll" data-act="reroll" ${run.gold < rc ? 'disabled' : ''}>${IC.dice}<span>${rc ? `Reroll <b class="g">${IC.coin}${rc}</b>` : `Free reroll <b>${freeR}</b>`}</span></button>`}
    <button class="primary fightbtn" data-act="battle" ${gp ? 'disabled' : ''}>${IC.fight}<span>Battle</span></button>
  </footer>`;
}
// run end, after the reference: trainer on the left, 10 trophy slots, final team with damage totals, trinkets
function renderOver() {
  const champ = run.result === 'champion';
  const wins = run.history.filter(h => h.won && h.t), best = wins.length ? Math.min(...wins.map(h => h.t)) : null;
  const tr = run.trainers.map(id => D.TRAINER[id]);
  let trophies = ''; for (let i = 0; i < RULES.winsToChampion; i++) trophies += `<i class="${i < run.wins ? 'on' : ''}">${IC.trophy}</i>`;
  $app.innerHTML = `<main class="scroll over wover">
    <div class="ov-head ${champ ? 'champ' : ''}"><div class="kick">${run.mode === 'ranked' ? 'RANKED' : 'WILDLANDS'} RUN · DAY ${run.day} · ${run.lives} ${run.lives === 1 ? 'LIFE' : 'LIVES'} LEFT</div>
      <div class="ov-t">${champ ? 'CHAMPION' : 'RUN OVER'}</div>${rankChangeLine()}</div>
    <div class="ov-card">
      <div class="ov-trainer">${tr.map(t => `<div class="ovt"><span>${t.face}</span><small>${esc(t.name)}</small></div>`).join('') || '<div class="ovt"><span>🙂</span></div>'}</div>
      <div class="ov-mid"><div class="trophies">${trophies}</div>
        <div class="ov-team">${run.team.map(m => m ? `<div class="ovm" style="${typeStyle(m)}"><div class="wart">${monImg(m)}</div><span class="lvtag">${stars(m.lvl)}</span>${m.shiny ? '<i class="shinymark">✦</i>' : ''}<b class="num">${fmt(run.dmgTotal[m.uid] || 0)}</b></div>` : '<div class="ovm none"></div>').join('')}</div></div>
      <div class="ov-trk">${run.trinkets.length ? trinketIcons(run.trinkets) : '<span class="dim">no trinkets</span>'}</div>
    </div>
    <div class="ov-stats"><div><b>${run.wins}</b><small>wins</small></div><div><b>${run.losses}</b><small>losses</small></div><div><b>${best ? best.toFixed(1) + 's' : '—'}</b><small>fastest KO</small></div><div><b>${run.trinkets.length}</b><small>trinkets</small></div></div>
    <h3>Every battle</h3><div class="hist">${run.history.map(h => `<div class="h ${h.won ? 'w' : 'l'}"><small>D${h.day}</small><b>${h.won ? 'W' : 'L'}</b><span>${h.t ? h.t.toFixed(1) + 's' : ''}</span></div>`).join('')}</div>
    <div class="menu"><button class="primary big" data-act="new" data-mode="${run.mode}">New run</button><button class="big" data-act="title">Main menu</button></div>
  </main>`;
}
function renderDex() {
  const t = ui.dexTier, list = D.MONS.filter(m => m.tier === t), s = ui.dexSel ? MON[ui.dexSel] : null;
  $app.innerHTML = `<header class="topbar"><div class="tb-day dex"><b>WILDDEX</b></div><div class="dexcount"><b>${caught.size}</b> caught · ${spotted.size} seen · ${D.MONS.length}</div><button class="icon" data-act="title" aria-label="Close">${IC.close}</button></header>
  <main class="scroll dex">
    <div class="dextabs wtabs">${[1, 2, 3, 4, 5].map(k => `<button class="${k === t ? 'sel' : ''}" data-act="dextier" data-t="${k}"><span class="tierpill t${k}">T${k}</span><small>${D.TIER_NAMES[k]}</small></button>`).join('')}</div>
    <div class="row5">${list.map(m => card({ id: m.id, lvl: 0, xtypes: [] }, { zone: 'dex', i: m.id, sel: ui.dexSel === m.id })).join('')}</div>
    ${s ? detail({ id: s.id, lvl: 1, perm: {}, xtypes: [] }, { zone: 'dex' }) : '<div class="hint">Tap an animal. Dark ones are animals you haven\'t caught yet: own one in a run to reveal it. Numbers are shown at level 1.</div>'}
  </main>`;
}

// ---------------------------------------------------------------- modals
function modal(html, own) { $modal.innerHTML = `<div class="m-box">${html}${own ? '' : '<div class="btns"><button class="primary" data-act="closemodal">OK</button></div>'}</div>`; $modal.classList.remove('hidden'); }
function closeModal() { $modal.classList.add('hidden'); $modal.innerHTML = ''; }
function helpHtml() {
  return `<div class="kick">FIELD GUIDE</div><h2>How to play Wildlands</h2>
  <p>Each <b>day</b>: pick 1 of 3 <b>events</b> (the very first one is your <b>trainer</b>), shop for animals, then fight <b>one 30 second battle</b> against another trainer's team from the same day. Events happen on day 1 (your trainer) and then every 4 days. Win ${RULES.winsToChampion} battles to become Champion; lose all your lives and the run ends.</p>
  <p><b>The grid</b>: your team is 3 columns × 2 rows. The <b>right column is the front</b> and faces the enemy. "In front" is the slot to the right, "behind" the slot to the left, "above/below" the other row. "Adjacent" means left, right, above or below. The <b>top middle</b> slot is special for some trinkets.</p>
  <p><b>Battles</b> are automatic. Each animal casts when its cooldown fills: Damage hits the enemy team's shared HP, Heal and Shield help yours. <b>Burn</b> deals its stacks every 0.5s and fades by 1. <b>Poison</b> deals its stacks every second and never fades. Shield blocks everything first, including Burn and Poison. After 30s, <b>sudden death</b> drains both teams. Ties go to you.</p>
  <p><b>Merging</b>: 3 copies → level 2, two level 2s → level 3. Every level adds +100% to its numbers (×2, ×3). Merging gives a trinket of that animal's tier (pick 1 of 3), but <b>one action never gives more than one</b>, even if it sets off a chain of merges. The <b>Duckling</b> merges with a copy of its own level (1+1 → 2, 2+2 → 3, no cap) and gains +1 Multicast per level instead of bigger numbers; Rhinoceros and Firefly also gain Multicast instead of numbers. Selling gives back half of what the animal's level is worth.</p>
  <p><b>Events</b>: day 5 brings one of three special events (a shiny Polish, a Legendary Egg that hatches into a tier 5 animal two days later, or an Old Trainer), each with a unique trinket or 20 gold. Days 9, 13, 17... offer a mystery top-tier animal, a trinket pick, or gold. Lose 4 times and a <b>comeback</b> event appears: a mystery level 2 tier 4 animal, 1 of 3 tier 4 trinkets, or Last Stand (+25% team HP).</p>
  <p><b>Evolution</b>: a few animals evolve when they meet a goal (reach level 3, collect trinkets, get knocked out...). They keep their level and stats and gain a new ability. Goals met during a battle evolve them right there, mid-fight.</p>
  <p><b>Shiny</b> animals (3% of offers) are special: +25% numbers, 1s faster, or a unique twist. It says which in their details.</p>
  <p><b>Knock Out</b>: some animals knock out allies or enemies. Knocked out animals stop casting for the rest of the battle unless something revives them.</p>
  <p><b>Tap</b> any card for details (tap another to switch, ✕ or empty space to close). <b>Drag</b> shop cards onto your team or bench to buy, drag your animals to swap them, or onto the bottom bar to sell.</p>
  <p><b>Trinkets</b> last the whole run and most stack. [Unique] ones you can only own once. Some are used up after one use.</p>
  <p><b>Shop odds</b> climb every day: 95% tier 1 on day 1, tier 3 from day 4, tier 4 from day 7, tier 5 from day 10. The shop label shows today's odds; 🏪 is the highest tier it can roll.</p>
  <p><b>Ranked</b> has its own rank for Wildlands: 6+ wins rank up, 5 holds, under 5 rank down. Ranks: ${D.RANKS.map(r => r.icon + ' ' + r.name).join(' → ')}.</p>
  <h3>Types</h3><p>${D.TYPE_KEYS.map(k => `${TYPES[k].icon} ${TYPES[k].name}`).join(' · ')}. Many animals have two. Some abilities care about types.</p>
  <h3>Keywords</h3>${['Burn', 'Poison', 'Multicast', 'Charge', 'Knock Out', 'Ongoing', 'Battle Start', 'On Cast', 'On Victory', 'On Bought', 'Junk'].map(k => `<p><b class="kw" data-act="kw" data-k="${k}">${k}</b>: ${esc(D.KEYWORDS[k])}</p>`).join('')}
  <p class="dim">The Rift (multiverse) region is still there: use the region switch on the title screen.</p>`;
}
function newsHtml() { return `<div class="kick">CHANGELOG</div><h2>What's new</h2>${D.CHANGELOG.map(c => `<h3>v${c.v} · ${c.date}</h3><ul>${c.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`).join('')}`; }
function menuHtml() {
  return `<div class="kick">DAY ${run.day} · ${run.mode.toUpperCase()}</div><h2>Menu</h2><div class="menu">
    <button data-act="help">${IC.book} How to play</button><button data-act="dex">${IC.grid} Wilddex</button>
    <button data-act="mute">${prof.mute ? IC.soundOff + ' Sound is off' : IC.soundOn + ' Sound is on'}</button>
    <button data-act="fxmode">✨ Battle effects: <b>${ui.lowfx ? 'Light' : 'Full'}</b></button>
    <button data-act="title">${IC.back} Back to title (run is saved)</button><button class="danger" data-act="abandon">Abandon run</button></div>
    <h3>Trinkets</h3>${run.trinkets.length ? [...new Set(run.trinkets)].map(t => { const n = run.trinkets.filter(x => x === t).length, T = TRINKET[t]; return `<p>${T.icon} <b>${esc(T.name)}</b>${n > 1 ? ` ×${n}` : ''} <span class="ttier t${T.tier}">${D.TIER_NAMES[T.tier]}</span>: ${esc(T.desc)}</p>`; }).join('') : '<p class="dim">None yet.</p>'}
    ${run.trainers.length ? `<h3>Trainer${run.trainers.length > 1 ? 's' : ''}</h3>${run.trainers.map(id => `<p>${D.TRAINER[id].face} <b>${D.TRAINER[id].name}</b>: ${D.TRAINER[id].perk}</p>`).join('')}` : ''}`;
}

// ---------------------------------------------------------------- actions
function startRun(mode) { run = R.newRun(mode); ui = { ...ui, screen: 'run', sel: null, pending: null }; saveRun(); closeModal(); render(); dayIntro(); }
function tapSlot(zone, i) {
  if (zone === 'dex') { ui.dexSel = ui.dexSel === i ? null : i; sfx.select(); return render(); }
  if (zone === 'final') return;
  if (run.phase === 'event' && ui.pending !== null) {
    const m = (zone === 'team' ? run.team : run.bench)[i]; if (!m) return;
    if (!R.validTarget(run, run.event.choices[ui.pending], m)) return toast('That animal can\'t be picked for this');
    const res = R.chooseEvent(run, ui.pending, { zone, i }); if (!res.ok) return toast(res.msg);
    ui.pending = null; saveRun(); toast(res.msg); sfx.buy(); return render();
  }
  const slotM = zone === 'shop' ? (run.shop[i] && run.shop[i].mon) : (zone === 'team' ? run.team : run.bench)[i];
  if (ui.sel && ui.sel.zone === zone && ui.sel.i === i) ui.sel = null; else ui.sel = slotM ? { zone, i } : null;
  if (ui.sel) sfx.select();
  render();
}
const actions = {
  lab() { ui.screen = 'lab'; sfx.tap(); render(); },
  fxmode() { setLowFx(!ui.lowfx); sfx.tap(); if (!$modal.classList.contains('hidden')) modal(menuHtml()); },
  pv(a) { // level / evolution preview tabs on the detail card
    const box = a.closest('.detail'); if (!box) return;
    box.querySelectorAll('.pvtabs button').forEach(x => x.classList.toggle('sel', x === a));
    box.querySelectorAll('.pvpane').forEach(x => { x.hidden = x.dataset.pv !== a.dataset.pv; });
  },
  continue() { ui.screen = 'run'; render(); },
  toRift(el, e) { try { localStorage.setItem('pocketomon.region', 'rift'); } catch { /* */ } location.href = './?rift=1'; },
  splash() { splashI++; const el = document.querySelector('.splash'); if (el) el.textContent = SPLASHES[splashI % SPLASHES.length]; sfx.tap(); },
  mute() { prof.mute = !prof.mute; saveProf(); setMuted(prof.mute); if (!prof.mute) { unlockAudio(); sfx.coin(); } if (!$modal.classList.contains('hidden') && run && ui.screen === 'run') modal(menuHtml()); else render(); },
  deselect() { ui.sel = null; render(); },
  pickgift(el) { const res = R.chooseGift(run, el.dataset.id); toast(res.msg); saveRun(); sfx.gift(); render(); },
  new(el) {
    const mode = el.dataset.mode;
    if (run && run.phase !== 'over') { modal(`<h2>Start over?</h2><p>Your current ${run.mode} run (day ${run.day}, ${run.wins} wins) will end${run.mode === 'ranked' ? ' and count for your rank' : ''}.</p><button class="danger" data-act="confirmnew" data-mode="${mode}">Yes, start a new ${mode} run</button>`); return; }
    startRun(mode);
  },
  confirmnew(el) { if (run && run.phase !== 'over') { run.phase = 'over'; run.result = 'out'; finishRunStats(); } startRun(el.dataset.mode); },
  title() { closeModal(); ui.screen = 'title'; ui.sel = null; render(); },
  dex() { closeModal(); ui.screen = 'dex'; render(); },
  dextier(el) { ui.dexTier = Number(el.dataset.t); ui.dexSel = null; sfx.tap(); render(); },
  help() { modal(helpHtml()); },
  news() { prof.seen = D.VERSION; saveProf(); modal(newsHtml()); },
  menu() { modal(menuHtml()); },
  closemodal() { closeModal(); if (ui.screen === 'title') render(); },
  trinket(el) { const t = TRINKET[el.dataset.id]; toast(`${t.icon} ${t.name} (${D.TIER_NAMES[t.tier]}): ${t.desc}`); },
  abandon() { modal(`<h2>Abandon run?</h2><p>This ends the run now.${run.mode === 'ranked' ? ` Ranked: your ${run.wins} wins count for your rank.` : ''}</p><button class="danger" data-act="confirmabandon">Abandon</button>`); },
  confirmabandon() { run.phase = 'over'; run.result = 'out'; finishRunStats(); saveRun(); closeModal(); render(); },
  choose(el) {
    const i = Number(el.dataset.i), c = run.event.choices[i];
    if (c.needsTarget) { ui.pending = ui.pending === i ? null : i; sfx.select(); return render(); }
    const res = R.chooseEvent(run, i); if (!res.ok) return toast(res.msg);
    ui.pending = null; saveRun(); toast(res.msg); if (c.kind === 'gold') sfx.coin(); else sfx.buy(); render();
  },
  cancelpick() { ui.pending = null; render(); },
  buy() { const res = R.buy(run, ui.sel.i); toast(res.msg); if (res.ok) { ui.sel = res.at || null; saveRun(); sfx.buy(); } render(); },
  lock() { R.toggleLock(run); saveRun(); sfx.tap(); toast(run.shopLocked ? 'Shop locked: it carries over to tomorrow' : 'Shop unlocked'); render(); },
  sell() { const res = R.sell(run, ui.sel.zone, ui.sel.i); toast(res.msg); ui.sel = null; saveRun(); sfx.sell(); render(); },
  reroll() { const res = R.reroll(run); if (!res.ok) return toast(res.msg); if (res.unlocked) { saveRun(); sfx.tap(); toast('Shop unlocked. Tap again to reroll.'); return render(); } if (ui.sel && ui.sel.zone === 'shop') ui.sel = null; saveRun(); sfx.reroll(); render(); document.querySelectorAll('.zone.shop .card').forEach((c, i) => { c.style.animationDelay = (i * 35) + 'ms'; c.classList.add('flip'); }); },
  battle() {
    if (!run.team.some(Boolean)) return toast('Put at least one animal on your team!');
    if (R.currentGift(run)) return toast('Pick your gift first!');
    const empty = run.team.filter(x => !x).length, benched = run.bench.filter(Boolean).length, warn = [];
    if (empty && benched) warn.push(`${empty} empty team slot${empty > 1 ? 's' : ''} while ${benched} animal${benched > 1 ? 's wait' : ' waits'} on the bench`);
    else if (empty) warn.push(`${empty} empty team slot${empty > 1 ? 's' : ''}`);
    if (run.gold >= 10) warn.push(`${run.gold} gold unspent (it carries over)`);
    modal(`<div class="kick">DAY ${run.day}</div><h2>Ready to battle?</h2><p class="pw">${IC.bolt} Power ${R.runPower(run)}</p>
      ${warn.length ? `<ul>${warn.map(w => `<li>${w}</li>`).join('')}</ul>` : '<p class="dim">Team looks complete.</p>'}
      <div class="btns"><button data-act="closemodal">Not yet</button><button class="primary" data-act="gobattle">${IC.fight} Fight!</button></div>`, true);
  },
  gobattle() { closeModal(); startBattle(); },
  speed2() { prof.speed = prof.speed === 2 ? 1 : 2; saveProf(); if (ui.battle) { ui.battle.speed = prof.speed; markSpeed(); } },
  pause() { const b = ui.battle; if (!b || b.done) return; b.paused = !b.paused; const el = $('pausebtn'); if (el) { el.innerHTML = b.paused ? IC.play : IC.pause; el.classList.toggle('on', b.paused); } },
  kw(el) { kwPop(el); },
  rtab(el) { if (ui.battle) { ui.battle.rtab = Number(el.dataset.t); $('rep').outerHTML = reportHtml(); } },
  hideresult() { $('ko')?.classList.remove('show'); $('bresult').classList.add('hidden'); $('bshow').classList.remove('hidden'); dmgBadges(true); },
  showresult() { if (ui.battle) { ui.battle.insp = null; renderInsp(); } dmgBadges(false); $('bshow').classList.add('hidden'); $('bresult').classList.remove('hidden'); },
  bclose() { if (ui.battle) { ui.battle.insp = null; renderInsp(); } },
  skip() { if (ui.battle) skipBattle(); },
  afterbattle() { const over = run.phase === 'over'; ui.battle = null; ui.sel = null; render(); if (!over) dayIntro(); },
};
function finishRunStats() {
  if (run.statsDone) return;
  run.statsDone = true; prof.runs++; if (run.result === 'champion') prof.champs++;
  prof.bestWins = Math.max(prof.bestWins, run.wins);
  if (run.mode === 'ranked') { const before = prof.rank; prof.rank = Math.max(0, Math.min(D.RANKS.length - 1, prof.rank + D.rankDelta(run.wins))); prof.peakRank = Math.max(prof.peakRank, prof.rank); run.rankChange = { before, after: prof.rank }; }
  saveProf();
}
function rankForecast() { const w = run.wins; if (w >= D.RANK_RULE.up) return '<span class="good">rank up locked in ▲</span>'; if (w === D.RANK_RULE.stay) return 'rank holds · 1 more win to rank up'; return `${D.RANK_RULE.stay - w} more win${D.RANK_RULE.stay - w > 1 ? 's' : ''} to hold rank`; }
function rankChangeLine() {
  const c = run.rankChange; if (!c) return '';
  const a = D.RANKS[c.after], word = c.after > c.before ? '<b class="good">RANK UP!</b>' : c.after < c.before ? '<b class="bad">Rank down</b>' : 'Rank holds';
  return `<div class="rankchg">${word} ${a.icon} ${a.name} <span class="dim">(${run.wins} wins)</span></div>`;
}
function kwPop(el) {
  const old = document.getElementById('kwpop'); if (old) old.remove();
  const k = el.dataset.k, box = document.createElement('div'); box.id = 'kwpop'; box.className = 'kwpop';
  box.innerHTML = `<b>${esc(k)}</b> ${esc(D.KEYWORDS[k] || '')}`; document.body.appendChild(box);
  const r = el.getBoundingClientRect(), w = Math.min(280, window.innerWidth - 16); box.style.width = w + 'px';
  box.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  const h = box.offsetHeight; box.style.top = (r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8) + 'px';
}
document.addEventListener('pointerdown', () => unlockAudio(), { capture: true });
document.addEventListener('click', (e) => {
  const kp = document.getElementById('kwpop');
  if (kp && !(e.target.closest && e.target.closest('.kw'))) { kp.remove(); if (!e.target.closest('[data-act]')) return; }
  const a = e.target.closest('[data-act]');
  if (a && !a.disabled) { e.preventDefault(); const fn = actions[a.dataset.act]; if (fn) fn(a, e); return; }
  const c = e.target.closest('.card[data-z]');
  if (c && suppressClick) return;
  if (c && c.closest('#app')) { const z = c.dataset.z; tapSlot(z, z === 'dex' ? c.dataset.i : Number(c.dataset.i)); return; }
  if (e.target === $modal) closeModal();
  else if (ui.sel && e.target.closest && e.target.closest('main.fit') && !e.target.closest('.card, button')) { ui.sel = null; render(); }
});

// ---------------------------------------------------------------- drag and drop (shop screen)
const DRAG = { on: false, pend: null };
let suppressClick = false;
const slotsOf = (z) => (z === 'team' ? run.team : run.bench);
function dragSource(cardEl) {
  if (!run || run.phase !== 'shop' || ui.battle || ui.screen !== 'run' || R.currentGift(run)) return null;
  const z = cardEl.dataset.z, i = Number(cardEl.dataset.i);
  if (z === 'shop') return run.shop[i] && run.shop[i].mon ? { zone: z, i } : null;
  if (z === 'team' || z === 'bench') return slotsOf(z)[i] ? { zone: z, i } : null;
  return null;
}
function canDrop(src, z, i) {
  if (z !== 'team' && z !== 'bench') return false;
  if (src.zone === 'shop') {
    const m = slotsOf(z)[i], o = run.shop[src.i].mon;
    if (!m) return true;
    if (o.id === 'duckling') return m.id === 'duckling' && m.lvl === o.lvl;
    return m.id === o.id && m.lvl === 1 && R.owned(run).filter(x => x.m.id === o.id && x.m.lvl === 1).length >= R.copiesNeeded(run, o) - 1;
  }
  return !(src.zone === z && src.i === i);
}
function beginDrag() {
  const p = DRAG.pend; if (!p) return;
  DRAG.on = true; DRAG.src = p.src; suppressClick = true;
  const r = p.card.getBoundingClientRect(), g = p.card.cloneNode(true);
  g.classList.add('ghost'); g.classList.remove('sel'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
  document.body.appendChild(g); DRAG.ghost = g; DRAG.w = r.width; DRAG.h = r.height;
  p.card.classList.add('dragging');
  document.querySelectorAll('#app .card[data-z]').forEach(c => { if (canDrop(p.src, c.dataset.z, Number(c.dataset.i))) c.classList.add('droptarget'); });
  if (p.src.zone === 'team' || p.src.zone === 'bench') { const bar = document.getElementById('actionbar'); if (bar) bar.innerHTML = `<div class="sellzone" id="sellzone">${IC.trash} Drop here to sell · +${R.sellValue(run, slotsOf(p.src.zone)[p.src.i])} gold</div>`; }
  if (navigator.vibrate) navigator.vibrate(15);
  sfx.tap(); moveGhost(p.x, p.y); DRAG.pend = null;
}
function moveGhost(x, y) {
  DRAG.x = x; DRAG.y = y;
  if (DRAG.ghost) DRAG.ghost.style.transform = `translate(${x - DRAG.w / 2}px, ${y - DRAG.h * 0.6}px) scale(1.08) rotate(-3deg)`;
  document.querySelectorAll('.droptarget.hover, .sellzone.hover').forEach(c => c.classList.remove('hover'));
  const t = hitTarget(x, y); if (t) t.classList.add('hover');
}
function hitTarget(x, y) {
  if (DRAG.ghost) DRAG.ghost.style.display = 'none';
  const el = document.elementFromPoint(x, y);
  if (DRAG.ghost) DRAG.ghost.style.display = '';
  return el ? (el.closest('#sellzone') || el.closest('.card.droptarget')) : null;
}
function endDrag(x, y) {
  const src = DRAG.src, t = hitTarget(x, y);
  DRAG.on = false; if (DRAG.ghost) DRAG.ghost.remove(); DRAG.ghost = null;
  setTimeout(() => { suppressClick = false; }, 60);
  let res = null;
  if (t && t.id === 'sellzone') { res = R.sell(run, src.zone, src.i); if (res.ok !== false) sfx.sell(); }
  else if (t) {
    const z = t.dataset.z, i = Number(t.dataset.i);
    if (src.zone === 'shop') { res = R.buy(run, src.i, { zone: z, i }); if (res.ok) sfx.buy(); }
    else { R.move(run, src, { zone: z, i }); res = { ok: true }; sfx.drop(); }
  }
  if (res) { if (res.msg) toast(res.msg); if (res.ok) saveRun(); }
  ui.sel = null; render();
}
function pointDown(e, x, y, touch) { const c = e.target.closest && e.target.closest('#app .card[data-z]'); if (!c) return; const src = dragSource(c); if (!src) return; DRAG.pend = { src, card: c, x, y, x0: x, y0: y, touch }; }
function pointMove(e, x, y) {
  if (DRAG.on) { e.preventDefault(); moveGhost(x, y); return; }
  const p = DRAG.pend; if (!p) return;
  const d = Math.hypot(x - p.x0, y - p.y0); p.x = x; p.y = y;
  if (p.touch) e.preventDefault();
  if (d > 20) beginDrag();
}
function pointUp(x, y) { if (DRAG.pend) DRAG.pend = null; if (DRAG.on) endDrag(x, y); }
document.addEventListener('touchstart', (e) => { const t = e.touches[0]; pointDown(e, t.clientX, t.clientY, true); }, { passive: true });
document.addEventListener('touchmove', (e) => { const t = e.touches[0]; pointMove(e, t.clientX, t.clientY); }, { passive: false });
document.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; pointUp(t.clientX, t.clientY); });
document.addEventListener('touchcancel', () => { if (DRAG.on) { DRAG.on = false; if (DRAG.ghost) DRAG.ghost.remove(); render(); } DRAG.pend = null; });
document.addEventListener('mousedown', (e) => { if (e.button === 0) pointDown(e, e.clientX, e.clientY, false); });
document.addEventListener('mousemove', (e) => pointMove(e, e.clientX, e.clientY));
document.addEventListener('mouseup', (e) => pointUp(e.clientX, e.clientY));
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.card[data-z]')) e.preventDefault(); });

// ================================================================ battle (side by side: fronts face each other)
const $ = (id) => document.getElementById(id);
const GRADES = [[6, 'S'], [10, 'A'], [15, 'B'], [30, 'C'], [Infinity, 'D']];
const gradeOf = (t) => GRADES.find(g => t <= g[0])[1];
function renderInsp(liveOnly) {
  const b = ui.battle, el = $('binsp'); if (!b || !el) return;
  document.querySelectorAll('.bmon.insp').forEach(x => x.classList.remove('insp'));
  if (!b.insp) { el.innerHTML = ''; return; }
  const { s, p } = b.insp, snap = s === 0 ? b.me : b.opp, m = snap.team[p], st = b.frame.s[s];
  const bm = $(`bm${s}${p}`); if (bm) bm.classList.add('insp');
  const live = `<div class="live"><span>⏱ ${Math.round(st.ch[p] * 100)}%</span><span>💥 ${st.dm[p]} dealt</span>${st.ko[p] ? '<span class="bad">KNOCKED OUT</span>' : ''}${st.lv[p] !== m.lvl ? `<span class="b2">Level ${st.lv[p]} this battle</span>` : ''}</div>`;
  if (liveOnly && el.querySelector('.live')) { el.querySelector('.live').outerHTML = live; return; }
  el.innerHTML = detail(m, { zone: 'battle', sheet: true, eff: b.prev[s].units[p] }).replace('<div class="flavor">', `<div class="whose ${s ? 'bad' : 'good'}">${s ? 'Opponent' : 'Your animal'}</div>${live}<div class="flavor">`);
}
document.addEventListener('click', (e) => {
  const bm = e.target.closest && e.target.closest('.bmon[data-bs]'); if (!bm || !ui.battle) return;
  const s = Number(bm.dataset.bs), p = Number(bm.dataset.bp), b = ui.battle;
  b.insp = b.insp && b.insp.s === s && b.insp.p === p ? null : { s, p }; sfx.select(); renderInsp();
});
function startBattle() {
  const opp = R.pickOpponent(run, LIBRARY, prof.rank);
  const me = R.snapshot(run, 'You');
  const A = R.battleTeamFromSnap(me), B = R.battleTeamFromSnap(opp);
  const prev = [previewTeam(A, B), previewTeam(B, A)];
  const res = simulate(A, B, { log: true, seed: run.seed + run.day * 31 });
  const won = res.winner === 0, day = run.day;
  res.report[0].forEach((x, i) => { const m = run.team[i]; if (x && m) run.dmgTotal[m.uid] = (run.dmgTotal[m.uid] || 0) + x.dmg; });
  const sum = R.finishBattle(run, res, opp);
  // merged/levelled uids: carry damage totals to whatever is on the team now (best effort)
  let rec = null;
  if (won) { const t = Math.round(res.t * 10) / 10; rec = { t, grade: gradeOf(t), prevBest: prof.bestKO, best: !prof.bestKO || t < prof.bestKO }; if (rec.best) prof.bestKO = t; }
  spot(opp.team.filter(Boolean).map(m => m.id));
  if (run.phase === 'over') finishRunStats();
  saveRun(); saveProf();
  if (prof.speed !== 1 && prof.speed !== 2) prof.speed = 2;
  ui.battle = { opp, me, res, sum, rec, day, pt: 0, fi: 0, speed: prof.speed, done: false, last: 0, live: 0, insp: null, paused: false, prev, frame: res.log[0],
    chain: [{ n: 0, t: -9, shown: 0 }, { n: 0, t: -9, shown: 0 }], hold: 0, shake: 0, lastDm: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], total: [0, 0] };
  buildBattle(); requestAnimationFrame(stepBattle);
}
// a team block: 3 columns × 2 rows, both teams face right (like the shop). Each slot sits right above or below the
// enemy slot opposite it. The damage pot sits between the teams.
function bSide(snap, side, title) {
  const tr = (snap.trainers || []).map(id => D.TRAINER[id].face).join('') || '🙂';
  const head = `<div class="b-head"><div class="portrait">${tr}</div><div class="b-who"><b>${esc(title)}</b><span>${side ? `${snap.wins}W-${snap.losses}L · ` : ''}${IC.bolt}${snap.power} ${(snap.trinkets || []).length ? `· ${snap.trinkets.length} trinkets` : ''}</span></div><div class="hpnum num" id="hn${side}"></div></div>`;
  const hp = `<div class="hpwrap" id="hp${side}"><div class="hpbar"><div class="hpghost"></div><div class="hpfill"></div><div class="shfill"></div><div class="hpticks"></div></div></div>`;
  const chips = `<div class="schips" id="sc${side}"></div>`;
  const grid = `<div class="brow wrow">${[0, 1, 2, 3, 4, 5].map(i => { const m = snap.team[i]; return m ? `<div class="bmon wbm ${i % 3 === 2 ? 'front' : ''} ${m.shiny ? 'shiny' : ''}" id="bm${side}${i}" data-bs="${side}" data-bp="${i}" style="${typeStyle(m)}">
    <div class="art">${monImg(m)}</div><i class="fov"></i><div class="efx" id="ef${side}${i}"></div><span class="lvtag l${Math.min(3, m.lvl)}">${stars(m.lvl)}</span><span class="dm num"></span><div class="cd"><div></div></div></div>` : '<div class="bmon wbm none"></div>'; }).join('')}</div>`;
  return `<div class="bside ${side ? 'opp' : 'me'}">${side ? head + hp + chips + grid : grid + chips + hp + head}</div>`;
}
function vsRow(snap) { return `<div class="vs-row">${snap.team.map(m => m ? `<div class="vs-m" style="${typeStyle(m)}">${monImg(m)}</div>` : '<div class="vs-m none"></div>').join('')}</div>`; }
function buildBattle() {
  const b = ui.battle, otr = (b.opp.trainers || []).map(id => D.TRAINER[id]);
  $app.innerHTML = `<div class="battle wbattle" id="battle"><div class="stage wstage" id="stage">
      ${bSide(b.opp, 1, b.opp.name)}
      <div class="rift wcenter" id="riftband"><div class="rline"></div>
        <div class="pot"><b class="num" id="pot0">0</b><div class="potmid"><div class="timer num" id="timer">30.0</div><small>DAMAGE</small></div><b class="num foe" id="pot1">0</b></div>
        <div class="chain c1" id="ch1"></div><div class="chain c0" id="ch0"></div><div class="banner" id="banner"></div></div>
      ${bSide(b.me, 0, 'You')}
      <canvas id="fxc"></canvas><div id="fxlayer"></div><div class="ko" id="ko"></div>
    </div>
    <div class="b-ctl"><button id="pausebtn" class="pausebtn icon" data-act="pause" aria-label="Pause">${IC.pause}</button><button class="spd" id="spd2" data-act="speed2">2×</button><button class="skipbtn" data-act="skip">Skip ${IC.skip}</button></div>
    <div id="binsp"></div><div id="bresult" class="hidden"></div><button id="bshow" class="primary bshow hidden" data-act="showresult">Show result</button>
    <div class="countdown" id="countdown">
      <div class="vs-side opp"><div class="vs-k">DAY ${b.day} · ${run.mode === 'ranked' ? 'RANKED' : 'RIVAL'} TRAINER</div><div class="vs-name">${otr.map(t => t.face).join('')} ${esc(b.opp.name)}</div>
        <div class="vs-sub">${otr.map(t => esc(t.name)).join(' & ')}${otr.length ? ' · ' : ''}${b.opp.wins}W-${b.opp.losses}L · ${IC.bolt}${b.opp.power}</div>${vsRow(b.opp)}</div>
      <div class="vs-mid"><div class="vs-line"></div><div class="cd-n" id="cdn">3</div><div class="vs-line"></div></div>
      <div class="vs-side me">${vsRow(b.me)}<div class="vs-name">YOU</div><div class="vs-sub">${IC.bolt}${b.me.power}</div></div></div></div>`;
  b.fx = new FxLayer($('fxc'), { max: ui.lowfx ? 50 : 110, dpr: ui.lowfx ? 1 : 1.5 }); b.cd = 3; b.cdShown = 3; sfx.count(3); markSpeed();
  applyState(b.res.log[0]);
  // measure every effect anchor once, before any shake, so the fight itself never reads layout
  for (let s = 0; s < 2; s++) { rel(battleRefs().s[s].bar); rel($('hn' + s)); for (let i = 0; i < 6; i++) { const el = $(`bm${s}${i}`); if (el) rel(el); } }
  handleEvents(b.res.log[0].ev);
}
function markSpeed() { const el = $('spd2'); if (el) el.classList.toggle('sel', ui.battle.speed === 2); }
function stepBattle(ts) {
  const b = ui.battle; if (!b || b.done) return;
  if (!b.last) b.last = ts;
  const dtReal = Math.min(0.1, (ts - b.last) / 1000); b.last = ts;
  shakeTick(dtReal);
  if (b.cd > -0.6) {
    b.cd -= dtReal;
    const n = b.cd > 0 ? Math.ceil(b.cd) : 0;
    if (n !== b.cdShown) { b.cdShown = n; sfx.count(n); const el = $('cdn'); if (el) { el.textContent = n || 'FIGHT!'; el.classList.toggle('fight', !n); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } if (!n) $('countdown')?.classList.add('go'); }
    if (b.cd <= -0.6) { const c = $('countdown'); if (c) c.remove(); }
    if (b.cd > 0) { requestAnimationFrame(stepBattle); return; }
  }
  if (b.paused || performance.now() < b.hold) { requestAnimationFrame(stepBattle); return; }
  b.pt += dtReal * b.speed;
  const log = b.res.log; let lastF = null;
  // events for every log step, but the screen is written once per animation frame
  while (b.fi < log.length && log[b.fi].t <= b.pt) { lastF = log[b.fi]; b.frame = lastF; handleEvents(lastF.ev); b.fi++; if (performance.now() < b.hold) break; }
  if (lastF) applyState(lastF);
  perfWatch(dtReal);
  chainTick();
  if (b.fi >= log.length) { b.done = true; koSequence(); return; }
  requestAnimationFrame(stepBattle);
}
function skipBattle() {
  const b = ui.battle; if (b.done) return;
  if (b.cd > 0) { const c = $('countdown'); if (c) c.remove(); b.cd = -1; return; }
  b.done = true; const log = b.res.log;
  for (const f of log) for (const e of f.ev) if (e.k === 'dmg' && e.kind !== 'sudden') b.total[1 - e.s] += e.v;
  applyState(log[log.length - 1]); koSequence(true);
}
function battleRefs() { // DOM lookups once per battle
  const b = ui.battle; if (b.refs) return b.refs;
  const side = (s) => { const w = $('hp' + s); return { w, fill: w.querySelector('.hpfill'), ghost: w.querySelector('.hpghost'), sh: w.querySelector('.shfill'), bar: w.querySelector('.hpbar'), hn: $('hn' + s), sc: $('sc' + s), pot: $('pot' + s),
    u: [0, 1, 2, 3, 4, 5].map(i => { const el = $(`bm${s}${i}`); return el ? { el, cd: el.querySelector('.cd div'), lt: el.querySelector('.lvtag'), dm: el.querySelector('.dm'), fov: el.querySelector('.fov'), ef: el.querySelector('.efx') } : null; }) }; };
  b.refs = { tm: $('timer'), s: [side(0), side(1)], last: {} };
  return b.refs;
}
// stat chips on a battle card: what one cast puts out (only the stats it has), plus Multicast
function efxHtml(str) {
  if (!str) return '';
  const [d, h, sh, b, p, m] = str.split('|').map(Number), out = [];
  const k = (v) => (v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(v));
  if (d > 0) out.push(`<i class="ec d">⚔${k(d)}</i>`); if (h > 0) out.push(`<i class="ec h">💚${k(h)}</i>`); if (sh > 0) out.push(`<i class="ec s">🛡${k(sh)}</i>`);
  if (b > 0) out.push(`<i class="ec b">🔥${k(b)}</i>`); if (p > 0) out.push(`<i class="ec p">☠${k(p)}</i>`); if (m > 1) out.push(`<i class="ec m">×${m}</i>`);
  return out.join('');
}
function setW(el, key, v, last) { if (last[key] !== v) { last[key] = v; el.style.width = v; } }
function setT(el, key, v, last, html) { if (last[key] !== v) { last[key] = v; if (html) el.innerHTML = v; else el.textContent = v; } }
function setC(el, key, cls, on, last) { if (last[key] !== on) { last[key] = on; el.classList.toggle(cls, on); } }
function applyState(f) {
  const b = ui.battle; b.frame = f; const R0 = battleRefs(), L = R0.last;
  if (b.insp && (!b.inspT || performance.now() - b.inspT > 250)) { b.inspT = performance.now(); renderInsp(true); }
  const left = Math.max(0, RULES.battleSeconds - f.t);
  setT(R0.tm, 'tm', f.t > RULES.battleSeconds ? `+${(f.t - RULES.battleSeconds).toFixed(1)}` : left.toFixed(1), L);
  setC(R0.tm, 'tmsd', 'sd', f.t > RULES.battleSeconds, L);
  for (let s = 0; s < 2; s++) {
    const st = f.s[s], max = st.max, r = R0.s[s], pct = Math.max(0, st.hp / max * 100).toFixed(1) + '%';
    setW(r.fill, 'f' + s, pct, L); setW(r.ghost, 'g' + s, pct, L);
    setW(r.sh, 's' + s, Math.min(100, st.sh / max * 100).toFixed(1) + '%', L);
    setT(r.hn, 'hn' + s, `${Math.max(0, Math.ceil(st.hp))}${st.sh > 0.5 ? `<small>+${Math.round(st.sh)}</small>` : ''}`, L, true);
    setC(r.w, 'low' + s, 'low', st.hp / max < 0.3, L);
    const chips = [];
    if (st.burn >= 1) chips.push(`🔥${fmt(st.burn)}`);
    if (st.poison > 0) chips.push(`☠️${fmt(st.poison)}`);
    setT(r.sc, 'sc' + s, chips.map(c => `<span class="schip">${c}</span>`).join(''), L, true);
    st.ch.forEach((c, i) => {
      const u = r.u[i]; if (!u) return;
      setW(u.cd, `cd${s}${i}`, Math.round(c * 100) + '%', L);
      setC(u.el, `rd${s}${i}`, 'ready', c > 0.85, L); setC(u.el, `ko${s}${i}`, 'kod', !!st.ko[i], L);
      if (u.lt) setT(u.lt, `lt${s}${i}`, stars(st.lv[i]), L);
      if (u.ef && st.ef && L[`ef${s}${i}`] !== st.ef[i]) { const old = L[`ef${s}${i}`]; L[`ef${s}${i}`] = st.ef[i]; u.ef.innerHTML = efxHtml(st.ef[i]); if (old && old.split('|')[5] !== st.ef[i].split('|')[5]) anim(u.ef, [{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 300); }
      const dmv = st.dm[i];
      if (dmv !== b.lastDm[s][i]) { b.lastDm[s][i] = dmv; if (u.dm) { u.dm.textContent = dmv > 0 ? dmv : ''; anim(u.dm, [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.4 }, { transform: 'scale(1)' }], 250); } }
    });
    if (r.pot) setT(r.pot, 'pot' + s, String(Math.round(b.total[s])), L);
  }
}
// Animations through the Web Animations API: restarting them needs no forced layout, and transform/opacity run on the GPU.
function anim(el, kf, ms) { if (!el || !el.animate || ui.lowfx && ms > 400) return; try { el.animate(kf, { duration: ms, easing: 'ease-out' }); } catch (e) { /* old browser */ } }
function flashOv(el, color, peak = 0.45, ms = 300) { const o = el && el.querySelector('.fov'); if (!o) return; o.style.background = color; anim(o, [{ opacity: peak }, { opacity: 0 }], ms); }
// Effects get lighter on their own if the phone can't keep up (stays on for later battles; reset on the title screen).
function perfWatch(dt) {
  const b = ui.battle; if (ui.lowfx || !b || b.cd > 0) return;
  b.pf = b.pf || { n: 0, t: 0 }; b.pf.n++; b.pf.t += dt;
  if (b.pf.n >= 90) { if (b.pf.t / b.pf.n > 1 / 40) setLowFx(true, true); b.pf = { n: 0, t: 0 }; }
}
function setLowFx(on, auto) {
  ui.lowfx = !!on; prof.lowfx = !!on; saveProf(); document.body.classList.toggle('lowfx', !!on);
  const b = ui.battle; if (b && b.fx) { b.fx.max = on ? 50 : 110; }
  if (auto && on) toast('Lighter battle effects on, for a smoother game');
}
function rel(el, fx = 0.5, fy = 0.5) {
  const b = ui.battle, c = b.rects || (b.rects = new Map());
  let r = c.get(el);
  if (!r) { const st = $('stage'), L = st.getBoundingClientRect(), q = el.getBoundingClientRect(); r = { x: q.left - L.left, y: q.top - L.top, w: q.width, h: q.height }; c.set(el, r); }
  return [r.x + r.w * fx, r.y + r.h * fy];
}
function hpPoint(side, jitter = 0) {
  const b = ui.battle, w = battleRefs().s[side].bar, st = b.frame.s[side];
  const pct = Math.max(0.02, Math.min(1, st.hp / st.max));
  const [x, y] = rel(w, pct, 0.5);
  return [x + (Math.random() - 0.5) * jitter, y];
}
function floatNum(x, y, text, cls, size = 16) {
  const b = ui.battle; if (b.live > (ui.lowfx ? 6 : 14)) return;
  const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.fontSize = Math.round(size) + 'px';
  $('fxlayer').appendChild(el); b.live++; setTimeout(() => { el.remove(); b.live--; }, 950);
}
// run fn after ms, only if that battle is still on screen
function later(b, ms, fn) { if (!ms) return fn(); setTimeout(() => { if (ui.battle === b && document.getElementById('stage')) fn(); }, ms / Math.max(1, b.speed || 1)); }
function lunge(el, side) { if (!el) return; const d = side === 0 ? -9 : 9; anim(el, [{ transform: 'none' }, { transform: `translateY(${d}px) scale(1.07)`, offset: 0.3 }, { transform: 'none' }], 260); flashOv(el, '#fff', 0.4, 260); }
function pulse(el, cls) {
  if (!el) return;
  if (cls === 'trig') flashOv(el, '#ffcc3d', 0.5, 350);
  else if (cls === 'slept') flashOv(el, '#6a5cff', 0.5, 600);
  else if (cls === 'hit') anim(el.querySelector('.hpbar') || el, [{ transform: 'none' }, { transform: 'translateY(-2px)', offset: 0.3 }, { transform: 'none' }], 180);
  else if (cls === 'potbump') anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'scale(1)' }], 200);
}
function banner(t, cls = '') { const el = $('banner'); el.textContent = t; el.className = 'banner show ' + cls; clearTimeout(banner.t); banner.t = setTimeout(() => el.classList.remove('show'), 1300); }
function shake(px, holdMs = 0) { const b = ui.battle; if (REDUCED) return; if (ui.lowfx) { px = 0; } b.shake = Math.max(b.shake, px); if (holdMs) b.hold = Math.max(b.hold, performance.now() + holdMs); }
function shakeTick(dt) { const b = ui.battle, st = $('stage'); if (!st) return; if (b.shake > 0.3) { st.style.transform = `translate(${(Math.random() - 0.5) * b.shake}px, ${(Math.random() - 0.5) * b.shake}px)`; b.shake *= Math.pow(0.0015, dt); } else if (b.shake) { b.shake = 0; st.style.transform = ''; } }
function bumpChain(s) { const b = ui.battle, c = b.chain[s]; c.n = b.pt - c.t < 0.9 ? c.n + 1 : 1; c.t = b.pt; return c.n; }
function chainTick() {
  const b = ui.battle;
  for (let s = 0; s < 2; s++) {
    const c = b.chain[s], el = $('ch' + s); if (!el) continue;
    const live = b.pt - c.t < 0.9 && c.n >= 3;
    if (live && c.shown !== c.n) { c.shown = c.n; const lv = c.n >= 12 ? 3 : c.n >= 7 ? 2 : 1; el.innerHTML = `<small>CHAIN</small>×${c.n}`; el.className = `chain c${s} on lv${lv}`; anim(el, [{ transform: 'scale(1.4)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], 220); }
    else if (!live && c.shown) { c.shown = 0; el.classList.remove('on'); }
  }
}
const colOfM = (snap, pos) => TYPES[typesOf(snap.team[pos])[0]].color;
function handleEvents(evs) {
  if (!evs || !evs.length) return;
  const b = ui.battle, fx = b.fx, hits = [{}, {}], other = [{}, {}];
  for (const e of evs) if (e.k === 'dmg') {
    if (e.kind !== 'sudden') b.total[1 - e.s] += e.v;
    if (e.kind === 'hit' && e.by !== undefined) { const a = 1 - e.s; hits[a][e.by] = (hits[a][e.by] || 0) + e.v; }
    else other[e.s][e.kind] = (other[e.s][e.kind] || 0) + e.v;
  }
  const potEl = $('pot0');
  let healS = [0, 0], shS = [0, 0];
  // Multicast: all repetitions of one cast arrive in the same step. Group them so each repetition can be shown:
  // up to 3 get their own lunge and number (0.12s apart); more than 3 get 3 quick light lunges and one "×N" number.
  const casts = new Map();
  for (const e of evs) if (e.k === 'cast') { const key = e.s * 10 + e.pos, g = casts.get(key); if (g) g.n++; else casts.set(key, { e, n: 1 }); }
  for (const { e, n: reps } of casts.values()) {
    const el = $(`bm${e.s}${e.pos}`); if (!el) continue;
    const snap = e.s === 0 ? b.me : b.opp, col = colOfM(snap, e.pos);
    let n = 0; if (!e.start) for (let k = 0; k < reps; k++) n = bumpChain(e.s);
    sfx.cast(TYPES[typesOf(snap.team[e.pos])[0]].voice, n);
    const [x1, y1] = rel(el, 0.5, e.s === 0 ? 0.15 : 0.85), amt = hits[e.s][e.pos];
    if (amt) delete hits[e.s][e.pos];
    const [x2, y2] = hpPoint(1 - e.s, 10), max = b.frame.s[1 - e.s].max;
    const one = (k, part, light, tag) => later(b, k, () => {
      if (light) anim(el, [{ transform: 'none' }, { transform: `translateY(${e.s === 0 ? -5 : 5}px)`, offset: 0.4 }, { transform: 'none' }], 140); else lunge(el, e.s);
      if (!part) { fx.ring(...rel(el), col, 8, 40, 0.45); return; }
      const size = part / max;
      fx.beam(x1, y1, x2, y2, col, 2 + Math.min(4, size * 40)); if (!light) fx.sparks(x2, y2, col, 6 + Math.min(18, Math.round(size * 160)), 120 + size * 900);
      if (tag !== null) floatNum(x2 + (k ? (k % 2 ? 14 : -14) : 0), y2 + (e.s === 0 ? 26 : -26), `-${fmt(tag || part)}${reps > 1 && (light || ui.lowfx) ? ` ×${reps}` : ''}`, 'dmg hit ' + (e.s === 0 ? 'mine' : 'theirs'), 15 + Math.min(26, Math.sqrt(tag || part) / Math.sqrt(max) * 70));
      sfx.hit(Math.min(1, size * 6));
    });
    if (reps <= 1 || ui.lowfx) one(0, amt, false, amt || 0);
    else if (reps <= 3) for (let k = 0; k < reps; k++) one(k * 120, amt ? amt / reps : 0, false, amt ? amt / reps : 0);
    else for (let k = 0; k < 3; k++) one(k * 60, amt ? amt / reps : 0, true, k === 2 ? amt : null);
    if (reps > 1) floatNum(x1, y1 - 14, `×${reps}`, 'tag multi', 13);
    if (amt) {
      const size = amt / max;
      if (size > 0.05) shake(3 + Math.min(10, size * 50), size > 0.1 ? 70 : 0);
      if (size > 0.14) fx.flash(col, 0.25, 0.22);
      pulse($('hp' + (1 - e.s)), 'hit'); pulse($('pot' + e.s), 'potbump');
    }
    if (e.trig) floatNum(x1, y1 - 26, 'REACT', 'tag', 11);
  }
  for (const e of evs) {
    if (e.k === 'cast') continue;
if (e.k === 'trig') {
      const el = $(`bm${e.s}${e.pos}`); if (!el) continue;
      const n = bumpChain(e.s); pulse(el, 'trig'); sfx.trig(n);
      const [x, y] = rel(el);
      if (e.from !== undefined && $(`bm${e.s}${e.from}`)) { const [fx1, fy1] = rel($(`bm${e.s}${e.from}`)); fx.link(fx1, fy1, x, y, '#ffcc3d'); }
      fx.ring(x, y, '#ffcc3d', 4, 34, 0.35, 2);
    } else if (e.k === 'heal' && e.v >= 0.5) healS[e.s] += e.v;
    else if (e.k === 'shield' && e.v >= 0.5) shS[e.s] += e.v;
    else if (e.k === 'ko') { const el = $(`bm${e.s}${e.pos}`); if (el) { const [x, y] = rel(el); fx.sparks(x, y, '#ffffff', 18, 220); fx.ring(x, y, '#ff4a5c', 6, 50, 0.5, 3); floatNum(x, y - 8, 'K.O.', 'tag ko', 15); shake(5, 60); sfx.hit(0.7); } }
    else if (e.k === 'revive') { const el = $(`bm${e.s}${e.pos}`); if (el) { fx.ring(...rel(el), '#7dff9a', 8, 60, 0.6, 3); floatNum(...rel(el, 0.5, 0.2), 'BACK!', 'tag', 13); sfx.heal(); } }
    else if (e.k === 'lvl') { const el = $(`bm${e.s}${e.pos}`); if (el) { fx.ring(...rel(el), '#ffcc3d', 6, 54, 0.6, 3); floatNum(...rel(el, 0.5, 0.2), `LV ${e.lvl}`, 'tag', 13); } }
    else if (e.k === 'charge') { const el = $(`bm${e.s}${e.pos}`); if (el) fx.ring(...rel(el), '#8fd8ff', 6, 34, 0.35); }
    else if (e.k === 'trinket') { const t = TRINKET[e.id]; const el = $('hn' + e.s); if (el && t) { floatNum(...rel(el, 0.5, 1.5), t.icon + ' +1', 'tag', 16); sfx.gift(); } }
    else if (e.k === 'evo') {
      const el = $(`bm${e.s}${e.pos}`), snap = e.s === 0 ? b.me : b.opp, m = snap.team[e.pos];
      if (el && m) { const a = el.querySelector('.art'); if (a) a.innerHTML = monImg({ ...m, evo: true }); const [x, y] = rel(el); fx.ring(x, y, '#7dff9a', 6, 60, 0.7, 3); fx.sparks(x, y, '#7dff9a', 16, 200); floatNum(x, y - 10, '🧬 EVOLVED!', 'tag evo', 14); flashOv(el, '#7dff9a', 0.6, 500); sfx.gift(); }
    }
    else if (e.k === 'off') { const el = $(`bm${e.s}${e.pos}`); if (el) { pulse(el, 'slept'); floatNum(...rel(el, 0.5, 0.3), 'OFF', 'tag', 12); } }
    else if (e.k === 'sudden' && !b.sdShown) { b.sdShown = true; banner('SUDDEN DEATH', 'red'); sfx.sudden(); $('riftband').classList.add('sd'); }
  }
  for (let a = 0; a < 2; a++) for (const [pos, amt] of Object.entries(hits[a])) {
    const el = $(`bm${a}${pos}`); const [x2, y2] = hpPoint(1 - a, 10);
    if (el) { const [x1, y1] = rel(el, 0.5, a === 0 ? 0.15 : 0.85); fx.beam(x1, y1, x2, y2, colOfM(a === 0 ? b.me : b.opp, pos), 2); }
    floatNum(x2, y2 + (a === 0 ? 26 : -26), `-${fmt(amt)}`, 'dmg hit ' + (a === 0 ? 'mine' : 'theirs'), 15);
  }
  const DOT = { burn: '#ff9a3d', poison: '#c77dff', sudden: '#bbbbbb' };
  for (let s = 0; s < 2; s++) {
    for (const [k, v] of Object.entries(other[s])) {
      if (v < 0.5) continue;
      const [x, y] = hpPoint(s, 24);
      floatNum(x, y + (s === 1 ? 30 : -30), `-${fmt(v)}`, 'dmg ' + k, 14);
      if (DOT[k]) b.fx.sparks(x, y, DOT[k], 4, 60);
      if (k === 'burn' || k === 'poison') sfx.burn();
      pulse($('hp' + s), 'hit');
    }
    if (healS[s] >= 0.5) { const [x, y] = rel(battleRefs().s[s].bar, 0.5, 0.5); floatNum(x + 40, y + (s === 1 ? 30 : -30), `+${fmt(healS[s])}`, 'heal', 14); sfx.heal(); }
    if (shS[s] >= 0.5) { const [x, y] = rel(battleRefs().s[s].bar, 0.5, 0.5); floatNum(x - 40, y + (s === 1 ? 30 : -30), `+${fmt(shS[s])}`, 'shield', 14); sfx.shield(); }
  }
  if (potEl) { const big = b.total[0]; potEl.style.setProperty('--heat', Math.min(1, big / Math.max(1, b.frame.s[1].max))); }
}
function koSequence(quick) {
  const b = ui.battle, res = b.res, loser = res.winner === 0 ? 1 : 0, ko = res.hp[loser] <= 0, el = $('ko');
  if (el) { el.innerHTML = `<b>${ko ? 'K.O.' : 'TIME'}</b><small>${res.t.toFixed(1)}s</small>`; el.className = 'ko show ' + (res.winner === 0 ? 'win' : 'lose'); $('riftband')?.classList.add('over'); }
  $('hp' + loser)?.classList.add('shatter');
  if (!quick) { b.fx.flash('#fff', 0.35, 0.6); shake(14); }
  if (ko) sfx.ko();
  if (navigator.vibrate && !quick) navigator.vibrate([40, 30, 80]);
  setTimeout(() => { if (ui.battle === b) { res.winner === 0 ? sfx.win() : sfx.lose(); showResult(); } }, quick ? 500 : 1300);
}
function reportHtml() {
  const b = ui.battle, rep = b.res.report, t = b.rtab || 0;
  let top = 1; for (const side of rep) for (const x of side) if (x) top = Math.max(top, x.dmg, x.sup);
  const score = (x) => x.dmg + x.sup * 0.8, rows = rep[t].map((x, i) => ({ x, i })).filter(o => o.x);
  const mvp = rows.reduce((a, o) => (!a || score(o.x) > score(a.x) ? o : a), null), snap = t === 0 ? b.me : b.opp;
  return `<div class="report" id="rep"><div class="rtabs"><button class="${t === 0 ? 'sel' : ''}" data-act="rtab" data-t="0">You</button><button class="${t === 1 ? 'sel' : ''}" data-act="rtab" data-t="1">Opponent</button></div>
    ${rows.map(({ x, i }) => { const m = snap.team[i]; return `<div class="rrow ${mvp && mvp.i === i ? 'mvp' : ''}" style="${typeStyle(m)}"><div class="rart wart">${monImg(m)}</div><div class="rmid"><div class="rname">${esc(nameOf(m))}${mvp && mvp.i === i ? ' <span class="mvptag">MVP</span>' : ''}<span class="rcasts">${x.casts || 0} cast${x.casts === 1 ? '' : 's'}</span></div>
      <div class="rbar dmg"><i style="width:${Math.round(x.dmg / top * 100)}%"></i><span class="num">${x.dmg}</span></div>${x.sup > 0 ? `<div class="rbar sup"><i style="width:${Math.round(x.sup / top * 100)}%"></i><span class="num">${x.sup}</span></div>` : ''}</div></div>`; }).join('')}
    <div class="rkey"><span class="kd">■</span> damage <span class="ks">■</span> support (heals, shields)</div></div>`;
}
function dmgBadges(on) {
  const b = ui.battle; if (!b) return;
  document.querySelectorAll('.dbadge').forEach(x => x.remove()); if (!on) return;
  b.res.report.forEach((side, s) => side.forEach((x, i) => { const el = $(`bm${s}${i}`); if (x && el) el.insertAdjacentHTML('beforeend', `<span class="dbadge num">${x.dmg}</span>`); }));
}
function showResult() {
  const b = ui.battle; b.insp = null; renderInsp();
  const won = b.res.winner === 0, s = b.sum, tie = b.res.hp[0] <= 0 && b.res.hp[1] <= 0, over = run.phase === 'over';
  const rkLine = run.mode === 'ranked' ? (over ? rankChangeLine() : `<div class="rp">${D.RANKS[prof.rank].icon} Ranked · ${rankForecast()}</div>`) : '';
  let head = '';
  if (won && b.rec) { const r = b.rec; head = `<div class="r-ko"><div class="grade g${r.grade}">${r.grade}</div><div class="r-kot"><b>KO in ${r.t.toFixed(1)}s</b><small>${r.best ? (r.prevBest ? `New best! (was ${r.prevBest.toFixed(1)}s)` : 'Your first recorded KO') : `Best ${prof.bestKO.toFixed(1)}s`} · S is under 6s</small></div>${r.best ? '<div class="stamp">NEW BEST</div>' : ''}</div>`; }
  else if (!won) { const left = Math.ceil(b.res.hp[1]), pct = left / b.res.maxHp[1] * 100; head = `<div class="r-close ${pct < 15 ? 'near' : ''}">${pct < 15 ? '<b>SO CLOSE!</b> ' : ''}They had <b>${left} HP</b> left (${Math.max(1, Math.round(pct))}%). Down at ${b.res.t.toFixed(1)}s.</div>`; }
  const got = b.res.out[0].trinkets;
  $('bresult').innerHTML = `<div class="r-box ${won ? 'win' : 'lose'}"><div class="kick">DAY ${b.day} · ${esc(b.opp.name)}</div><div class="r-t">${won ? (tie ? 'TIE · YOU WIN' : 'VICTORY') : 'DEFEAT'}</div>
    ${head}<div class="r-track">${winPips(run.wins)}${lifeHearts(run.lives)}</div>${rkLine}
    ${got.length ? `<div class="sub">Found in battle: ${got.map(id => TRINKET[id].icon).join(' ')}</div>` : ''}
    ${s.notes.length ? `<div class="sub">${esc(s.notes.join(' · '))}</div>` : ''}${s.gold ? `<div class="sub">🪙 +${s.gold} gold</div>` : ''}
    ${reportHtml()}
    <button class="hidebtn" data-act="hideresult">Hide to inspect the battle</button>
    <button class="primary big" data-act="afterbattle">${over ? (run.result === 'champion' ? 'Claim the title 🏆' : 'See run summary') : `Day ${run.day} ${IC.arrow}`}</button></div>`;
  $('bresult').classList.remove('hidden');
}
window.addEventListener('resize', () => { if (ui.battle && ui.battle.fx) { ui.battle.fx.resize(); ui.battle.rects = null; } });
render();
if (ui.screen === 'run' && run && run.phase === 'event') dayIntro();
if (!prof.runs && !load('pocketomon.wild.helpseen')) { store('pocketomon.wild.helpseen', 1); modal(helpHtml()); }
