// Pocketomon · Wildlands UI (region 2), v0.8.6 "Game Boy Color". Taps only select, moving/buying/selling is
// drag-only (plus the Buy/Sell buttons on the tap card). Separate saves, rank and opponents from the Rift.
// The whole game sits inside a GBC body (wild.html): POWER LED, bezel, rainbow label. Press Start 2P everywhere,
// 3px ink borders, white dialogue panels, ▶ cursors, sprites in 3 shades + ink (art.js gbcPixels).
import * as D from './data.js?v=0.8.6';
import * as R from './run.js?v=0.8.6';
import { simulate, previewTeam } from './battle.js?v=0.8.6';
import { monImg } from './art.js?v=0.8.6';
import { isEvo, evoProgress, typesOf } from './abil.js?v=0.8.6';
import { LIBRARY } from './snapdata.js?v=0.8.6';
import { liveTotal, omOf } from './live.js?v=0.8.6';
import { buildSteps, stepText } from './steps.js?v=0.8.6';
import { IC } from '../icons.js?v=0.7.7';
import { sfx, unlock as unlockAudio, setMuted } from '../sfx.js?v=0.7.7';
import { FxLayer } from '../fx.js?v=0.8.6';
import { renderLab, labStatus, onLabChange, resumeLab, leaveLab } from './lab.js?v=0.8.6';

const { MON, TYPES, RULES, TRINKET } = D;
const $app = document.getElementById('app'), $modal = document.getElementById('modal'), $toast = document.getElementById('toast');
const KEY_RUN = 'pocketomon.wild.run.v1', KEY_PROF = 'pocketomon.wild.profile.v1';
const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
try { localStorage.setItem('pocketomon.region', 'wild'); } catch { /* */ }

let run = load(KEY_RUN);
if (run && run.v !== 1) run = null;
let prof = Object.assign({ rank: 0, peakRank: 0, runs: 0, champs: 0, bestWins: 0, speed: 2, seen: '', mute: !!(load('pocketomon.profile.v1') || {}).mute, caught: [], spotted: [], bestKO: null, bmode: 'live' }, load(KEY_PROF) || {});
setMuted(prof.mute);
document.body.classList.toggle('lowfx', !!prof.lowfx);
let ui = { screen: run && run.phase !== 'over' ? 'run' : 'title', sel: null, pending: null, battle: null, dexTier: 1, lowfx: !!prof.lowfx };
const saveRun = () => store(KEY_RUN, run), saveProf = () => store(KEY_PROF, prof);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => (Math.abs(n) >= 100 ? Math.round(n) : Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
const kfmt = (v) => (v >= 100000 ? Math.round(v / 1000) + 'k' : v >= 10000 ? (v / 1000).toFixed(1).replace('.0', '') + 'k' : String(Math.round(v)));
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
const SPLASHES = ['No dimensions. Just animals.', 'Gotta pet \'em all!', 'Ties go to you. Always.', 'Free-range brawls!', 'The duckling never stops growing', 'Please do not lick the frog', 'Right column faces the enemy!', 'Shiny ones are 1 in 33', 'Now in 15-bit colour!', 'Blow on the cartridge'];
let toastT = 0;
function toast(msg) { if (!msg) return; $toast.innerHTML = `<span>▶</span>${esc(msg)}`; $toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('show'), 1900); }

// ---------------------------------------------------------------- Game Boy Color palette
// type fills (15-bit friendly), tier bands (inset ring inside the ink outline)
const GBT = { rock: '#a88848', fire: '#e05030', water: '#3870d8', grass: '#48a848', toxic: '#9050c0', flying: '#58a0e0', bug: '#98b020', brawler: '#c86830', hoarder: '#d8a030', ghost: '#7068c0', dragon: '#d04878', egg: '#c8b888' };
const TIERC = ['#888888', '#b8b8b8', '#58c858', '#4890f8', '#b060f0', '#f8c030', '#f058c8'];
const cardVars = (m) => { const t = typesOf(m); return `--tc:${GBT[t[0]] || '#888'};--tc2:${GBT[t[1] || t[0]] || '#888'};--tr:${TIERC[MON[m.id].tier]}`; };
const HEART = '<svg class="hrt" viewBox="0 0 7 6" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/></svg>';
const LOCK = '<svg class="pxi" viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 4h5v4H2zM3 1h3v1H3zM2 2h1v2H2zM6 2h1v2H6z"/></svg>';
const UNLOCK = '<svg class="pxi" viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 4h5v4H2zM3 1h3v1H3zM2 2h1v2H2zM6 2h1v1H6z"/></svg>';
const SPARK = '<svg class="spk" viewBox="0 0 5 5" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 0h1v2h2v1H3v2H2V3H0V2h2z"/></svg>';
const pips = (l) => (l > 3 ? `<span class="pips lv">L${l}</span>` : `<span class="pips">${[1, 2, 3].map(k => `<i class="${k <= l ? 'on' : ''}"></i>`).join('')}</span>`);
// short names (shop / team cards, max 8 characters) and move names (the tap card's attack line)
const SHORT = { leveret: 'LEVERET', wombat: 'WOMBAT', tadpole: 'TADPOLE', bowerchick: 'CHICK', firefly: 'FIREFLY', grasshopper: 'HOPPER', possumkit: 'P.KIT', vampbat: 'VAMP BAT', raccoon: 'RACCOON', stonefish: 'S.FISH', armadillo: 'DILLO', duckling: 'DUCK', wasp: 'WASP', squirrel: 'SQUIRREL', tortoise: 'TORTOISE', beardragon: 'BEARDIE', firetoad: 'F.TOAD', conesnail: 'SNAIL', redfox: 'RED FOX', scarab: 'SCARAB', mantis: 'MANTIS', blackcat: 'BLK CAT', hamster: 'HAMSTER', baboon: 'BABOON', centipede: 'CENTI', goldfish: 'GOLDFISH', dragonfly: 'D.FLY', zombieant: 'Z.ANT', magpie: 'MAGPIE', waterdragon: 'W.DRAGON', secbird: 'SEC.BIRD', jellyfish: 'JELLY', python: 'PYTHON', fireant: 'F.ANT', rhino: 'RHINO', barnowl: 'BARN OWL', cockroach: 'ROACH', snowmonkey: 'MONKEY', pitviper: 'VIPER', raven: 'RAVEN', komodo: 'KOMODO', hyena: 'HYENA', dartfrog: 'D.FROG', pandacub: 'PANDA', jewelbeetle: 'BEETLE', koala: 'KOALA', pangolin: 'PANGOLIN', gorilla: 'GORILLA', goat: 'GOAT', whale: 'WHALE', hermitcrab: 'H.CRAB', pistolshrimp: 'SHRIMP', eagle: 'EAGLE', elephant: 'ELEPHANT', crocodile: 'CROC', platypus: 'PLATYPUS', cobra: 'COBRA', chameleon: 'CHAMEL.', salamander: 'SALAMA.', grizzly: 'GRIZZLY', hornlizard: 'H.LIZARD', peachick: 'PEACHICK', seadragon: 'S.DRAGON', vulture: 'VULTURE', legegg: 'EGG' };
const SHORT_EVO = { leveret: 'J.RABBIT', tadpole: 'BULLFROG', bowerchick: 'BOWERBRD', possumkit: 'POSSUM', pandacub: 'R.PANDA', peachick: 'PEACOCK' };
const MOVE = { leveret: 'KICK', wombat: 'BUMP', tadpole: 'SPLASH', bowerchick: 'EMBER', firefly: 'GLOW', grasshopper: 'HOP', possumkit: 'NIP', vampbat: 'BITE', raccoon: 'RUMMAGE', stonefish: 'SPINE', armadillo: 'ROLL', duckling: 'PECK', wasp: 'STING', squirrel: 'NUT TOSS', tortoise: 'SHELL', beardragon: 'PUFF', firetoad: 'SPIT', conesnail: 'HARPOON', redfox: 'POUNCE', scarab: 'DUNG BALL', mantis: 'PUNCH', blackcat: 'SWIPE', hamster: 'NIBBLE', baboon: 'HOWL', centipede: 'BITE', goldfish: 'BUBBLE', dragonfly: 'DART', zombieant: 'SPORE', magpie: 'PECK', waterdragon: 'LASH', secbird: 'STOMP', jellyfish: 'ZAP', python: 'SQUEEZE', fireant: 'SWARM', rhino: 'CHARGE', barnowl: 'SCREECH', cockroach: 'SCUTTLE', snowmonkey: 'SNOWBALL', pitviper: 'FANG', raven: 'CAW', komodo: 'MAUL', hyena: 'CACKLE', dartfrog: 'TOXIN', pandacub: 'PAW', jewelbeetle: 'SPARKLE', koala: 'CUDDLE', pangolin: 'CURL', gorilla: 'SMASH', goat: 'HEADBUTT', whale: 'SPOUT', hermitcrab: 'PINCH', pistolshrimp: 'SNAP', eagle: 'TALON', elephant: 'TRUMPET', crocodile: 'CHOMP', platypus: 'SPUR', cobra: 'HOOD', chameleon: 'TONGUE', salamander: 'FLAME', grizzly: 'MAUL', hornlizard: 'SQUIRT', peachick: 'FAN', seadragon: 'DRIFT', vulture: 'SWOOP', legegg: 'WOBBLE' };
const shortOf = (m) => (isEvo(m) && SHORT_EVO[m.id]) || SHORT[m.id] || MON[m.id].name.toUpperCase().slice(0, 8);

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
  const key = JSON.stringify([m.uid, m.id, m.lvl, m.perm, m.shiny, m.evo, run ? run.trinkets.length : 0, run ? run.wins : 0]);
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
// the one main number on a team card: damage first, then shield, heal, burn, poison
const STATS = [['dmg', ''], ['shield', 'SH '], ['heal', '+'], ['burn', 'BRN '], ['poison', 'PSN ']];
const statOrder = (m) => { const c = MON[m.id].cast; return [...STATS.filter(([k]) => c[k] > 0), ...STATS.filter(([k]) => !(c[k] > 0))]; };
function mainStat(m, e) {
  const b = baseOf(m);
  for (const [k, p] of statOrder(m)) if (e[k] > 0.5) { const c = buffCls(b[k] ? e[k] / b[k] : 2); return `<span class="${c} k-${k}">${p}${kfmt(e[k])}</span>${e.multi > 1 ? ` <b class="mx">×${e.multi}</b>` : ''}`; }
  return e.multi > 1 ? `<b class="mx">×${e.multi}</b>` : '<span class="dim">—</span>';
}
// live total ("for each X" animals) for a card where it stands
function liveCtx(zone, i) {
  if (!run) return null;
  const c = { zone, wins: run.wins, ntrink: run.trinkets.length, distinct: new Set(run.trinkets).size, livesLost: run.losses };
  if (zone === 'team') {
    c.team = run.team; c.pos = i; c.om = omOf(run.team, i);
    c.allyPoison = ui.prev ? ui.prev.units.reduce((a, u, p) => a + (u && p !== i && run.team[p] && run.team[p].id !== 'cobra' ? u.poison : 0), 0) : 0;
  }
  return c;
}
function liveOf(m, zone, i) { const c = liveCtx(zone, i); return c ? liveTotal(m, c) : null; }
const liveChip = (lt) => (lt ? `<i class="ltc k-${lt.k}">${esc(lt.txt)}</i>` : '');

// ---------------------------------------------------------------- cards
function card(m, o = {}) {
  const z = o.zone, cls = `card gc ${z}c ${o.sel ? 'sel' : ''} ${o.target ? 'target' : ''}`;
  if (!m) return `<div class="${cls} empty" data-z="${z}" data-i="${o.i}">${o.label ? `<span class="slotno">${o.label}</span>` : ''}</div>`;
  const def = MON[m.id], dex = z === 'dex', unknown = dex && !caught.has(m.id), shop = z === 'shop';
  const lt = dex ? null : liveOf(m, z, o.i);
  const marks = `${m.shiny && !dex ? `<i class="shmark">${SPARK}</i>` : ''}${isEvo(m) ? '<i class="evomark">EVO</i>' : ''}${m.id === 'legegg' && m.hatch ? `<i class="hatchpeek">${monImg(m.hatch)}</i>` : ''}${o.locked ? `<i class="lockmark">${LOCK}</i>` : ''}${liveChip(lt)}`;
  const win = `<div class="gwin">${monImg(m)}${marks}${o.own ? `<i class="own ${o.own === 'MERGE' ? 'merge' : ''}">${o.own}</i>` : ''}</div>`;
  const nm = unknown && !spotted.has(m.id) ? '???' : shortOf(m);
  const base = `${cls} t${def.tier} ${m.shiny ? 'shiny' : ''} ${unknown ? 'unknown' : ''}" data-z="${z}" data-i="${o.i}" style="${cardVars(m)}`;
  if (shop) return `<div class="${base}">${win}<div class="gnm">${nm}</div><div class="gprice ${run && run.gold < o.price ? 'no' : ''}">$${o.price}</div></div>`;
  if (dex) return `<div class="${base}">${win}<div class="gnm">${nm}</div></div>`;
  if (z === 'bench') return `<div class="${base}">${win}${m.lvl > 1 ? pips(m.lvl) : ''}</div>`;
  const e = effOf(m, z, o.i);
  return `<div class="${base}"><div class="ghead"><span>${nm}</span>${pips(m.lvl || 1)}</div>${win}<div class="gstat">${mainStat(m, e)}</div></div>`;
}

// ---------------------------------------------------------------- the tap card (trading-card style)
const BADGE = { dmg: ['HIT', 'hit'], heal: ['HEAL', 'heal'], shield: ['GUARD', 'guard'], burn: ['BURN', 'burn'], poison: ['POISON', 'poison'] };
function attackRows(m, e) {
  const b = baseOf(m), rows = [];
  let first = true;
  for (const [k] of statOrder(m)) {
    if (!(e[k] > 0.5)) continue;
    const c = buffCls(b[k] ? e[k] / b[k] : 2);
    rows.push(`<div class="tc-atk"><span class="badge ${BADGE[k][1]}">${BADGE[k][0]}</span><span class="mv">${first ? MOVE[m.id] || '' : ''}</span>${c && c !== 'nerf' && b[k] ? `<s class="was">${kfmt(b[k])}</s>` : ''}<span class="v ${c}">${kfmt(e[k])}</span>${first && e.multi > 1 ? `<span class="x">×${e.multi}</span>` : ''}</div>`);
    first = false;
  }
  if (!rows.length) rows.push(`<div class="tc-atk"><span class="badge none">—</span><span class="mv">${MOVE[m.id] || ''}</span>${e.multi > 1 ? `<span class="x">×${e.multi}</span>` : '<span class="v dim">0</span>'}</div>`);
  return rows.join('');
}
function permLine(m) {
  const p = m.perm || {}, out = [];
  const L = { dmg: 'Damage', heal: 'Heal', shield: 'Shield', burn: 'Burn', poison: 'Poison', multi: 'Multicast', spd: '% speed', pdmg: '% Damage', pheal: '% Heal', pshield: '% Shield', hpb: 'team HP', sell: 'sell value' };
  for (const [k, v] of Object.entries(p)) if (v && L[k]) out.push(`${v > 0 ? '+' : ''}${fmt(v)}${k.startsWith('p') || k === 'spd' ? '' : ' '}${L[k]}`);
  if ((m.xtypes || []).length) out.push(`type: ${m.xtypes.map(k => TYPES[k].name).join(', ')}`);
  return out.length ? `<div class="tc-earn">EARNED: ${out.join(' · ')}</div>` : '';
}
function mergeNote(m) {
  if (m.id === 'legegg') return 'Eggs don\'t merge. Keep it until it hatches.';
  if (m.id === 'duckling') return `Merge with another level ${m.lvl} Duckling → level ${m.lvl + 1} (+1 Multicast). No cap.`;
  const need = R.copiesNeeded(run, m);
  if (m.lvl === 1) return `Merge ${need} copies → level 2 (numbers ×2).`;
  if (m.lvl === 2) return 'Merge with another level 2 → level 3 (numbers ×3).';
  return m.id === 'mantis' ? 'Max merge level. Wins keep levelling it up.' : 'Max level from merging.';
}
const LIVE_WORD = { dmg: 'DAMAGE', spd: 'SPEED', burn: 'BURN', poison: 'POISON', shield: 'SHIELD' };
function tcard(m, ctx) {
  const def = MON[m.id], lvl = m.lvl || 1, dex = ctx.zone === 'dex', unknown = dex && !ctx.reveal && !caught.has(m.id);
  const e = ctx.eff || (dex ? { ...baseOf({ ...m, lvl: 1 }), multi: def.cast.multi || 1, cd: def.cd } : effOf(m, ctx.zone, ctx.i));
  const lt = dex ? null : (ctx.lt !== undefined ? ctx.lt : liveOf(m, ctx.zone, ctx.i));
  let btns = '', note = '';
  if (ctx.zone === 'shop') {
    const price = R.offerPrice(run, ctx.i);
    const copies = R.owned(run).filter(o => o.m.id === m.id && o.m.lvl === 1).length, need = R.copiesNeeded(run, m);
    if (m.id === 'duckling' && R.owned(run).some(o => o.m.id === 'duckling' && o.m.lvl === m.lvl)) note = `You own a level ${m.lvl} Duckling: buying this merges them!`;
    else if (m.id === 'duckling' && R.owned(run).some(o => o.m.id === 'duckling')) note = `Ducklings only merge with the same level. You need another level ${m.lvl}.`;
    else if (copies >= need - 1) note = `You own ${copies}: buying this merges them into level 2!`;
    else if (copies) note = `You own ${copies}. Get ${need} to merge into level 2.`;
    btns = `<button class="gbtn" data-act="lock">${run.shopLocked ? UNLOCK + ' UNLOCK' : LOCK + ' LOCK'}</button><button class="gbtn gold" data-act="buy" ${run.gold < price ? 'disabled' : ''}>BUY $${price}</button>`;
  } else if ((ctx.zone === 'team' || ctx.zone === 'bench') && !ctx.info) {
    btns = `<button class="gbtn gold" data-act="sell">SELL $${R.sellValue(run, m)}</button>`;
    note = mergeNote(m);
  }
  if (!dex && ctx.zone !== 'battle' && m.id !== 'legegg') btns = `<button class="gbtn" data-act="dexfor" data-id="${m.id}">WILDDEX ▶</button>` + btns;
  if (unknown) note = 'Not caught yet: own one in a run to add it to your Wilddex.';
  const ep = evoProgress(m);
  const egg = m.id === 'legegg' && m.hatch ? `<div class="tc-live egg"><span>HATCHES</span><span>${esc(MON[m.hatch].name.toUpperCase())}${m.hatchDay ? ` · DAY ${m.hatchDay}` : ''}</span></div>` : '';
  const pane = (pm, pe, pv, plt) => {
    const L = pm.lvl || 1, types = typesOf(pm).map(k => TYPES[k].name.toUpperCase()).join(' · ');
    const evo = def.evo ? (isEvo(pm)
      ? `<div class="tc-txt evo">EVOLVED · <b>${esc(def.evo.name.toUpperCase())}</b>: ${kwHtml(tpl(def.evo.text, L))}</div>`
      : `<div class="tc-txt evo dimmed">EVOLVES into <b>${esc(def.evo.name)}</b>${ep && !dex && !pv ? ` (${ep.have}/${ep.need} ${ep.unit})` : ''}: ${kwHtml(tpl(def.evo.text, L))}</div>`) : '';
    const live = plt ? `<div class="tc-live k-${plt.k}"><span>NOW</span><span>${esc(plt.txt)} ${LIVE_WORD[plt.k] || ''} (${esc(plt.why.toUpperCase())})</span></div>` : '';
    return `<article class="tc ${pm.shiny ? 'shiny' : ''} t${def.tier}" data-pv="${pv}" ${pv ? 'hidden' : ''} style="${cardVars(pm)}">
      <div class="tc-h"><span class="tc-n">${unknown && !ctx.reveal && !spotted.has(m.id) ? '???' : esc(nameOf(pm).toUpperCase())}</span>${dex && !pv ? '' : pips(L)}</div>
      <div class="tc-art ${unknown ? 'unknown' : ''}">${monImg(pm)}${pm.shiny ? `<i class="shmark">${SPARK}</i>` : ''}</div>
      <div class="tc-meta"><span>${types} · <b>T${def.tier}</b></span><span>EVERY ${fmt(pe.cd || def.cd)}s${pe.spd ? ` <b class="spd">+${fmt(pe.spd)}%</b>` : ''}</span></div>
      <div class="tc-box">${attackRows(pm, pe)}
        ${def.text || evo ? '<div class="tc-rule"></div>' : ''}${def.text ? `<div class="tc-txt">${kwHtml(tpl(def.text, L))}</div>` : ''}${evo}${live}${pv ? '' : egg}${!pv && !dex ? permLine(m) : ''}</div>
      <div class="tc-foot"><span>${m.id === 'legegg' ? '' : `${SPARK} ${pm.shiny ? 'SHINY' : 'IF SHINY'}: ${esc(D.shinyText(def).toUpperCase())}`}</span><span>$${def.cost}</span></div></article>`;
  };
  const prevE = (pm) => ({ ...baseOf(pm), cd: def.cd - (pm.shiny && def.shiny.k === 'cd' ? 1 : 0), multi: (def.cast.multi || 1) + (def.lvlMulti ? (pm.lvl || 1) - 1 : 0) });
  const tabs = [[dex ? 'LV 1' : 'NOW', m, e, lt]];
  const top = m.id === 'duckling' ? lvl + 2 : m.id === 'legegg' ? 0 : 3;
  for (let L = lvl + 1; L <= top; L++) { const pm = { ...m, lvl: L, perm: {} }; tabs.push([`LV ${L}`, pm, prevE(pm), null]); }
  if (def.evo && !isEvo(m)) { const pm = { ...m, evo: true, perm: {}, lvl: def.evo.when === 'lvl3' ? Math.max(lvl, 3) : lvl }; tabs.push(['EVO', pm, prevE(pm), null]); }
  const showTabs = tabs.length > 1 && !unknown && ctx.zone !== 'battle';
  const panes = (unknown ? tabs.slice(0, 1) : tabs).map(([, pm, pe, plt], k) => pane(pm, pe, k, plt)).join('');
  const close = ctx.close || (ctx.zone === 'battle' ? 'bclose' : ctx.zone === 'dex' ? 'dexclose' : 'deselect');
  return `<div class="tover ${ctx.zone === 'battle' ? 'inbattle' : ''}" id="tover">
    ${showTabs ? `<div class="tabs">${tabs.map(([t], k) => `<button class="${k ? '' : 'sel'}" data-act="pv" data-pv="${k}">${t}</button>`).join('')}</div>` : ''}
    <div class="tc-wrap">${panes}${ctx.extra || ''}${note ? `<div class="gdlg tnote">▶ ${esc(note)}</div>` : ''}</div>
    <div class="tbtns">${btns}<button class="gbtn sq" data-act="${close}" aria-label="Close">×</button></div></div>`;
}
function trinketIcons(list) {
  const counts = {}; for (const t of list) counts[t] = (counts[t] || 0) + 1;
  return Object.entries(counts).map(([t, n]) => `<span class="trk ${TRINKET[t].tier === 0 ? 'junk' : ''}" data-act="trinket" data-id="${t}">${TRINKET[t].icon}${n > 1 ? `<sub>${n}</sub>` : ''}</span>`).join('');
}
const maxL = () => (run ? R.maxLives(run) : RULES.startLives);
function lifeHearts(l) { let h = ''; for (let i = 0; i < maxL(); i++) h += `<i class="${i < l ? 'on' : ''}">${HEART}</i>`; return `<span class="hearts">${h}</span>`; }
function winPips(w) { let h = ''; for (let i = 0; i < RULES.winsToChampion; i++) h += `<i class="${i < w ? 'on' : ''}"></i>`; return `<span class="wpips">${h}</span>`; }
function topbar() {
  const rk = D.RANKS[prof.rank], ids = [...new Set(run.trinkets)], MAXT = 8;
  return `<header class="gpanel gtop">
    <div class="gt-day"><span>DAY ${run.day}${run.mode === 'ranked' ? ` <i class="rk" title="Ranked">${rk.icon}</i>` : ''}</span>${lifeHearts(run.lives)}</div>
    <div class="gt-wins"><small>WINS</small><span>${run.wins}/${RULES.winsToChampion}</span></div>
    <div class="gt-gold">$${run.gold}</div>
    <button class="gbtn sq" data-act="menu" aria-label="Menu">≡</button></header>
    <div class="gstrip"><span class="ib">HP ${ui.prev ? ui.prev.maxHp : D.teamHp(run.day)}</span><span class="trks">${run.trinkets.length ? trinketIcons(run.trinkets.filter(t => ids.indexOf(t) < MAXT)) : '<span class="dim">NO TRINKETS</span>'}${ids.length > MAXT ? `<span class="trk more" data-act="menu">+${ids.length - MAXT}</span>` : ''}</span></div>`;
}
const COLN = ['BACK', 'MID', 'FRONT'];
function teamRows(opts = {}) {
  const tgt = opts.target, isSel = (z, i) => ui.sel && ui.sel.zone === z && ui.sel.i === i;
  const tOk = (m) => tgt && R.validTarget(run, tgt, m);
  return `<div class="glabel"><span>TEAM</span><span>FRONT ▶</span></div>
    <div class="zone team">${run.team.map((m, i) => card(m, { zone: 'team', i, sel: isSel('team', i), label: COLN[i % 3], target: tOk(m) })).join('')}</div>
    <div class="glabel"><span>BENCH</span></div>
    <div class="zone bench" style="--n:${run.bench.length}">${run.bench.map((m, i) => card(m, { zone: 'bench', i, sel: isSel('bench', i), target: tOk(m) })).join('')}</div>`;
}

// ---------------------------------------------------------------- screens
function computePreview() { ui.prev = run && run.team && run.phase !== 'over' ? R.teamPreview(run) : null; }
function setScreen(s) { $app.dataset.scr = s; }
function render() {
  computePreview();
  if (ui.battle) return;
  if (ui.screen !== 'lab') leaveLab();
  drawPill();
  if (ui.screen === 'dex') return renderDex();
  if (ui.screen === 'lab') { setScreen('lab'); return renderLab($app, () => { ui.screen = 'title'; render(); }, { openCard: showLabCard }); }
  if (ui.screen === 'title' || !run) return renderTitle();
  if (run.phase === 'over') return renderOver();
  discover();
  if (run.phase === 'event') { if (R.ensurePassable(run)) saveRun(); renderEvent(); return playCelebrations(); }
  renderShop(); playCelebrations();
}
function showLabCard(id) {
  document.getElementById('tover')?.remove(); if (!id || !MON[id]) return;
  $app.insertAdjacentHTML('beforeend', tcard({ id, lvl: 1, perm: {}, xtypes: [] }, { zone: 'dex', close: 'labcardclose', reveal: true }));
  sfx.select();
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
  const cols = ['#f8c030', '#e05030', '#48a848', '#3870d8', '#b060f0', '#f8f8f8']; let h = '';
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 110 + Math.random() * 150; h += `<i class="conf" style="--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d - 40)}px;--r:${Math.round(Math.random() * 4) * 90}deg;background:${cols[i % cols.length]};animation-delay:${Math.round(Math.random() * 120)}ms"></i>`; }
  return h;
}
function showCelebration(item, done) {
  const el = document.createElement('div'); el.className = 'celebrate'; let dur = 1500;
  const owned = (id) => (R.owned(run).find(o => o.m.id === id) || {}).m || { id, lvl: 1 };
  if (item.k === 'merge' || item.k === 'evo' || item.k === 'shiny' || item.k === 'hatch') {
    const m = owned(item.id), def = MON[item.id];
    const title = item.k === 'evo' ? 'EVOLVED!' : item.k === 'shiny' ? 'SHINY!' : item.k === 'hatch' ? 'HATCHED!' : `LEVEL ${item.lvl}${item.lvl >= 3 ? '!!' : '!'}`;
    const sub = item.k === 'evo' ? `${esc(def.name.toUpperCase())} ▶ ${esc(def.evo.name.toUpperCase())}` : `${esc(nameOf(m).toUpperCase())}`;
    el.innerHTML = `<div class="cel-box merge l${Math.min(3, item.lvl || 3)}" style="${cardVars(m)}"><div class="burst"></div>${confetti(item.k === 'merge' && item.lvl < 3 ? 24 : 40)}
      <div class="cel-art ${m.shiny ? 'shiny' : ''}">${monImg(m)}</div><div class="cel-title">${title}</div><div class="gdlg cel-sub">${sub}${item.k === 'merge' ? ` ${pips(item.lvl)}` : ''}
      ${item.k === 'evo' ? `<div class="cel-desc">${kwHtml(tpl(def.evo.text, m.lvl || 1)).replace(/<[^>]+>/g, '')}</div>` : ''}</div></div>`;
    dur = item.k === 'merge' && item.lvl < 3 ? 1500 : 2200; sfx.merge(item.k === 'merge' ? Math.min(3, item.lvl) : 3);
    if (navigator.vibrate) navigator.vibrate(item.k === 'merge' && item.lvl < 3 ? 30 : [30, 40, 60]);
  } else if (item.k === 'gift') {
    const t = TRINKET[item.id];
    el.innerHTML = `<div class="cel-box gift"><div class="giftbox">${IC.gift}</div><div class="gift-open">${confetti(18)}<div class="cel-ticon">${t.icon}</div><div class="gdlg cel-sub"><b>${esc(t.name.toUpperCase())}</b> <span class="ttier t${t.tier}">${D.TIER_NAMES[t.tier].toUpperCase()}</span><div class="cel-desc">${esc(t.desc)}</div></div></div></div>`;
    dur = 2000; sfx.gift();
  } else {
    const counts = {}; for (const id of item.ids) counts[id] = (counts[id] || 0) + 1;
    el.innerHTML = `<div class="cel-box gift junkgift"><div class="giftbox small">${IC.gift}</div><div class="gift-open"><div class="cel-ticon">${Object.keys(counts).map(id => TRINKET[id].icon + (counts[id] > 1 ? `<sub>×${counts[id]}</sub>` : '')).join(' ')}</div>
      <div class="gdlg cel-sub"><b>JUNK ×${item.ids.length}</b><div class="cel-desc">No effect, but every one counts as a trinket!</div></div></div></div>`;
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
  el.innerHTML = `<div class="di-box"><div class="di-k">${run.mode === 'ranked' ? 'RANKED RUN' : 'WILDLANDS RUN'}</div>
    <div class="di-day"><small>DAY</small>${run.day}</div><div class="di-track">${winPips(run.wins)}</div><div class="di-lives">${lifeHearts(run.lives)}</div>
    <div class="gdlg di-s">▶ ${left} WIN${left === 1 ? '' : 'S'} TO CHAMPION<br>TEAM HP ${D.teamHp(run.day)} · SHOP T${R.shopRank(run)}<br>${R.isEventDay(run.day) ? 'EVENT TODAY!' : `NEXT EVENT: DAY ${run.day + (4 - ((run.day - 1) % 4))}`}</div></div>`;
  document.body.appendChild(el); sfx.day();
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.addEventListener('click', close); setTimeout(close, 1600);
}

// ---------------------------------------------------------------- title
let splashI = Math.floor(Math.random() * SPLASHES.length);
const HERO = D.MONS.map(m => m.id).sort(() => Math.random() - 0.5).slice(0, 5);
function renderTitle() {
  setScreen('title');
  const rk = D.RANKS[prof.rank], canContinue = run && run.phase !== 'over', seenNew = prof.seen === D.VERSION;
  const items = [];
  if (canContinue) items.push(['continue', 'CONTINUE', `DAY ${run.day}`]);
  items.push(['new', 'NEW RUN', '', 'normal'], ['new', 'RANKED', `${rk.icon} ${rk.name.toUpperCase()}`, 'ranked'], ['dex', 'WILDDEX', `${caught.size}/${D.MONS.length}`], ['help', 'HOW TO PLAY', ''], ['news', 'WHAT\'S NEW', seenNew ? '' : '<i class="newdot">NEW</i>'], ['options', 'OPTIONS', '']);
  const sizes = [60, 52, 68, 60, 46], lifts = [0, 0, 12, 0, 22];
  $app.innerHTML = `<div class="title">
    <div class="logo"><div class="l1">POCKETO</div><div class="l2">MON</div><div class="wbadge">WILDLANDS</div></div>
    <div class="splash" data-act="splash">${esc(SPLASHES[splashI % SPLASHES.length])}</div>
    <div class="hero">${HERO.map((id, i) => `<span class="hm" style="--s:${sizes[i]}px;--l:${lifts[i]}px;--d:${(i * 0.17).toFixed(2)}s">${monImg(id)}</span>`).join('')}</div>
    <nav class="gdlg gmenu">${items.map(([act, label, side, mode], k) => `<button class="mi ${k ? '' : 'cur'}" data-act="${act}" ${mode ? `data-mode="${mode}"` : ''}><span class="cr">▶</span><span>${label}</span><span class="side">${side}</span></button>`).join('')}</nav>
    <div class="t-stats"><span>BEST KO ${prof.bestKO ? prof.bestKO.toFixed(1) + 's' : '—'}</span><span>TITLES ${prof.champs}</span></div>
    <div class="t-foot"><span>v${D.VERSION}</span><a class="toRift" href="./?rift=1" data-act="toRift">RIFT ▶</a><button class="lablink" data-act="lab">LAB</button></div></div>`;
}
function renderEvent() {
  setScreen('event');
  const ev = run.event, pend = ui.pending !== null ? ev.choices[ui.pending] : null;
  const isSel = ui.sel, selM = isSel && (isSel.zone === 'team' ? run.team : run.bench)[isSel.i];
  $app.innerHTML = `${topbar()}<main class="fit gevent">
    <div class="gdlg evhead"><div class="kick">${ev.trainer ? 'BEFORE YOU SET OUT' : ev.comeback ? 'LAST LIFE · PICK ONE' : `DAY ${run.day} EVENT · PICK ONE`}</div><h2>${esc(ev.title.toUpperCase())}</h2>
    ${pend ? `<div class="pick">▶ Tap a glowing animal for <b>${esc(pend.title)}</b> <button class="gbtn small" data-act="cancelpick">CANCEL</button></div>` : ''}</div>
    <div class="choices ${ev.trainer ? 'big' : ''}">${ev.choices.map((c, i) => {
      const blocked = R.choiceBlocked(run, c), mon = c.id && MON[c.id] && (c.kind === 'wild' || c.kind === 'egg');
      return `<button class="choice ${ui.pending === i ? 'sel' : ''}" data-act="choose" data-i="${i}" ${blocked ? 'disabled' : ''} ${mon ? `style="${cardVars({ id: c.id })}"` : ''}>
        <span class="c-num">${ROMAN[i + 1]}</span>${mon && c.kind === 'wild' ? `<span class="c-mon">${monImg(c.id)}</span>` : `<span class="c-ic">${c.icon}</span>`}
        <span class="c-body"><span class="c-t">${esc(c.title.toUpperCase())}</span><span class="c-d">${esc(c.desc)}</span>${blocked ? `<span class="c-x">${blocked}</span>` : ''}</span></button>`;
    }).join('')}</div>
    ${run.trainers.length ? `<div class="evteam">${teamRows({ target: pend && pend.needsTarget ? pend : null })}</div>`
      : `<div class="gdlg evintro"><p>▶ 64 animals, one 3×2 grid. The right column faces the enemy.</p><p>Buy animals, merge copies, and fight one 30 second battle a day. Win ${RULES.winsToChampion} before you run out of lives.</p><p class="dim">Your trainer's perk lasts the whole run.</p></div>`}
  </main>${selM && !pend ? tcard(selM, { zone: isSel.zone, i: isSel.i, info: true }) : ''}${giftPanel()}`;
}
function giftPanel() {
  const q = R.currentGift(run); if (!q) return '';
  saveRun();
  if (q.kind === 'trainer') return `<div class="popup"><div class="gdlg tpick"><div class="kick">TRAINER'S WHISTLE</div><h2>PICK ANOTHER TRAINER</h2><div class="sub">You keep their perk too.</div>
    <div class="choices">${q.options.map(id => { const t = D.TRAINER[id]; return `<button class="choice" data-act="pickgift" data-id="${id}"><span class="c-ic">${t.face}</span><span class="c-body"><span class="c-t">${esc(t.name.toUpperCase())}</span><span class="c-d">${esc(t.perk)}</span></span></button>`; }).join('')}</div></div></div>`;
  return `<div class="popup"><div class="gdlg tpick"><div class="kick">${q.why === 'merge' ? `MERGE BONUS · TIER ${q.tier} TRINKET` : q.why === 'comeback' ? 'SECOND WIND · TIER 4 TRINKET' : 'GIFT'}</div><h2>${q.greedy ? 'TAKE THEM ALL!' : 'PICK A TRINKET'}</h2>
    <div class="sub">Trinkets last the whole run.${run.giftQueue.length > 1 ? ` (${run.giftQueue.length - 1} more after this)` : ''}</div>
    <div class="choices">${q.options.map(id => { const t = TRINKET[id]; return `<button class="choice" data-act="pickgift" data-id="${id}">
      <span class="c-ic">${t.icon}</span><span class="c-body"><span class="c-t">${esc(t.name.toUpperCase())} <span class="ttier t${t.tier}">${D.TIER_NAMES[t.tier].toUpperCase()}</span>${t.unique ? ' <span class="uniq">UNIQUE</span>' : ''}</span><span class="c-d">${esc(t.desc)}</span></span></button>`; }).join('')}</div></div></div>`;
}
function renderShop() {
  setScreen('shop');
  const sel = ui.sel; let selM = null, ctx = null;
  if (sel) {
    if (sel.zone === 'shop') { const o = run.shop[sel.i]; if (o && o.mon) { selM = R.offerInst(run, sel.i); ctx = { zone: 'shop', i: sel.i, locked: o.locked }; } }
    else { selM = (sel.zone === 'team' ? run.team : run.bench)[sel.i]; if (selM) ctx = { zone: sel.zone, i: sel.i }; }
    if (!selM) ui.sel = null;
  }
  const rc = R.rerollCostNow(run), freeR = run.freeRerolls + run.rerollBank;
  const gp = giftPanel();
  const ownTag = (m) => {
    if (m.id === 'duckling') return R.owned(run).some(o => o.m.id === 'duckling' && o.m.lvl === m.lvl) ? 'MERGE' : '';
    const n = R.owned(run).filter(x => x.m.id === m.id && x.m.lvl === 1).length;
    return n ? (n >= R.copiesNeeded(run, m) - 1 ? 'MERGE' : `×${n}`) : '';
  };
  const n = run.shop.length;
  const talk = [`${R.shopOdds(run).map((v, i) => v ? `T${i + 1} ${v}%` : '').filter(Boolean).join(' · ')}${run.sale ? ' · SALE -5' : ''}`];
  if (run.pend.fly.length) talk.push(`🪶 next Flying +${run.pend.fly.reduce((a, f) => a + f.v, 0)} Multicast`);
  if (run.pend.toxic.length) talk.push('☠️ next animal becomes Toxic');
  if (run.onlyTier) talk.push(`🧪 tier ${run.onlyTier.tier} only (${run.onlyTier.left} more)`);
  talk.push('Tap an animal for its card. Drag to buy, move or sell.');
  $app.innerHTML = `${topbar()}<main class="fit gshop">
    <div class="glabel"><span>SHOP</span><span>TIER ${R.shopRank(run)}${run.shopLocked ? ' · LOCKED' : ''}</span></div>
    <div class="zone shop" style="--c:${n}">${run.shop.map((o, i) => o.mon ? card(R.offerInst(run, i), {
      zone: 'shop', i, price: R.offerPrice(run, i), locked: o.locked, sel: sel && sel.zone === 'shop' && sel.i === i, own: ownTag(o.mon),
    }) : '<div class="card gc sold">SOLD</div>').join('')}</div>
    ${teamRows()}
    <div class="gdlg talk">${talk.map((t, k) => `<div class="${k ? '' : 'odds'}">${k ? '' : '▶ '}${esc(t)}</div>`).join('')}</div>
  </main>${gp}
  ${selM ? tcard(selM, ctx) : ''}
  <footer class="gact" id="actionbar">
    <button class="gbtn sq ${run.shopLocked ? 'on' : ''}" data-act="lock" aria-label="${run.shopLocked ? 'Unlock shop' : 'Lock shop'}">${run.shopLocked ? LOCK : UNLOCK}</button>
    ${run.shopLocked ? '<button class="gbtn gold grow" data-act="reroll">UNLOCK</button>'
      : `<button class="gbtn gold grow" data-act="reroll" ${run.gold < rc ? 'disabled' : ''}>${rc ? `REROLL $${rc}` : `FREE ×${freeR}`}</button>`}
    <button class="gbtn red grow2" data-act="battle" ${gp ? 'disabled' : ''}>BATTLE ▶</button>
  </footer>`;
}
// run end: trainer, 10 trophy slots, final team with damage totals, trinkets
function renderOver() {
  setScreen('over');
  const champ = run.result === 'champion';
  const wins = run.history.filter(h => h.won && h.t), best = wins.length ? Math.min(...wins.map(h => h.t)) : null;
  const tr = run.trainers.map(id => D.TRAINER[id]);
  let trophies = ''; for (let i = 0; i < RULES.winsToChampion; i++) trophies += `<i class="${i < run.wins ? 'on' : ''}">★</i>`;
  $app.innerHTML = `<main class="scroll over">
    <div class="gdlg ovh ${champ ? 'champ' : ''}"><div class="kick">${run.mode === 'ranked' ? 'RANKED' : 'WILDLANDS'} RUN · DAY ${run.day}</div>
      <div class="ov-t">${champ ? 'CHAMPION!' : 'RUN OVER'}</div>${rankChangeLine()}
      <div class="trophies">${trophies}</div>
      <div class="ov-tr">${tr.map(t => `<span>${t.face} ${esc(t.name.toUpperCase())}</span>`).join('')}</div></div>
    <div class="ov-team">${run.team.map(m => m ? `<div class="card gc teamc ${m.shiny ? 'shiny' : ''}" style="${cardVars(m)}"><div class="ghead"><span>${shortOf(m)}</span>${pips(m.lvl)}</div><div class="gwin">${monImg(m)}</div><div class="gstat">${kfmt(run.dmgTotal[m.uid] || 0)}</div></div>` : '<div class="card gc teamc empty"></div>').join('')}</div>
    <div class="gdlg ov-stats"><div><b>${run.wins}</b><small>WINS</small></div><div><b>${run.losses}</b><small>LOSSES</small></div><div><b>${best ? best.toFixed(1) + 's' : '—'}</b><small>BEST KO</small></div><div><b>${run.trinkets.length}</b><small>TRINKETS</small></div></div>
    <div class="gdlg"><div class="kick">EVERY BATTLE</div><div class="hist">${run.history.map(h => `<div class="h ${h.won ? 'w' : 'l'}"><small>D${h.day}</small><b>${h.won ? 'W' : 'L'}</b><span>${h.t ? h.t.toFixed(1) : ''}</span></div>`).join('')}</div>
      <div class="ov-trk">${run.trinkets.length ? trinketIcons(run.trinkets) : '<span class="dim">NO TRINKETS</span>'}</div></div>
    <div class="ovbtns"><button class="gbtn red" data-act="new" data-mode="${run.mode}">NEW RUN ▶</button><button class="gbtn" data-act="title">MAIN MENU</button></div>
  </main>`;
}
function renderDex() {
  setScreen('dex');
  const t = ui.dexTier, list = D.MONS.filter(m => m.tier === t), s = ui.dexSel ? MON[ui.dexSel] : null;
  $app.innerHTML = `<header class="gpanel gtop dexh"><div class="gt-day"><span>WILDDEX</span><small>${caught.size} CAUGHT · ${spotted.size} SEEN · ${D.MONS.length}</small></div><button class="gbtn sq" data-act="dexback" aria-label="Close">×</button></header>
  <main class="scroll dex">
    <div class="dextabs">${[1, 2, 3, 4, 5].map(k => `<button class="${k === t ? 'sel' : ''}" style="--tr:${TIERC[k]}" data-act="dextier" data-t="${k}">T${k}<small>${D.TIER_NAMES[k].toUpperCase()}</small></button>`).join('')}</div>
    <div class="row5">${list.map(m => card({ id: m.id, lvl: 0, xtypes: [] }, { zone: 'dex', i: m.id, sel: ui.dexSel === m.id })).join('')}</div>
    <div class="gdlg hint">▶ Tap an animal. Dark ones aren't caught yet: own one in a run to reveal it. Numbers are shown at level 1.</div>
  </main>${s ? tcard({ id: s.id, lvl: 1, perm: {}, xtypes: [] }, { zone: 'dex' }) : ''}`;
}

// ---------------------------------------------------------------- modals
function modal(html, own) { $modal.innerHTML = `<div class="m-box gdlg">${html}${own ? '' : '<div class="btns"><button class="gbtn" data-act="closemodal">OK ▶</button></div>'}</div>`; $modal.classList.remove('hidden'); }
function closeModal() { $modal.classList.add('hidden'); $modal.innerHTML = ''; }
function helpHtml() {
  return `<div class="kick">FIELD GUIDE</div><h2>HOW TO PLAY</h2>
  <p>Each <b>day</b>: pick 1 of 3 <b>events</b> (the very first one is your <b>trainer</b>), shop for animals, then fight <b>one 30 second battle</b> against another trainer's team from the same day. Events happen on day 1 and then every 4 days. Win ${RULES.winsToChampion} battles to become Champion; lose all your lives and the run ends.</p>
  <p><b>The grid</b>: your team is 3 columns × 2 rows. The <b>right column is the front</b> and faces the enemy. "In front" is the slot to the right, "behind" the slot to the left, "above/below" the other row. "Adjacent" means left, right, above or below. The <b>top middle</b> slot is special for some trinkets.</p>
  <p><b>Battles</b> are automatic. Each animal casts when its cooldown fills: Damage hits the enemy team's shared HP, Heal and Shield help yours. <b>Burn</b> deals its stacks every 0.5s and fades by 1. <b>Poison</b> deals its stacks every second and never fades. Shield blocks everything first. After 30s, <b>sudden death</b> drains both teams. Ties go to you.</p>
  <p><b>LIVE or STEP</b>: watch a battle play out, or switch to STEP and tap NEXT for one action at a time (hold NEXT to fast-forward). ★ marks the big moments; the result screen lists them and can replay the battle.</p>
  <p><b>Merging</b>: 3 copies → level 2, two level 2s → level 3. Every level adds +100% to its numbers (×2, ×3). Merging gives a trinket of that animal's tier (pick 1 of 3), but <b>one action never gives more than one</b>. The <b>Duckling</b> merges with a copy of its own level (no cap) and gains +1 Multicast per level instead of bigger numbers; Rhinoceros and Firefly also gain Multicast. Selling gives back half of what the animal's level is worth.</p>
  <p><b>Live totals</b>: animals that grow "for each" win, trinket or ally show their current total in a gold box on their card.</p>
  <p><b>Events</b>: day 5 brings one of three special events (a shiny Polish, a Legendary Egg, or an Old Trainer). Days 9, 13, 17... offer a mystery top-tier animal, a trinket pick, or gold. Lose 4 times and a <b>comeback</b> event appears.</p>
  <p><b>Evolution</b>: a few animals evolve when they meet a goal. They keep their level and stats and gain a new ability. Goals met during a battle evolve them right there.</p>
  <p><b>Shiny</b> animals (3% of offers) have a rainbow sheen: +25% numbers, 1s faster, or a unique twist.</p>
  <p><b>Tap</b> any animal for its card (× to close). <b>Drag</b> shop animals onto your team or bench to buy, drag your animals to swap them, or onto the bottom bar to sell.</p>
  <p><b>Shop odds</b> climb every day: tier 3 from day 4, tier 4 from day 7, tier 5 from day 10.</p>
  <p><b>Ranked</b>: 6+ wins rank up, 5 holds, under 5 rank down. Ranks: ${D.RANKS.map(r => r.icon + ' ' + r.name).join(' → ')}.</p>
  <h3>TYPES</h3><p>${D.TYPE_KEYS.map(k => `<span class="tdot" style="--tc:${GBT[k]}"></span>${TYPES[k].name}`).join(' · ')}</p>
  <h3>KEYWORDS</h3>${['Burn', 'Poison', 'Multicast', 'Charge', 'Knock Out', 'Ongoing', 'Battle Start', 'On Cast', 'On Victory', 'On Bought', 'Junk'].map(k => `<p><b class="kw" data-act="kw" data-k="${k}">${k}</b>: ${esc(D.KEYWORDS[k])}</p>`).join('')}
  <p class="dim">The Rift (multiverse) region is still there: RIFT ▶ on the title screen.</p>`;
}
function newsHtml() { return `<div class="kick">CHANGELOG</div><h2>WHAT'S NEW</h2>${D.CHANGELOG.map(c => `<h3>v${c.v} · ${c.date}</h3><ul>${c.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`).join('')}`; }
const mi = (act, label, side = '', cls = '') => `<button class="mi ${cls}" data-act="${act}"><span class="cr">▶</span><span>${label}</span><span class="side">${side}</span></button>`;
function optionsHtml() {
  return `<div class="kick">OPTIONS</div><h2>OPTIONS</h2><div class="gmenu">${mi('mute', 'SOUND', prof.mute ? 'OFF' : 'ON')}${mi('fxmode', 'EFFECTS', ui.lowfx ? 'LIGHT' : 'FULL')}${mi('bmodeopt', 'BATTLES', prof.bmode === 'step' ? 'STEP' : 'LIVE')}</div>`;
}
function menuHtml() {
  return `<div class="kick">DAY ${run.day} · ${run.mode.toUpperCase()}</div><h2>MENU</h2><div class="gmenu">
    ${mi('help', 'HOW TO PLAY')}${mi('dex', 'WILDDEX')}${mi('mute', 'SOUND', prof.mute ? 'OFF' : 'ON')}${mi('fxmode', 'EFFECTS', ui.lowfx ? 'LIGHT' : 'FULL')}${mi('bmodeopt', 'BATTLES', prof.bmode === 'step' ? 'STEP' : 'LIVE')}
    ${mi('title', 'TITLE SCREEN', 'SAVED')}${mi('abandon', 'ABANDON RUN', '', 'danger')}</div>
    <h3>TRINKETS</h3>${run.trinkets.length ? [...new Set(run.trinkets)].map(t => { const n = run.trinkets.filter(x => x === t).length, T = TRINKET[t]; return `<p>${T.icon} <b>${esc(T.name)}</b>${n > 1 ? ` ×${n}` : ''} <span class="ttier t${T.tier}">${D.TIER_NAMES[T.tier].toUpperCase()}</span>: ${esc(T.desc)}</p>`; }).join('') : '<p class="dim">None yet.</p>'}
    ${run.trainers.length ? `<h3>TRAINER${run.trainers.length > 1 ? 'S' : ''}</h3>${run.trainers.map(id => `<p>${D.TRAINER[id].face} <b>${D.TRAINER[id].name}</b>: ${D.TRAINER[id].perk}</p>`).join('')}` : ''}`;
}

// ---------------------------------------------------------------- actions
function startRun(mode) { run = R.newRun(mode); ui = { ...ui, screen: 'run', sel: null, pending: null }; saveRun(); closeModal(); render(); dayIntro(); }
function tapSlot(zone, i) {
  if (zone === 'dex') { ui.dexSel = ui.dexSel === i ? null : i; sfx.select(); return render(); }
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
  labcardclose() { document.getElementById('tover')?.remove(); },
  fxmode() { setLowFx(!ui.lowfx); sfx.tap(); refreshModal(); },
  options() { modal(optionsHtml()); },
  bmodeopt() { prof.bmode = prof.bmode === 'step' ? 'live' : 'step'; saveProf(); sfx.tap(); refreshModal(); },
  pv(a) { // level / evolution preview tabs on the tap card
    const box = a.closest('.tover'); if (!box) return;
    box.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('sel', x === a));
    box.querySelectorAll('.tc[data-pv]').forEach(x => { x.hidden = x.dataset.pv !== a.dataset.pv; });
    sfx.tap();
  },
  continue() { ui.screen = 'run'; render(); },
  toRift() { try { localStorage.setItem('pocketomon.region', 'rift'); } catch { /* */ } location.href = './?rift=1'; },
  splash() { splashI++; const el = document.querySelector('.splash'); if (el) el.textContent = SPLASHES[splashI % SPLASHES.length]; sfx.tap(); },
  mute() { prof.mute = !prof.mute; saveProf(); setMuted(prof.mute); if (!prof.mute) { unlockAudio(); sfx.coin(); } refreshModal(); },
  deselect() { ui.sel = null; render(); },
  pickgift(el) { const res = R.chooseGift(run, el.dataset.id); toast(res.msg); saveRun(); sfx.gift(); render(); },
  new(el) {
    const mode = el.dataset.mode;
    if (run && run.phase !== 'over') { modal(`<h2>START OVER?</h2><p>Your current ${run.mode} run (day ${run.day}, ${run.wins} wins) will end${run.mode === 'ranked' ? ' and count for your rank' : ''}.</p><div class="btns"><button class="gbtn" data-act="closemodal">NO</button><button class="gbtn red" data-act="confirmnew" data-mode="${mode}">YES ▶</button></div>`, true); return; }
    startRun(mode);
  },
  confirmnew(el) { if (run && run.phase !== 'over') { run.phase = 'over'; run.result = 'out'; finishRunStats(); } startRun(el.dataset.mode); },
  title() { closeModal(); ui.screen = 'title'; ui.sel = null; render(); },
  dex() { closeModal(); ui.dexBack = ui.screen === 'run' ? 'run' : 'title'; ui.dexSel = null; ui.screen = 'dex'; render(); },
  dexfor(el) { const id = el.dataset.id; ui.dexBack = ui.screen === 'run' ? 'run' : 'title'; ui.sel = null; ui.screen = 'dex'; ui.dexTier = MON[id].tier; ui.dexSel = id; render(); },
  dexclose() { ui.dexSel = null; render(); },
  dexback() { ui.screen = ui.dexBack || 'title'; ui.dexSel = null; render(); },
  dextier(el) { ui.dexTier = Number(el.dataset.t); ui.dexSel = null; sfx.tap(); render(); },
  help() { modal(helpHtml()); },
  news() { prof.seen = D.VERSION; saveProf(); modal(newsHtml()); },
  menu() { modal(menuHtml()); },
  closemodal() { closeModal(); if (ui.screen === 'title') render(); },
  trinket(el) { const t = TRINKET[el.dataset.id]; toast(`${t.icon} ${t.name} (${D.TIER_NAMES[t.tier]}): ${t.desc}`); },
  abandon() { modal(`<h2>ABANDON RUN?</h2><p>This ends the run now.${run.mode === 'ranked' ? ` Ranked: your ${run.wins} wins count for your rank.` : ''}</p><div class="btns"><button class="gbtn" data-act="closemodal">NO</button><button class="gbtn red" data-act="confirmabandon">ABANDON</button></div>`, true); },
  confirmabandon() { run.phase = 'over'; run.result = 'out'; finishRunStats(); saveRun(); closeModal(); render(); },
  choose(el) {
    const i = Number(el.dataset.i), c = run.event.choices[i];
    if (c.needsTarget) { ui.pending = ui.pending === i ? null : i; sfx.select(); return render(); }
    const res = R.chooseEvent(run, i); if (!res.ok) return toast(res.msg);
    ui.pending = null; saveRun(); toast(res.msg); if (c.kind === 'gold') sfx.coin(); else sfx.buy(); render();
  },
  cancelpick() { ui.pending = null; render(); },
  buy() { const res = R.buy(run, ui.sel.i); toast(res.msg); if (res.ok) { ui.sel = null; saveRun(); sfx.buy(); } render(); },
  lock() { R.toggleLock(run); saveRun(); sfx.tap(); toast(run.shopLocked ? 'Shop locked: it carries over to tomorrow' : 'Shop unlocked'); render(); },
  sell() { const res = R.sell(run, ui.sel.zone, ui.sel.i); toast(res.msg); ui.sel = null; saveRun(); sfx.sell(); render(); },
  reroll() { const res = R.reroll(run); if (!res.ok) return toast(res.msg); if (res.unlocked) { saveRun(); sfx.tap(); toast('Shop unlocked. Tap again to reroll.'); return render(); } if (ui.sel && ui.sel.zone === 'shop') ui.sel = null; saveRun(); sfx.reroll(); render(); document.querySelectorAll('.zone.shop .card').forEach((c, i) => { c.style.animationDelay = (i * 45) + 'ms'; c.classList.add('flip'); }); },
  battle() {
    if (!run.team.some(Boolean)) return toast('Put at least one animal on your team!');
    if (R.currentGift(run)) return toast('Pick your gift first!');
    const empty = run.team.filter(x => !x).length, benched = run.bench.filter(Boolean).length, warn = [];
    if (empty && benched) warn.push(`${empty} empty team slot${empty > 1 ? 's' : ''} while ${benched} animal${benched > 1 ? 's wait' : ' waits'} on the bench`);
    else if (empty) warn.push(`${empty} empty team slot${empty > 1 ? 's' : ''}`);
    if (run.gold >= 10) warn.push(`${run.gold} gold unspent (it carries over)`);
    modal(`<div class="kick">DAY ${run.day}</div><h2>READY TO BATTLE?</h2><p class="pw">POWER ${R.runPower(run)}</p>
      ${warn.length ? `<ul>${warn.map(w => `<li>${w}</li>`).join('')}</ul>` : '<p class="dim">Team looks complete.</p>'}
      <div class="btns"><button class="gbtn" data-act="closemodal">NOT YET</button><button class="gbtn red" data-act="gobattle">FIGHT! ▶</button></div>`, true);
  },
  gobattle() { closeModal(); startBattle(); },
  speed2() { prof.speed = prof.speed === 2 ? 1 : 2; saveProf(); if (ui.battle) { ui.battle.speed = prof.speed; markCtl(); } },
  pause() { const b = ui.battle; if (!b || b.done) return; b.paused = !b.paused; markCtl(); },
  bmode(el) { setBattleMode(el.dataset.m); },
  kw(el) { kwPop(el); },
  rtab(el) { if (ui.battle) { ui.battle.rtab = Number(el.dataset.t); $('rep').outerHTML = reportHtml(); } },
  hideresult() { $('ko')?.classList.remove('show'); $('bresult').classList.add('hidden'); $('bshow').classList.remove('hidden'); dmgBadges(true); },
  showresult() { if (ui.battle) { ui.battle.insp = null; renderInsp(); } dmgBadges(false); $('bshow').classList.add('hidden'); $('bresult').classList.remove('hidden'); },
  bclose() { if (ui.battle) { ui.battle.insp = null; renderInsp(); } },
  skip() { if (ui.battle) skipBattle(); },
  replay(el) { replayBattle(el.dataset.m, 0); },
  kmom(el) { replayBattle(prof.bmode, Number(el.dataset.si)); },
  afterbattle() { const over = run.phase === 'over'; ui.battle = null; ui.sel = null; render(); if (!over) dayIntro(); },
};
function refreshModal() {
  if ($modal.classList.contains('hidden')) return render();
  const h = $modal.querySelector('h2'), t = h ? h.textContent : '';
  if (t === 'MENU' && run) modal(menuHtml()); else if (t === 'OPTIONS') modal(optionsHtml());
}
function finishRunStats() {
  if (run.statsDone) return;
  run.statsDone = true; prof.runs++; if (run.result === 'champion') prof.champs++;
  prof.bestWins = Math.max(prof.bestWins, run.wins);
  if (run.mode === 'ranked') { const before = prof.rank; prof.rank = Math.max(0, Math.min(D.RANKS.length - 1, prof.rank + D.rankDelta(run.wins))); prof.peakRank = Math.max(prof.peakRank, prof.rank); run.rankChange = { before, after: prof.rank }; }
  saveProf();
}
function rankForecast() { const w = run.wins; if (w >= D.RANK_RULE.up) return '<span class="good">RANK UP LOCKED IN ▲</span>'; if (w === D.RANK_RULE.stay) return 'RANK HOLDS · 1 MORE WIN TO RANK UP'; return `${D.RANK_RULE.stay - w} MORE WIN${D.RANK_RULE.stay - w > 1 ? 'S' : ''} TO HOLD RANK`; }
function rankChangeLine() {
  const c = run.rankChange; if (!c) return '';
  const a = D.RANKS[c.after], word = c.after > c.before ? '<b class="good">RANK UP!</b>' : c.after < c.before ? '<b class="bad">RANK DOWN</b>' : 'RANK HOLDS';
  return `<div class="rankchg">${word} ${a.icon} ${a.name.toUpperCase()}</div>`;
}
function kwPop(el) {
  const old = document.getElementById('kwpop'); if (old) old.remove();
  const k = el.dataset.k, box = document.createElement('div'); box.id = 'kwpop'; box.className = 'kwpop gdlg';
  box.innerHTML = `<b>${esc(k.toUpperCase())}</b> ${esc(D.KEYWORDS[k] || '')}`; document.body.appendChild(box);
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
  if (c && c.closest('#app') && !c.closest('.tover')) { const z = c.dataset.z; tapSlot(z, z === 'dex' ? c.dataset.i : Number(c.dataset.i)); return; }
  if (e.target === $modal) closeModal();
  else if (ui.sel && !ui.battle && e.target.closest && e.target.closest('main.fit') && !e.target.closest('.card, button')) { ui.sel = null; render(); }
});

// ---------------------------------------------------------------- drag and drop (shop screen)
const DRAG = { on: false, pend: null };
let suppressClick = false;
const slotsOf = (z) => (z === 'team' ? run.team : run.bench);
function dragSource(cardEl) {
  if (!run || run.phase !== 'shop' || ui.battle || ui.screen !== 'run' || R.currentGift(run) || cardEl.closest('.tover')) return null;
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
  if (p.src.zone === 'team' || p.src.zone === 'bench') { const bar = document.getElementById('actionbar'); if (bar) bar.innerHTML = `<div class="sellzone" id="sellzone">DROP HERE TO SELL · $${R.sellValue(run, slotsOf(p.src.zone)[p.src.i])}</div>`; }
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
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.card[data-z], #nextbtn')) e.preventDefault(); });

// ================================================================ battle
// Two modes, remembered: LIVE plays the log in real time; STEP shows one animal action per tap of NEXT (hold to
// fast-forward), with burn/poison ticks bundled and auto-advancing. The narrator box tells what happens in both.
// Big moments (★) flash, burst and pause briefly in both modes. The result screen can replay the battle.
const $ = (id) => document.getElementById(id);
const GRADES = [[6, 'S'], [10, 'A'], [15, 'B'], [30, 'C'], [Infinity, 'D']];
const gradeOf = (t) => GRADES.find(g => t <= g[0])[1];
function renderInsp(liveOnly) {
  const b = ui.battle, el = $('binsp'); if (!b || !el) return;
  document.querySelectorAll('.bmon.insp').forEach(x => x.classList.remove('insp'));
  if (!b.insp) { el.innerHTML = ''; return; }
  const { s, p } = b.insp, snap = s === 0 ? b.me : b.opp, m = snap.team[p], st = b.frame.s[s];
  const bm = $(`bm${s}${p}`); if (bm) bm.classList.add('insp');
  const live = `<div class="gdlg blive"><span>${s ? 'FOE' : 'YOURS'}</span><span>READY ${Math.round(st.ch[p] * 100)}%</span><span>DEALT ${kfmt(st.dm[p])}</span>${st.ko[p] ? '<span class="bad">K.O.</span>' : ''}${st.lv[p] !== m.lvl ? `<span class="b2">LV ${st.lv[p]} NOW</span>` : ''}</div>`;
  if (liveOnly && el.querySelector('.blive')) { el.querySelector('.blive').outerHTML = live; return; }
  const lts = st.lt && st.lt[p] ? st.lt[p].split('|') : null;
  const evo = m.evo || !!(st.ef && st.ef[p] && st.ef[p].endsWith('|1'));
  el.innerHTML = tcard({ ...m, evo }, { zone: 'battle', eff: b.prev[s].units[p], lt: lts ? { txt: lts[0], why: lts[1], k: lts[2] } : null, extra: live });
}
document.addEventListener('click', (e) => {
  const bm = e.target.closest && e.target.closest('.bmon[data-bs]'); if (!bm || !ui.battle) return;
  const s = Number(bm.dataset.bs), p = Number(bm.dataset.bp), b = ui.battle;
  b.insp = b.insp && b.insp.s === s && b.insp.p === p ? null : { s, p }; sfx.select(); renderInsp();
});
function freshPlayback(b) {
  Object.assign(b, { pt: 0, fi: 0, si: 0, done: false, last: 0, live: 0, insp: null, paused: false, frame: b.res.log[0], hold: 0, shake: 0, sdShown: false, ff: false,
    chain: [{ n: 0, t: -9, shown: 0 }, { n: 0, t: -9, shown: 0 }], lastDm: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], total: [0, 0], refs: null, rects: null, nshown: -1 });
  b.names = [b.me, b.opp].map(sn => sn.team.map(m => (m ? nameOf(m).toUpperCase() : '')));
  b.names.foe = String(b.opp.name || 'FOE').toUpperCase();
}
function startBattle() {
  const opp = R.pickOpponent(run, LIBRARY, prof.rank);
  const me = R.snapshot(run, 'You');
  const A = R.battleTeamFromSnap(me), B = R.battleTeamFromSnap(opp);
  const prev = [previewTeam(A, B), previewTeam(B, A)];
  const res = simulate(A, B, { log: true, seed: run.seed + run.day * 31 });
  const won = res.winner === 0, day = run.day;
  res.report[0].forEach((x, i) => { const m = run.team[i]; if (x && m) run.dmgTotal[m.uid] = (run.dmgTotal[m.uid] || 0) + x.dmg; });
  const sum = R.finishBattle(run, res, opp);
  let rec = null;
  if (won) { const t = Math.round(res.t * 10) / 10; rec = { t, grade: gradeOf(t), prevBest: prof.bestKO, best: !prof.bestKO || t < prof.bestKO }; if (rec.best) prof.bestKO = t; }
  spot(opp.team.filter(Boolean).map(m => m.id));
  if (run.phase === 'over') finishRunStats();
  saveRun(); saveProf();
  if (prof.speed !== 1 && prof.speed !== 2) prof.speed = 2;
  const steps = buildSteps(res);
  const lastAt = new Array(res.log.length).fill(-1); steps.forEach((sp, k) => { lastAt[sp.fi] = k; });
  for (let i = 1; i < lastAt.length; i++) if (lastAt[i] < 0) lastAt[i] = lastAt[i - 1];
  ui.battle = { opp, me, res, sum, rec, day, speed: prof.speed, prev, steps, lastAt, mode: prof.bmode === 'step' ? 'step' : 'live' };
  freshPlayback(ui.battle);
  buildBattle(); requestAnimationFrame(stepBattle);
}
// a battle card: type frame with the tier band, white art window, stat chips, cooldown bar
function bmon(m, side, i) {
  if (!m) return '<div class="bmon none"></div>';
  return `<div class="bmon ${i % 3 === 2 ? 'front' : ''} ${m.shiny ? 'shiny' : ''}" id="bm${side}${i}" data-bs="${side}" data-bp="${i}" style="${cardVars(m)}">
    <div class="bwin"><div class="art">${monImg(m)}</div><i class="fov"></i><div class="efx" id="ef${side}${i}"></div><i class="blt"></i>${m.shiny ? `<i class="shmark">${SPARK}</i>` : ''}<span class="dm num"></span><span class="lvtag"></span></div>
    <div class="cd"><div></div></div></div>`;
}
function bPanel(snap, side) {
  const tr = (snap.trainers || []).map(id => D.TRAINER[id].face).join('');
  const nm = side ? `${tr} ${esc(String(snap.name).toUpperCase())}` : 'YOU';
  const hp = `<div class="hpwrap" id="hp${side}"><div class="hpbar"><div class="hpghost"></div><div class="hpfill"></div><div class="shfill"></div></div></div>`;
  const row = `<div class="bp-row"><span class="bp-n">${nm}</span><span class="schips" id="sc${side}"></span><span class="hpnum num" id="hn${side}"></span></div>`;
  return `<div class="gpanel bpanel ${side ? 'opp' : 'me'}">${side ? row + hp : hp + row}</div>`;
}
function vsRow(snap) { return `<div class="vs-row">${snap.team.map(m => m ? `<div class="vs-m" style="${cardVars(m)}">${monImg(m)}</div>` : '<div class="vs-m none"></div>').join('')}</div>`; }
function buildBattle(o = {}) {
  setScreen('battle');
  const b = ui.battle, otr = (b.opp.trainers || []).map(id => D.TRAINER[id]);
  $app.innerHTML = `<div class="battle" id="battle"><div class="stage" id="stage">
      ${bPanel(b.opp, 1)}
      <div class="bgrid opp">${[0, 1, 2, 3, 4, 5].map(i => bmon(b.opp.team[i], 1, i)).join('')}</div>
      <div class="bcenter" id="riftband"><b class="num pot me" id="pot0">0</b><span class="timer num" id="timer">0.0</span><b class="num pot foe" id="pot1">0</b>
        <div class="chain c1" id="ch1"></div><div class="chain c0" id="ch0"></div></div>
      <div class="bgrid me">${[0, 1, 2, 3, 4, 5].map(i => bmon(b.me.team[i], 0, i)).join('')}</div>
      ${bPanel(b.me, 0)}
      <div class="gdlg narr" id="narr"><div class="n-hdr"><span class="n-t" id="nhdr">0.0s · STEP 0</span><span class="n-star" id="nstar"></span></div>
        <div class="n-prev" id="nprev"></div><div class="n-cur" id="ncur"></div><div class="n-sub" id="nsub"></div><div class="n-more" id="nmore">▼</div></div>
      <div class="bctl">
        <button class="gbtn sq" id="pausebtn" data-act="pause" aria-label="Pause">II</button>
        <div class="bmode" role="group" aria-label="Battle view"><button data-act="bmode" data-m="live" id="bm_live">LIVE</button><button data-act="bmode" data-m="step" id="bm_step">STEP</button></div>
        <button class="gbtn green grow" id="nextbtn" type="button">NEXT ▶</button><button class="gbtn grow" id="spd2" data-act="speed2">2×</button>
        <button class="gbtn gold sq" data-act="skip" aria-label="Skip to result">▶▶</button>
      </div>
      <canvas id="fxc"></canvas><div id="fxlayer"></div><div class="banner" id="banner"></div><div class="ko" id="ko"></div>
    </div>
    <div id="binsp"></div><div id="bresult" class="hidden"></div><button id="bshow" class="gbtn gold bshow hidden" data-act="showresult">SHOW RESULT ▶</button>
    ${o.noCountdown ? '' : `<div class="countdown" id="countdown">
      <div class="vs-side opp"><div class="vs-k">DAY ${b.day} · ${run.mode === 'ranked' ? 'RANKED' : 'RIVAL'} TRAINER</div><div class="vs-name">${otr.map(t => t.face).join('')} ${esc(String(b.opp.name).toUpperCase())}</div>
        <div class="vs-sub">${otr.map(t => esc(t.name)).join(' & ')}${otr.length ? ' · ' : ''}${b.opp.wins}W-${b.opp.losses}L · POWER ${b.opp.power}</div>${vsRow(b.opp)}</div>
      <div class="vs-mid"><div class="cd-n" id="cdn">3</div></div>
      <div class="vs-side me">${vsRow(b.me)}<div class="vs-name">YOU</div><div class="vs-sub">POWER ${b.me.power}</div></div></div>`}</div>`;
  b.fx = new FxLayer($('fxc'), { max: ui.lowfx ? 50 : 110, dpr: ui.lowfx ? 1 : 1.5 });
  if (o.noCountdown) b.cd = -1; else { b.cd = 3; b.cdShown = 3; sfx.count(3); }
  bindNext(); markCtl();
  applyState(b.res.log[0]);
  // measure every effect anchor once, before any shake, so the fight itself never reads layout
  for (let s = 0; s < 2; s++) { rel(battleRefs().s[s].bar); rel($('hn' + s)); for (let i = 0; i < 6; i++) { const el = $(`bm${s}${i}`); if (el) rel(el); } }
  if (b.mode === 'live' && !o.noCountdown) { handleEvents(b.res.log[0].ev); b.fi = 1; narrateLive(0); }
  else narrHint();
}
function narrHint() {
  const b = ui.battle;
  setNarr({ hdr: '0.0s · READY', star: '', prev: [], cur: b.mode === 'step' ? '▶ Tap NEXT for each action. Hold it to fast-forward.' : '▶ The battle is about to start!', sub: '', more: b.mode === 'step' });
}
function markCtl() {
  const b = ui.battle; if (!b) return;
  const st = b.mode === 'step';
  $('bm_live')?.classList.toggle('on', !st); $('bm_step')?.classList.toggle('on', st);
  const nb = $('nextbtn'), sp = $('spd2'), pb = $('pausebtn');
  if (nb) nb.hidden = !st;
  if (sp) { sp.hidden = st; sp.textContent = b.speed === 2 ? '2×' : '1×'; }
  if (pb) { pb.textContent = b.paused ? '▶' : 'II'; pb.classList.toggle('on', b.paused); pb.disabled = st; }
  $('narr')?.classList.toggle('stepping', st);
}
function setBattleMode(m) {
  const b = ui.battle; if (!b || b.mode === m) return;
  prof.bmode = m; saveProf(); sfx.tap();
  clearTimeout(b.autoT);
  if (m === 'step') {
    // continue from the first step whose frame hasn't been played
    b.mode = 'step'; b.paused = false;
    while (b.si < b.steps.length && b.steps[b.si].fi0 < b.fi) b.si++;
    if (b.cd > 0) narrHint();
  } else {
    // finish the frame the last step ended in, then play on from the next frame
    const lastFi = b.si > 0 ? b.steps[b.si - 1].fi : -1;
    while (b.si < b.steps.length && b.steps[b.si].fi0 <= lastFi) { handleEvents(b.steps[b.si].ev); b.si++; }
    b.mode = 'live'; b.fi = Math.max(b.fi, lastFi + 1); b.pt = b.res.log[Math.max(0, b.fi - 1)].t;
  }
  markCtl();
}
// NEXT: tap for one step, hold to fast-forward
function bindNext() {
  const nb = $('nextbtn'); if (!nb) return;
  let hold = 0, rep = 0;
  const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = 0; if (ui.battle) ui.battle.ff = false; nb.classList.remove('ff'); };
  nb.addEventListener('pointerdown', (e) => {
    e.preventDefault(); unlockAudio(); const b = ui.battle; if (!b || b.mode !== 'step') return;
    nextStep();
    hold = setTimeout(() => { if (!ui.battle) return; ui.battle.ff = true; nb.classList.add('ff'); rep = setInterval(() => { if (!ui.battle || ui.battle.done) return stop(); nextStep(true); }, 110); }, 380);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => nb.addEventListener(k, stop));
}
function stepFrame(sp) { // the frame a step ends in, with the team state rebuilt for that exact step
  const f = ui.battle.res.log[sp.fi];
  return { ...f, s: f.s.map((x, i) => ({ ...x, ...sp.st[i] })) };
}
function nextStep(fast) {
  const b = ui.battle; if (!b || b.done || b.mode !== 'step') return;
  if (b.cd > 0) { const c = $('countdown'); if (c) c.remove(); b.cd = -1; }
  clearTimeout(b.autoT);
  const sp = b.steps[b.si];
  if (!sp) { finishPlayback(); return; }
  b.si++;
  const f = stepFrame(sp); b.frame = f; b.pt = f.t; b.fi = sp.fi + 1;
  handleEvents(sp.ev, fast);
  applyState(f);
  narrate(b.si - 1);
  if (sp.star) bigMoment(sp, fast);
  if (b.si >= b.steps.length) { setTimeout(() => { if (ui.battle === b && b.si >= b.steps.length) finishPlayback(); }, fast ? 200 : 900); return; }
  if (sp.kind === 'tick' || sp.kind === 'sudden') { const k = b.si; b.autoT = setTimeout(() => { if (ui.battle === b && b.mode === 'step' && b.si === k && !b.ff) nextStep(); }, sp.kind === 'sudden' ? 900 : 500); }
}
function finishPlayback() {
  const b = ui.battle; if (!b || b.done) return;
  b.done = true; const log = b.res.log;
  for (let k = b.si; k < b.steps.length; k++) for (const e of b.steps[k].ev) if (e.k === 'dmg' && e.kind !== 'sudden') b.total[1 - e.s] += e.v;
  b.si = b.steps.length;
  applyState(log[log.length - 1]); koSequence();
}
function stepBattle(ts) {
  const b = ui.battle; if (!b || b.done) return;
  if (!b.last) b.last = ts;
  const dtReal = Math.min(0.1, (ts - b.last) / 1000); b.last = ts;
  shakeTick(dtReal);
  if (b.cd > -0.6) {
    b.cd -= dtReal;
    const n = b.cd > 0 ? Math.ceil(b.cd) : 0;
    if (n !== b.cdShown) { b.cdShown = n; sfx.count(n); const el = $('cdn'); if (el) { el.textContent = n || 'GO!'; el.classList.toggle('fight', !n); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } if (!n) $('countdown')?.classList.add('go'); }
    if (b.cd <= -0.6) { const c = $('countdown'); if (c) c.remove(); }
    if (b.cd > 0) { requestAnimationFrame(stepBattle); return; }
  }
  if (b.mode === 'step') { chainTick(); requestAnimationFrame(stepBattle); return; }
  if (b.paused || performance.now() < b.hold) { requestAnimationFrame(stepBattle); return; }
  b.pt += dtReal * b.speed;
  const log = b.res.log; let lastF = null;
  // events for every log step, but the screen is written once per animation frame
  while (b.fi < log.length && log[b.fi].t <= b.pt) {
    lastF = log[b.fi]; b.frame = lastF; handleEvents(lastF.ev); narrateLive(b.fi); b.fi++;
    if (performance.now() < b.hold) break;
  }
  if (lastF) applyState(lastF);
  perfWatch(dtReal);
  chainTick();
  if (b.fi >= log.length) { b.done = true; b.si = b.steps.length; koSequence(); return; }
  requestAnimationFrame(stepBattle);
}
// LIVE: the narrator follows the playback; ★ steps in this frame trigger their big moment
function narrateLive(fi) {
  const b = ui.battle, k = b.lastAt[fi];
  if (k < 0 || k < b.si) return;
  let star = null;
  for (let j = b.si; j <= k; j++) if (b.steps[j].star) star = b.steps[j];
  b.si = k + 1;
  narrate(k);
  if (star) bigMoment(star);
}
function setNarr(o) {
  const el = (id) => $(id);
  if (el('nhdr')) el('nhdr').textContent = o.hdr;
  if (el('nstar')) { el('nstar').textContent = o.star ? `★ ${o.star}` : ''; el('nstar').classList.toggle('on', !!o.star); }
  if (el('nprev')) el('nprev').innerHTML = (o.prev || []).map(t => `<div>${esc(t)}</div>`).join('');
  if (el('ncur')) el('ncur').textContent = o.cur || '';
  if (el('nsub')) el('nsub').textContent = o.sub || '';
  if (el('nmore')) el('nmore').classList.toggle('on', !!o.more);
}
function narrate(k) {
  const b = ui.battle, sp = b.steps[k]; if (!sp) return;
  const t = stepText(sp, b.names), prev = [];
  for (let j = Math.max(0, k - 3); j < k; j++) prev.push(stepText(b.steps[j], b.names).line);
  b.nshown = k;
  setNarr({ hdr: `${sp.t.toFixed(1)}s · STEP ${k + 1}/${b.steps.length}`, star: sp.star, prev, cur: t.line, sub: t.sub, more: b.mode === 'step' && k < b.steps.length - 1 });
  const nc = $('ncur'); if (nc) { nc.classList.toggle('foe', sp.s === 1 && sp.kind === 'act'); nc.classList.toggle('tick', !!t.tick); }
}
function bigMoment(sp, fast) {
  const b = ui.battle; if (!b || !b.fx) return;
  const at = sp.s !== undefined && sp.pos !== undefined ? $(`bm${sp.s}${sp.pos}`) : null;
  const [x, y] = at ? rel(at) : rel($('timer'));
  b.fx.flash('#ffffff', 0.3, fast ? 0.15 : 0.35);
  if (!fast) { b.fx.sparks(x, y, '#f8c030', ui.lowfx ? 14 : 34, 340); b.fx.ring(x, y, '#f8c030', 10, 90, 0.6, 4); b.fx.ring(x, y, '#f8f8f8', 6, 60, 0.45, 3); }
  banner(`★ ${sp.star}`, 'star');
  shake(fast ? 3 : 8, b.mode === 'live' && !fast ? 420 : 0);
  if (!fast) sfx.trig(8);
}
function skipBattle() {
  const b = ui.battle; if (b.done) return;
  if (b.cd > 0) { const c = $('countdown'); if (c) c.remove(); b.cd = -1; return; }
  clearTimeout(b.autoT);
  b.done = true; const log = b.res.log;
  for (let k = b.si; k < b.steps.length; k++) for (const e of b.steps[k].ev) if (e.k === 'dmg' && e.kind !== 'sudden') b.total[1 - e.s] += e.v;
  b.si = b.steps.length;
  if (b.steps.length) narrate(b.steps.length - 1);
  applyState(log[log.length - 1]); koSequence(true);
}
// replay from the start (or from a key moment) without simulating again
function replayBattle(mode, fromSi) {
  const b = ui.battle; if (!b) return;
  clearTimeout(b.autoT);
  b.mode = mode === 'step' ? 'step' : 'live'; prof.bmode = b.mode; saveProf();
  freshPlayback(b);
  buildBattle({ noCountdown: true });
  sfx.tap();
  if (fromSi > 0) {
    let si = fromSi;
    if (b.mode === 'live') { // start ~1.5s before the moment, at the start of a frame
      const t0 = b.steps[fromSi].t - 1.5; while (si > 0 && b.steps[si - 1].t > t0) si--;
      while (si > 0 && b.steps[si - 1].fi === b.steps[si].fi0) si--;
    }
    seekTo(si);
    if (b.mode === 'step') nextStep();
  } else if (b.mode === 'live') { handleEvents(b.res.log[0].ev); b.fi = 1; narrateLive(0); }
  requestAnimationFrame(stepBattle);
}
// fast-forward silently to step si (numbers, evolved sprites and sudden death, no effects)
function seekTo(si) {
  const b = ui.battle;
  for (let k = 0; k < si; k++) for (const e of b.steps[k].ev) {
    if (e.k === 'dmg' && e.kind !== 'sudden') b.total[1 - e.s] += e.v;
    else if (e.k === 'evo') evoSprite(e);
    else if (e.k === 'sudden') { b.sdShown = true; $('riftband')?.classList.add('sd'); }
  }
  b.si = si;
  if (si > 0) {
    const sp = b.steps[si - 1], f = stepFrame(sp);
    b.fi = b.mode === 'live' ? b.steps[si].fi0 : sp.fi + 1; b.pt = b.mode === 'live' ? Math.max(0, b.res.log[b.fi].t - 0.05) : f.t;
    b.frame = f; applyState(f); narrate(si - 1);
  }
}
function battleRefs() { // DOM lookups once per battle
  const b = ui.battle; if (b.refs) return b.refs;
  const side = (s) => { const w = $('hp' + s); return { w, fill: w.querySelector('.hpfill'), ghost: w.querySelector('.hpghost'), sh: w.querySelector('.shfill'), bar: w.querySelector('.hpbar'), hn: $('hn' + s), sc: $('sc' + s), pot: $('pot' + s),
    u: [0, 1, 2, 3, 4, 5].map(i => { const el = $(`bm${s}${i}`); return el ? { el, cd: el.querySelector('.cd div'), lt: el.querySelector('.lvtag'), dm: el.querySelector('.dm'), ef: el.querySelector('.efx'), blt: el.querySelector('.blt') } : null; }) }; };
  b.refs = { tm: $('timer'), s: [side(0), side(1)], last: {} };
  return b.refs;
}
// stat chips on a battle card: what one cast puts out (only the stats it has), plus Multicast
function efxHtml(str) {
  if (!str) return '';
  const [d, h, sh, b, p, m] = str.split('|').map(Number), out = [];
  if (d > 0) out.push(`<i class="ec d">${kfmt(d)}</i>`); if (h > 0) out.push(`<i class="ec h">+${kfmt(h)}</i>`); if (sh > 0) out.push(`<i class="ec s">SH${kfmt(sh)}</i>`);
  if (b > 0) out.push(`<i class="ec b">BRN${kfmt(b)}</i>`); if (p > 0) out.push(`<i class="ec p">PSN${kfmt(p)}</i>`); if (m > 1) out.push(`<i class="ec m">×${m}</i>`);
  return out.join('');
}
function setW(el, key, v, last) { if (last[key] !== v) { last[key] = v; el.style.width = v; } }
function setT(el, key, v, last, html) { if (last[key] !== v) { last[key] = v; if (html) el.innerHTML = v; else el.textContent = v; } }
function setC(el, key, cls, on, last) { if (last[key] !== on) { last[key] = on; el.classList.toggle(cls, on); } }
function applyState(f) {
  const b = ui.battle; b.frame = f; const R0 = battleRefs(), L = R0.last;
  if (b.insp && (!b.inspT || performance.now() - b.inspT > 250)) { b.inspT = performance.now(); renderInsp(true); }
  setT(R0.tm, 'tm', f.t.toFixed(1), L);
  setC(R0.tm, 'tmsd', 'sd', f.t > RULES.battleSeconds, L);
  for (let s = 0; s < 2; s++) {
    const st = f.s[s], max = st.max, r = R0.s[s], pct = Math.max(0, st.hp / max * 100).toFixed(1) + '%';
    setW(r.fill, 'f' + s, pct, L); setW(r.ghost, 'g' + s, pct, L);
    setW(r.sh, 's' + s, Math.min(100, st.sh / max * 100).toFixed(1) + '%', L);
    setT(r.hn, 'hn' + s, `${kfmt(Math.max(0, Math.ceil(st.hp)))}${st.sh > 0.5 ? `<small>+${kfmt(st.sh)}</small>` : ''}`, L, true);
    setC(r.w, 'low' + s, 'low', st.hp / max < 0.3, L);
    const chips = [];
    if (st.burn >= 1) chips.push(`<i class="b">BRN${fmt(st.burn)}</i>`);
    if (st.poison > 0) chips.push(`<i class="p">PSN${fmt(st.poison)}</i>`);
    setT(r.sc, 'sc' + s, chips.join(''), L, true);
    st.ch.forEach((c, i) => {
      const u = r.u[i]; if (!u) return;
      setW(u.cd, `cd${s}${i}`, Math.round(c * 100) + '%', L);
      setC(u.el, `rd${s}${i}`, 'ready', c > 0.85, L); setC(u.el, `ko${s}${i}`, 'kod', !!st.ko[i], L);
      if (u.lt) setT(u.lt, `lt${s}${i}`, st.lv[i] > 1 ? `L${st.lv[i]}` : '', L);
      if (u.ef && st.ef && L[`ef${s}${i}`] !== st.ef[i]) { const old = L[`ef${s}${i}`]; L[`ef${s}${i}`] = st.ef[i]; u.ef.innerHTML = efxHtml(st.ef[i]); if (old && old.split('|')[5] !== st.ef[i].split('|')[5]) anim(u.ef, [{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 300); }
      if (u.blt && st.lt) { const v = st.lt[i] || ''; if (L[`lv${s}_${i}`] !== v) { const had = L[`lv${s}_${i}`]; L[`lv${s}_${i}`] = v; const p = v.split('|'); u.blt.textContent = p[0] || ''; u.blt.className = `blt ${p[0] ? 'on' : ''} k-${p[2] || ''}`; if (had && v) anim(u.blt, [{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], 320); } }
      const dmv = st.dm[i];
      if (dmv !== b.lastDm[s][i]) { b.lastDm[s][i] = dmv; if (u.dm) { u.dm.textContent = dmv > 0 ? kfmt(dmv) : ''; anim(u.dm, [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.4 }, { transform: 'scale(1)' }], 250); } }
    });
    if (r.pot) setT(r.pot, 'pot' + s, kfmt(b.total[s]), L);
  }
}
// Animations through the Web Animations API: restarting them needs no forced layout, and transform/opacity run on the GPU.
function anim(el, kf, ms) { if (!el || !el.animate || ui.lowfx && ms > 400) return; try { el.animate(kf, { duration: ms, easing: 'ease-out' }); } catch (e) { /* old browser */ } }
function flashOv(el, color, peak = 0.45, ms = 300) { const o = el && el.querySelector('.fov'); if (!o) return; o.style.background = color; anim(o, [{ opacity: peak }, { opacity: 0 }], ms); }
// Effects get lighter on their own if the phone can't keep up (stays on for later battles).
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
function floatNum(x, y, text, cls, size = 10) {
  const b = ui.battle; if (b.live > (ui.lowfx ? 6 : 14)) return;
  const el = document.createElement('div'); el.className = 'float ' + cls; el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.fontSize = Math.round(size) + 'px';
  $('fxlayer').appendChild(el); b.live++; setTimeout(() => { el.remove(); b.live--; }, 950);
}
// run fn after ms, only if that battle is still on screen
function later(b, ms, fn) { if (!ms) return fn(); setTimeout(() => { if (ui.battle === b && document.getElementById('stage')) fn(); }, ms / Math.max(1, b.speed || 1)); }
function lunge(el, side) { if (!el) return; const d = side === 0 ? -8 : 8; anim(el, [{ transform: 'none' }, { transform: `translateY(${d}px)`, offset: 0.3 }, { transform: 'none' }], 240); flashOv(el, '#fff', 0.5, 240); }
function pulse(el, cls) {
  if (!el) return;
  if (cls === 'trig') flashOv(el, '#f8c030', 0.55, 350);
  else if (cls === 'slept') flashOv(el, '#3858a8', 0.55, 600);
  else if (cls === 'hit') anim(el.querySelector('.hpbar') || el, [{ transform: 'none' }, { transform: 'translateY(-2px)', offset: 0.3 }, { transform: 'none' }], 180);
  else if (cls === 'potbump') anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: 0.4 }, { transform: 'scale(1)' }], 200);
}
function banner(t, cls = '') { const el = $('banner'); if (!el) return; el.textContent = t; el.className = 'banner show ' + cls; clearTimeout(banner.t); banner.t = setTimeout(() => el.classList.remove('show'), 1300); }
function shake(px, holdMs = 0) { const b = ui.battle; if (REDUCED) return; if (ui.lowfx) { px = 0; } b.shake = Math.max(b.shake, px); if (holdMs) b.hold = Math.max(b.hold, performance.now() + holdMs); }
function shakeTick(dt) { const b = ui.battle, st = $('stage'); if (!st) return; if (b.shake > 0.3) { const q = (v) => Math.round(v / 2) * 2; st.style.transform = `translate(${q((Math.random() - 0.5) * b.shake)}px, ${q((Math.random() - 0.5) * b.shake)}px)`; b.shake *= Math.pow(0.0015, dt); } else if (b.shake) { b.shake = 0; st.style.transform = ''; } }
function bumpChain(s) { const b = ui.battle, c = b.chain[s]; c.n = b.pt - c.t < 0.9 ? c.n + 1 : 1; c.t = b.pt; return c.n; }
function chainTick() {
  const b = ui.battle;
  for (let s = 0; s < 2; s++) {
    const c = b.chain[s], el = $('ch' + s); if (!el) continue;
    const live = b.pt - c.t < 0.9 && c.n >= 3;
    if (live && c.shown !== c.n) { c.shown = c.n; const lv = c.n >= 12 ? 3 : c.n >= 7 ? 2 : 1; el.textContent = `CHAIN ×${c.n}`; el.className = `chain c${s} on lv${lv}`; anim(el, [{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], 220); }
    else if (!live && c.shown) { c.shown = 0; el.classList.remove('on'); }
  }
}
const colOfM = (snap, pos) => GBT[typesOf(snap.team[pos])[0]] || '#f8f8f8';
function evoSprite(e) {
  const b = ui.battle, snap = e.s === 0 ? b.me : b.opp, m = snap.team[e.pos], el = $(`bm${e.s}${e.pos}`);
  if (!m) return;
  if (el) { const a = el.querySelector('.art'); if (a) a.innerHTML = monImg({ ...m, evo: true }); }
  if (MON[m.id].evo) b.names[e.s][e.pos] = MON[m.id].evo.name.toUpperCase();
}
function handleEvents(evs, fast) {
  if (!evs || !evs.length) return;
  const b = ui.battle, fx = b.fx, hits = [{}, {}], other = [{}, {}];
  for (const e of evs) if (e.k === 'dmg') {
    if (e.kind !== 'sudden') b.total[1 - e.s] += e.v;
    if (e.kind === 'hit' && e.by !== undefined) { const a = 1 - e.s; hits[a][e.by] = (hits[a][e.by] || 0) + e.v; }
    else other[e.s][e.kind] = (other[e.s][e.kind] || 0) + e.v;
  }
  if (Object.keys(hits[0]).length) { const led = $('led'); if (led) anim(led, [{ transform: 'scale(1.6)' }, { transform: 'none' }], 160); }
  const healS = [0, 0], shS = [0, 0];
  // Multicast: all repetitions of one cast arrive together. Up to 3 get their own lunge and number (0.12s apart);
  // more than 3 get 3 quick light lunges and one "×N" number.
  const casts = new Map();
  for (const e of evs) if (e.k === 'cast') { const key = e.s * 10 + e.pos, g = casts.get(key); if (g) g.n++; else casts.set(key, { e, n: 1 }); }
  for (const { e, n: reps } of casts.values()) {
    const el = $(`bm${e.s}${e.pos}`); if (!el) continue;
    const snap = e.s === 0 ? b.me : b.opp, col = colOfM(snap, e.pos);
    let n = 0; if (!e.start) for (let k = 0; k < reps; k++) n = bumpChain(e.s);
    if (!fast) sfx.cast(TYPES[typesOf(snap.team[e.pos])[0]].voice, n);
    const [x1, y1] = rel(el, 0.5, e.s === 0 ? 0.15 : 0.85), amt = hits[e.s][e.pos];
    if (amt) delete hits[e.s][e.pos];
    const [x2, y2] = hpPoint(1 - e.s, 10), max = b.frame.s[1 - e.s].max;
    const one = (k, part, light, tag) => later(b, k, () => {
      if (light) anim(el, [{ transform: 'none' }, { transform: `translateY(${e.s === 0 ? -4 : 4}px)`, offset: 0.4 }, { transform: 'none' }], 140); else lunge(el, e.s);
      if (!part) { fx.ring(...rel(el), col, 8, 40, 0.45); return; }
      const size = part / max;
      fx.beam(x1, y1, x2, y2, col, 2 + Math.min(4, size * 40)); if (!light) fx.sparks(x2, y2, col, 6 + Math.min(18, Math.round(size * 160)), 120 + size * 900);
      if (tag !== null) floatNum(x2 + (k ? (k % 2 ? 14 : -14) : 0), y2 + (e.s === 0 ? 22 : -22), `-${kfmt(tag || part)}${reps > 1 && (light || ui.lowfx) ? ` ×${reps}` : ''}`, 'dmg hit ' + (e.s === 0 ? 'mine' : 'theirs'), 9 + Math.min(9, Math.sqrt(tag || part) / Math.sqrt(max) * 26));
      if (!fast) sfx.hit(Math.min(1, size * 6));
    });
    if (fast || reps <= 1 || ui.lowfx) one(0, amt, !!fast, amt || 0);
    else if (reps <= 3) for (let k = 0; k < reps; k++) one(k * 120, amt ? amt / reps : 0, false, amt ? amt / reps : 0);
    else for (let k = 0; k < 3; k++) one(k * 60, amt ? amt / reps : 0, true, k === 2 ? amt : null);
    if (reps > 1) floatNum(x1, y1 - 14, `×${reps}`, 'tag multi', 10);
    if (amt) {
      const size = amt / max;
      if (size > 0.05) shake(3 + Math.min(10, size * 50), size > 0.1 && b.mode === 'live' ? 70 : 0);
      if (size > 0.14) fx.flash(col, 0.25, 0.22);
      pulse($('hp' + (1 - e.s)), 'hit'); pulse($('pot' + e.s), 'potbump');
    }
    if (e.trig) floatNum(x1, y1 - 24, 'REACT', 'tag', 9);
  }
  for (const e of evs) {
    if (e.k === 'cast') continue;
    if (e.k === 'trig') {
      const el = $(`bm${e.s}${e.pos}`); if (!el) continue;
      const n = bumpChain(e.s); pulse(el, 'trig'); if (!fast) sfx.trig(n);
      const [x, y] = rel(el);
      if (e.from !== undefined && $(`bm${e.s}${e.from}`)) { const [fx1, fy1] = rel($(`bm${e.s}${e.from}`)); fx.link(fx1, fy1, x, y, '#f8c030'); }
      fx.ring(x, y, '#f8c030', 4, 34, 0.35, 2);
    } else if (e.k === 'heal' && e.v >= 0.5) healS[e.s] += e.v;
    else if (e.k === 'shield' && e.v >= 0.5) shS[e.s] += e.v;
    else if (e.k === 'ko') { const el = $(`bm${e.s}${e.pos}`); if (el) { const [x, y] = rel(el); fx.sparks(x, y, '#f8f8f8', 18, 220); fx.ring(x, y, '#e05030', 6, 50, 0.5, 3); floatNum(x, y - 8, 'K.O.', 'tag ko', 11); shake(5, b.mode === 'live' ? 60 : 0); if (!fast) sfx.hit(0.7); } }
    else if (e.k === 'revive') { const el = $(`bm${e.s}${e.pos}`); if (el) { fx.ring(...rel(el), '#48a848', 8, 60, 0.6, 3); floatNum(...rel(el, 0.5, 0.2), 'BACK!', 'tag', 9); if (!fast) sfx.heal(); } }
    else if (e.k === 'lvl') { const el = $(`bm${e.s}${e.pos}`); if (el) { fx.ring(...rel(el), '#f8c030', 6, 54, 0.6, 3); floatNum(...rel(el, 0.5, 0.2), `LV ${e.lvl}`, 'tag', 9); } }
    else if (e.k === 'charge') { const el = $(`bm${e.s}${e.pos}`); if (el) fx.ring(...rel(el), '#58a0e0', 6, 34, 0.35); }
    else if (e.k === 'trinket') { const t = TRINKET[e.id]; const el = $('hn' + e.s); if (el && t) { floatNum(...rel(el, 0.5, 1.5), t.icon + ' +1', 'tag', 11); if (!fast) sfx.gift(); } }
    else if (e.k === 'evo') {
      const el = $(`bm${e.s}${e.pos}`); evoSprite(e);
      if (el) { const [x, y] = rel(el); fx.ring(x, y, '#48a848', 6, 60, 0.7, 3); fx.sparks(x, y, '#48a848', 16, 200); floatNum(x, y - 10, 'EVOLVED!', 'tag evo', 10); flashOv(el, '#48a848', 0.6, 500); if (!fast) sfx.gift(); }
    }
    else if (e.k === 'off') { const el = $(`bm${e.s}${e.pos}`); if (el) { pulse(el, 'slept'); floatNum(...rel(el, 0.5, 0.3), 'OFF', 'tag', 10); } }
    else if (e.k === 'sudden' && !b.sdShown) { b.sdShown = true; banner('SUDDEN DEATH', 'red'); sfx.sudden(); $('riftband').classList.add('sd'); }
  }
  for (let a = 0; a < 2; a++) for (const [pos, amt] of Object.entries(hits[a])) {
    const el = $(`bm${a}${pos}`); const [x2, y2] = hpPoint(1 - a, 10);
    if (el) { const [x1, y1] = rel(el, 0.5, a === 0 ? 0.15 : 0.85); fx.beam(x1, y1, x2, y2, colOfM(a === 0 ? b.me : b.opp, pos), 2); }
    floatNum(x2, y2 + (a === 0 ? 22 : -22), `-${kfmt(amt)}`, 'dmg hit ' + (a === 0 ? 'mine' : 'theirs'), 10);
  }
  const DOT = { burn: '#f08030', poison: '#9050c0', sudden: '#888888' };
  for (let s = 0; s < 2; s++) {
    for (const [k, v] of Object.entries(other[s])) {
      if (v < 0.5) continue;
      const [x, y] = hpPoint(s, 24);
      floatNum(x, y + (s === 1 ? 24 : -24), `-${kfmt(v)}`, 'dmg ' + k, 11);
      if (DOT[k]) b.fx.sparks(x, y, DOT[k], 4, 60);
      if ((k === 'burn' || k === 'poison') && !fast) sfx.burn();
      pulse($('hp' + s), 'hit');
    }
    if (healS[s] >= 0.5) { const [x, y] = rel(battleRefs().s[s].bar, 0.5, 0.5); floatNum(x + 40, y + (s === 1 ? 24 : -24), `+${kfmt(healS[s])}`, 'heal', 11); if (!fast) sfx.heal(); }
    if (shS[s] >= 0.5) { const [x, y] = rel(battleRefs().s[s].bar, 0.5, 0.5); floatNum(x - 40, y + (s === 1 ? 24 : -24), `+${kfmt(shS[s])}`, 'shield', 11); if (!fast) sfx.shield(); }
  }
}
function koSequence(quick) {
  const b = ui.battle, res = b.res, loser = res.winner === 0 ? 1 : 0, ko = res.hp[loser] <= 0, el = $('ko');
  if (el) { el.innerHTML = `<b>${ko ? 'K.O.!' : 'TIME!'}</b><small>${res.t.toFixed(1)}s</small>`; el.className = 'ko show ' + (res.winner === 0 ? 'win' : 'lose'); $('riftband')?.classList.add('over'); }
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
  return `<div class="report" id="rep"><div class="rtabs"><button class="${t === 0 ? 'sel' : ''}" data-act="rtab" data-t="0">YOU</button><button class="${t === 1 ? 'sel' : ''}" data-act="rtab" data-t="1">FOE</button></div>
    ${rows.map(({ x, i }) => { const m = snap.team[i]; return `<div class="rrow ${mvp && mvp.i === i ? 'mvp' : ''}" style="${cardVars(m)}"><div class="rart">${monImg(m)}</div><div class="rmid"><div class="rname"><span>${shortOf(m)}${mvp && mvp.i === i ? ' <i class="mvptag">MVP</i>' : ''}</span><span class="rcasts">${x.casts || 0} CAST${x.casts === 1 ? '' : 'S'}</span></div>
      <div class="rbar dmg"><i style="width:${Math.round(x.dmg / top * 100)}%"></i><span class="num">${kfmt(x.dmg)}</span></div>${x.sup > 0 ? `<div class="rbar sup"><i style="width:${Math.round(x.sup / top * 100)}%"></i><span class="num">${kfmt(x.sup)}</span></div>` : ''}</div></div>`; }).join('')}
    <div class="rkey"><i class="kd"></i> DAMAGE <i class="ks"></i> SUPPORT</div></div>`;
}
const STAR_RANK = { 'FINAL BLOW': 6, 'K.O.': 5, EVOLVED: 4, COMEBACK: 3, 'BIG HIT': 2, 'SUDDEN DEATH': 1 };
function keyMoments() {
  const b = ui.battle, list = b.steps.map((sp, k) => ({ sp, k })).filter(o => o.sp.star);
  if (!list.length) return '';
  // keep it short: the most important 6, shown in time order
  const pick = list.slice().sort((a, c) => STAR_RANK[c.sp.star] - STAR_RANK[a.sp.star] || a.k - c.k).slice(0, 6).sort((a, c) => a.k - c.k);
  return `<div class="kmoms"><div class="kick">KEY MOMENTS · TAP TO REPLAY</div><div class="kstrip">${pick.map(({ sp, k }) => `<button class="kmom" data-act="kmom" data-si="${k}"><span>★ ${sp.t.toFixed(1)}s</span><b>${sp.star}</b></button>`).join('')}</div></div>`;
}
function dmgBadges(on) {
  const b = ui.battle; if (!b) return;
  document.querySelectorAll('.dbadge').forEach(x => x.remove()); if (!on) return;
  b.res.report.forEach((side, s) => side.forEach((x, i) => { const el = $(`bm${s}${i}`); if (x && el) el.insertAdjacentHTML('beforeend', `<span class="dbadge num">${kfmt(x.dmg)}</span>`); }));
}
function showResult() {
  const b = ui.battle; b.insp = null; renderInsp();
  const won = b.res.winner === 0, s = b.sum, tie = b.res.hp[0] <= 0 && b.res.hp[1] <= 0, over = run.phase === 'over';
  const rkLine = run.mode === 'ranked' ? (over ? rankChangeLine() : `<div class="rp">${D.RANKS[prof.rank].icon} RANKED · ${rankForecast()}</div>`) : '';
  let head = '';
  if (won && b.rec) { const r = b.rec; head = `<div class="r-ko"><div class="grade g${r.grade}">${r.grade}</div><div class="r-kot"><b>KO IN ${r.t.toFixed(1)}s</b><small>${r.best ? (r.prevBest ? `NEW BEST! (WAS ${r.prevBest.toFixed(1)}s)` : 'YOUR FIRST RECORDED KO') : `BEST ${prof.bestKO.toFixed(1)}s`} · S IS UNDER 6s</small></div>${r.best ? '<div class="stamp">NEW BEST</div>' : ''}</div>`; }
  else if (!won) { const left = Math.ceil(b.res.hp[1]), pct = left / b.res.maxHp[1] * 100; head = `<div class="r-close ${pct < 15 ? 'near' : ''}">${pct < 15 ? '<b>SO CLOSE!</b> ' : ''}They had <b>${left} HP</b> left (${Math.max(1, Math.round(pct))}%). Down at ${b.res.t.toFixed(1)}s.</div>`; }
  const got = b.res.out[0].trinkets;
  $('bresult').innerHTML = `<div class="gdlg r-box ${won ? 'win' : 'lose'}"><div class="kick">DAY ${b.day} · ${esc(String(b.opp.name).toUpperCase())}</div><div class="r-t">${won ? (tie ? 'TIE · YOU WIN' : 'VICTORY!') : 'DEFEAT'}</div>
    ${head}<div class="r-track">${winPips(run.wins)}${lifeHearts(run.lives)}</div>${rkLine}
    ${got.length ? `<div class="sub">FOUND IN BATTLE: ${got.map(id => TRINKET[id].icon).join(' ')}</div>` : ''}
    ${s.notes.length ? `<div class="sub">${esc(s.notes.join(' · '))}</div>` : ''}${s.gold ? `<div class="sub">+$${s.gold} GOLD</div>` : ''}
    ${keyMoments()}
    ${reportHtml()}
    <div class="rbtns"><button class="gbtn" data-act="replay" data-m="live">REPLAY LIVE</button><button class="gbtn" data-act="replay" data-m="step">REPLAY STEP</button></div>
    <button class="gbtn hidebtn" data-act="hideresult">HIDE TO INSPECT</button>
    <button class="gbtn red big" data-act="afterbattle">${over ? (run.result === 'champion' ? 'CLAIM THE TITLE ★' : 'RUN SUMMARY ▶') : `DAY ${run.day} ▶`}</button></div>`;
  $('bresult').classList.remove('hidden');
}
window.addEventListener('resize', () => { if (ui.battle && ui.battle.fx) { ui.battle.fx.resize(); ui.battle.rects = null; } });

// ---------------------------------------------------------------- Lab progress pill (a Lab job keeps running while you play)
const $pill = document.getElementById('labpill'), $led = document.getElementById('led');
function drawPill() {
  if (!$pill) return;
  const s = labStatus(), show = !!s && ui.screen !== 'lab';
  $pill.classList.toggle('hidden', !show); if ($led) $led.classList.toggle('busy', !!s);
  if (show) $pill.textContent = `LAB ${Math.floor(s.done / Math.max(1, s.n) * 100)}%`;
}
onLabChange(drawPill);
if ($pill) $pill.addEventListener('click', () => { if (ui.battle || DRAG.on) return; closeModal(); ui.sel = null; ui.screen = 'lab'; sfx.tap(); render(); });
// ---------------------------------------------------------------- boot: a little cartridge start-up, once per session
function boot() {
  try { if (REDUCED || sessionStorage.getItem('pocketomon.boot')) return; sessionStorage.setItem('pocketomon.boot', '1'); } catch { return; }
  const el = document.createElement('div'); el.className = 'boot';
  el.innerHTML = '<div class="boot-logo">POCKETOMON<small>WILDLANDS</small></div><div class="boot-c">LICENSED BY NOBODY</div>';
  document.querySelector('.gb-bezel').appendChild(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  el.addEventListener('click', close); setTimeout(close, 1900);
}
render();
resumeLab();
boot();
if (ui.screen === 'run' && run && run.phase === 'event') dayIntro();
if (!prof.runs && !load('pocketomon.wild.helpseen')) { store('pocketomon.wild.helpseen', 1); modal(helpHtml()); }
