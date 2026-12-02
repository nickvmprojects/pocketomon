// Wildlands run logic: days, events, shop, merging, gifts, evolution, snapshots. Pure state functions used by
// the UI and the bot simulator. Randomness comes from run.rs (saved).
import {
  RULES, MON, MONS, TRINKET, TRINKETS, JUNK, TRAINERS, TRAINER, CONSUMED, teamHp, income, oddsForDay, maxTierForDay,
  price, sellPerCopy, trinketBonus, adjacent, lvMult,
} from './data.js?v=0.8.5';
import { VICTORY, BOUGHT, hasType, isEvo, evoReady, typesOf } from './abil.js?v=0.8.5';
import { makeRng, hash } from '../rng.js?v=0.7.7';
import { previewTeam } from './battle.js?v=0.8.5';

export const rngOf = (run) => makeRng(run.rs);
const save = (run, r) => { run.rs = r.state(); };
const rnd = (x) => Math.round(x * 1000) / 1000;

export const bonusOf = (run) => trinketBonus(run.trinkets);
export const hasTrainer = (run, id) => (run.trainers || []).includes(id);
export const benchSize = () => RULES.benchSlots;
export const shopSize = (run) => RULES.shopSlots + (hasTrainer(run, 'scout') ? 1 : 0);
// shop odds follow the day (Market Permit: 1 day ahead per copy). shopRank = highest tier the shop can roll today.
const oddsDay = (run) => run.day + (bonusOf(run).rank || 0);
export const shopOdds = (run) => oddsForDay(oddsDay(run));
export const shopRank = (run) => maxTierForDay(oddsDay(run));
export const isEventDay = (day) => day === 1 || (day - 1) % 4 === 0;
export const maxLives = (run) => RULES.startLives + (hasTrainer(run, 'vet') ? 1 : 0);
export const livesLost = (run) => run.losses;
const PRIMAL = (run) => 1 + (bonusOf(run).primal || 0) / 100;
const FLAT = ['dmg', 'heal', 'shield', 'burn', 'poison', 'hpb', 'sell'];
function addPerm(run, m, key, v) {
  if (!m || !v) return;
  if (FLAT.includes(key)) v *= PRIMAL(run);
  m.perm = m.perm || {};
  m.perm[key] = rnd((m.perm[key] || 0) + v);
}
const cel = (run, x) => (run.celebrate = run.celebrate || []).push(x);
const useUp = (run, id) => { const i = run.trinkets.indexOf(id); if (i >= 0) run.trinkets.splice(i, 1); };

export function newRun(mode, seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0) {
  const r = makeRng(seed);
  const run = {
    v: 1, region: 'wild', mode, seed, rs: 0, day: 1, gold: 0, wins: 0, losses: 0, lives: RULES.startLives,
    trainers: [], trinkets: [], team: Array(RULES.teamSlots).fill(null), bench: Array(RULES.benchSlots).fill(null), shop: [],
    freeRerolls: 0, rerollBank: 0, uid: 1, giftQueue: [], eventQueue: [], shopBuff: { dmg: 0, toxicPoison: 0 }, pend: { fly: [], toxic: [] },
    onlyTier: null, phase: 'event', event: null, history: [], dmgTotal: {},
  };
  run.rs = r.state();
  startDay(run);
  return run;
}

export function rollInst(run, id, r, shiny) {
  const b = bonusOf(run);
  const sh = shiny || !!b.allShiny || r() < RULES.shinyChance;
  return { uid: run.uid++, id, lvl: 1, shiny: sh, evo: false, perm: {}, prog: {}, xtypes: [], copies: 1 };
}

export function owned(run) {
  const out = [];
  run.team.forEach((m, i) => m && out.push({ zone: 'team', i, m }));
  run.bench.forEach((m, i) => m && out.push({ zone: 'bench', i, m }));
  return out;
}
const slotsOf = (run, z) => (z === 'team' ? run.team : run.bench);

// ---------------------------------------------------------------- day flow
export function startDay(run) {
  beginAction(run);
  const r = rngOf(run);
  const b = bonusOf(run);
  run.bought = 0; run.coupon = false; run.sale = false; run.rigged = !!b.rigged;
  run.gold += income(run.day) + (b.income || 0) + (hasTrainer(run, 'farmer') ? 5 : 0);
  run.freeRerolls = hasTrainer(run, 'ranger') ? 1 : 0;
  // daily effects
  if (b.daySell) for (let k = 0; k < b.daySell / 8; k++) { const o = owned(run); if (o.length) addPerm(run, r.pick(o).m, 'sell', 8); }
  for (const { m } of owned(run)) if (m.id === 'scarab' && run.team.includes(m)) addPerm(run, m, 'sell', 20 * m.lvl);
  rollShop(run, r, true);
  if (run.shopLocked) { run.shopLocked = false; for (const o of run.shop) o.locked = false; } // a locked shop carries over one day
  run.rigged = false;
  for (const { m, zone } of owned(run)) if (m.id === 'squirrel') {
    for (const o of run.shop) if (o.mon) addPerm(run, o.mon, 'dmg', 50 * m.lvl);
    if (m.shiny) for (const x of run.team) if (x && hasType(x, 'grass')) addPerm(run, x, 'dmg', 50 * m.lvl);
  }
  // Legendary Eggs hatch at the start of their day (2 full days after the event)
  for (const o of owned(run)) if (o.m.id === 'legegg' && run.day >= (o.m.hatchDay || 0)) {
    const inst = rollInst(run, o.m.hatch, r); inst.shiny = inst.shiny || !!o.m.shiny;
    slotsOf(run, o.zone)[o.i] = inst; cel(run, { k: 'hatch', id: inst.id, lvl: 1 });
  }
  // events: the trainer on day 1, then days 5, 9, 13... The comeback event (after the 4th loss) comes first.
  const evs = [];
  if (run.comebackDue) { evs.push(makeComeback(run, r)); run.comebackDue = false; }
  if (isEventDay(run.day)) evs.push(makeEvent(run, r));
  run.event = evs.shift() || null; run.eventQueue = evs;
  run.phase = run.event ? 'event' : 'shop';
  save(run, r);
}

function shopTierWeights(run) {
  const b = bonusOf(run);
  let w = shopOdds(run);
  if (b.lureT1) w[0] *= 2;
  if (b.lureT12) { w[0] *= 1.5; w[1] *= 1.5; }
  if (b.vip) { w = w.map((x, i) => (i < 2 ? 0 : x)); if (!w.some(x => x > 0)) w = [0, 0, 1, 0, 0]; }
  if (run.rigged) { const top = shopRank(run) - 1; w = w.map((x, i) => (i === top ? 1 : 0)); }
  return w;
}
export function rollShop(run, r, keepLocked) {
  const n = shopSize(run), old = run.shop || [], next = [];
  let only = run.onlyTier && run.onlyTier.left > 0 ? run.onlyTier.tier : 0;
  for (let i = 0; i < n; i++) {
    if (keepLocked && old[i] && old[i].locked && old[i].mon) { next.push(old[i]); continue; }
    next.push({ mon: rollInst(run, drawMonId(run, r, only), r), locked: false });
  }
  if (run.legendNext) { // Rainbow Pheromone: a shiny tier 5
    const pool = MONS.filter(x => x.tier === 5);
    next[next.length - 1] = { mon: rollInst(run, r.pick(pool).id, r, true), locked: false };
    run.legendNext = false;
  }
  if (only) { run.onlyTier.left--; if (run.onlyTier.left <= 0) run.onlyTier = null; }
  run.shop = next;
}
function drawMonId(run, r, onlyTier) {
  if (!onlyTier && r() < RULES.copyBias) {
    const rank = shopRank(run);
    const mine = owned(run).filter(o => o.m.id !== 'legegg' && MON[o.m.id].tier <= rank && (o.m.lvl < 3 || o.m.id === 'duckling'));
    if (mine.length) return r.pick(mine).m.id;
  }
  const tier = onlyTier || 1 + r.weighted(shopTierWeights(run));
  const pool = MONS.filter(x => x.tier === tier);
  const hi = new Set(owned(run).filter(o => o.m.lvl >= 3 && o.m.id !== 'duckling').map(o => o.m.id));
  return pool[r.weighted(pool.map(x => (hi.has(x.id) ? 0.25 : 1)))].id;
}

// What a shop offer will be once bought (run-long shop buffs and shop trinkets included)
export function offerInst(run, i) {
  const o = run.shop[i]; if (!o || !o.mon) return null;
  const m = JSON.parse(JSON.stringify(o.mon));
  const b = bonusOf(run), sb = run.shopBuff || {};
  const add = (k, v) => { if (v) m.perm[k] = rnd((m.perm[k] || 0) + v); };
  add('dmg', (sb.dmg || 0) + (b.shopDmg || 0));
  if (hasType(m, 'toxic')) add('poison', (sb.toxicPoison || 0) + (b.shopToxicPoison || 0));
  if (hasType(m, 'fire')) add('burn', b.shopFireBurn || 0);
  add('spd', b.shopSpd || 0); add('pheal', b.shopHealP || 0); add('pshield', b.shopShieldP || 0);
  if (b.shopFly && !hasType(m, 'flying')) m.xtypes = [...(m.xtypes || []), 'flying'];
  return m;
}
export function offerPrice(run, i) {
  const o = run.shop[i]; if (!o || !o.mon) return 0;
  const def = MON[o.mon.id], b = bonusOf(run);
  let p = price(def) - (run.sale ? 5 : 0);
  if (hasType(offerInst(run, i), 'bug')) p -= b.bugOff || 0;
  if (b.freeT1 && !run.coupon && def.tier === 1) p = 0;
  return Math.max(0, p);
}

// ---------------------------------------------------------------- events
// Day 1: pick a trainer. Day 5: one of three events (40% / 40% / 20%). Days 9, 13, 17...: a placeholder event
// (mystery top-tier animal, a trinket pick, or gold). After the 4th loss: the comeback event (first).
const TIER_WORD = ['Junk', 'Common', 'Uncommon', 'Rare', 'Super Rare', 'Legendary', 'Mythical'];
export const eventNumber = (day) => Math.floor((day - 1) / 4);
export const eventGold = (day) => (day <= 5 ? 20 : day <= 9 ? 30 : day <= 13 ? 40 : 40 + 10 * (eventNumber(day) - 3));
const uniqueChoice = (run, id) => {
  const t = TRINKET[id];
  return run.trinkets.includes(id) ? null : { kind: 'trinket', id, icon: t.icon, title: t.name, desc: `Unique trinket: ${t.desc}` };
};
export function makeEvent(run, r) {
  if (!run.trainers.length) {
    const picks = r.shuffle(TRAINERS).slice(0, 3);
    return { title: 'Choose your trainer', trainer: true, choices: picks.map(t => ({ kind: 'trainer', id: t.id, icon: t.face, title: t.name, desc: t.perk })) };
  }
  const g = eventGold(run.day);
  const gold = { kind: 'gold', icon: '💰', title: `${g} gold`, desc: 'Take the money.', g };
  if (eventNumber(run.day) === 1) { // day 5
    const roll = r();
    if (roll < 0.4) return { title: 'Sparkle Spring', choices: [
      { kind: 'polish', icon: '✨', title: 'Polish', desc: 'Pick one of your animals: it becomes shiny for the rest of the run.', needsTarget: true, notShiny: true },
      uniqueChoice(run, 'prismcollar') || gold, gold] };
    if (roll < 0.8) return { title: 'Mysterious Nest', choices: [
      { kind: 'legegg', id: r.pick(MONS.filter(x => x.tier === 5)).id, icon: '🥚', title: 'Legendary Egg', desc: 'Hatches into a random tier 5 animal in 2 days. Until then it fights as an egg (1 damage, 10s).', needsRoom: true },
      uniqueChoice(run, 'ironfeed') || gold, gold] };
    return { title: 'Old Trainer', choices: [
      { kind: 'coach', icon: '🎓', title: 'Coaching', desc: 'Pick a level 1 animal: it becomes level 2.', needsTarget: true, lvl1: true },
      uniqueChoice(run, 'pocketwatch') || gold, gold] };
  }
  const top = shopRank(run), tier = Math.max(1, top - 2);
  return { title: r.pick(['Tracks by the river', 'A rustle in the tall grass', 'The ranger station is open', 'Dawn at the watering hole', 'Feathers on the trail', 'Something shiny in the mud']), choices: [
    { kind: 'mystery', id: r.pick(MONS.filter(x => x.tier === top)).id, icon: '❓', title: 'Mystery animal', desc: `A random tier ${top} animal. You find out which when you take it.`, needsRoom: true },
    { kind: 'pick', tier, icon: '🎁', title: 'Pick a trinket', desc: `Choose 1 of 3 ${TIER_WORD[tier]} (tier ${tier}) trinkets.` },
    gold] };
}
export function makeComeback(run, r) {
  const id = r.pick(MONS.filter(x => x.tier === 4)).id;
  const ls = TRINKET.laststand;
  const choices = [
    { kind: 'egg', id, icon: '🥚', title: 'Mystery egg', desc: 'A random tier 4 animal, already level 2. You find out which when it hatches.', needsRoom: true },
    { kind: 'pick4', icon: '🎁', title: 'Pick a trinket', desc: 'Choose 1 of 3 Super Rare (tier 4) trinkets.' },
  ];
  if (!run.trinkets.includes('laststand')) choices.push({ kind: 'trinket', id: 'laststand', icon: ls.icon, title: ls.name, desc: `Unique trinket: ${ls.desc.replace(' (Only from the comeback event.)', '')}` });
  return { title: 'Last life: a second wind', comeback: true, choices };
}
export function validTarget(run, c, m) { return !!m && m.id !== 'legegg' && !(c.notShiny && m.shiny) && !(c.lvl1 && m.lvl !== 1); }
export function choiceBlocked(run, c) {
  if (c.needsTarget && !owned(run).some(o => validTarget(run, c, o.m))) return c.notShiny ? 'Needs a non-shiny animal' : c.lvl1 ? 'Needs a level 1 animal' : 'Needs an animal';
  const anyRoom = run.team.includes(null) || run.bench.includes(null);
  if (c.needsRoom && (c.kind === 'egg' || c.kind === 'legegg') && !anyRoom) return 'No room';
  if (c.needsRoom && c.kind === 'mystery' && !hasRoomFor(run, c.id)) return 'No room';
  return null;
}
export function ensurePassable(run) {
  const ev = run.event;
  if (!ev || ev.trainer || ev.choices.some(c => c.pass)) return false;
  if (!ev.choices.every(c => choiceBlocked(run, c))) return false;
  ev.choices.push({ kind: 'gold', pass: true, icon: '🚪', title: 'Pass', desc: 'Nothing fits today. Take 10 gold and move on.', g: 10 });
  return true;
}
function applyTrainer(run, id, r) {
  run.trainers.push(id);
  if (id === 'keeper') for (let k = 0; k < 2; k++) addMon(run, rollInst(run, r.pick(MONS.filter(x => x.tier === 1)).id, r));
  if (id === 'vet') run.lives++;
  if (id === 'collector') { const pool = giftPool(run, 2); if (pool.length) gainTrinket(run, r.pick(pool).id); }
  if (id === 'ranger') run.freeRerolls++;
  if (id === 'scout') rollShop(run, r, true);
}
export function chooseEvent(run, idx, target) {
  beginAction(run);
  const c = run.event.choices[idx];
  if (!c) return { ok: false, msg: 'No choice' };
  const blocked = choiceBlocked(run, c);
  if (blocked) return { ok: false, msg: blocked };
  const r = rngOf(run);
  let msg = '';
  switch (c.kind) {
    case 'trainer': applyTrainer(run, c.id, r); msg = `${TRAINER[c.id].name} joins you!`; break;
    case 'gold': run.gold += c.g; msg = `+${c.g} gold`; break;
    case 'egg': { const inst = rollInst(run, c.id, r); inst.lvl = 2; const res = addMon(run, inst); msg = `It hatched: ${MON[c.id].name}!${res.merged ? ' It merged!' : ''}`; cel(run, { k: 'hatch', id: c.id, lvl: res.merged || 2 }); break; }
    case 'pick4': queueGift(run, 'comeback', 4); msg = 'Pick your trinket'; break;
    case 'pick': queueGift(run, 'event', c.tier); msg = 'Pick your trinket'; break;
    case 'mystery': { const inst = rollInst(run, c.id, r); const res = addMon(run, inst); msg = `It's a ${MON[c.id].name}!${res.merged ? ' It merged!' : ''}`; cel(run, { k: 'hatch', id: c.id, lvl: res.merged || 1 }); break; }
    case 'legegg': {
      const egg = { uid: run.uid++, id: 'legegg', lvl: 1, shiny: false, evo: false, perm: {}, prog: {}, xtypes: [], copies: 1, hatch: c.id, hatchDay: run.day + 2 };
      addMon(run, egg); msg = `A Legendary Egg! It hatches on day ${run.day + 2}.`; break;
    }
    case 'polish': case 'coach': {
      const t = target && slotsOf(run, target.zone)[target.i];
      if (!t || !validTarget(run, c, t)) return { ok: false, msg: 'Pick an animal' };
      if (c.kind === 'polish') { t.shiny = true; cel(run, { k: 'shiny', id: t.id }); msg = `${MON[t.id].name} is shiny now!`; }
      else {
        // re-add it as a level 2 so it can merge with another level 2 (any animal, Ducklings included)
        slotsOf(run, target.zone)[target.i] = null; t.lvl = 2;
        const res = addMon(run, t, target); msg = `${MON[t.id].name} trained up to level 2!${res.merged > 2 ? ` It merged into level ${res.merged}!` : ''}`;
        cel(run, { k: 'merge', id: t.id, lvl: 2 }); checkEvos(run);
      }
      break;
    }
    case 'trinket': gainTrinket(run, c.id); msg = `Got ${TRINKET[c.id].name}`; break;
  }
  save(run, r);
  run.event = (run.eventQueue || []).shift() || null;
  run.phase = run.event ? 'event' : 'shop';
  return { ok: true, msg };
}

// ---------------------------------------------------------------- merging
export function copiesNeeded(run, m) {
  if (m.id === 'duckling') return 2; // (same-level pairs, see addMon)
  if (m.id === 'legegg') return 99; // eggs never merge
  if (hasType(m, 'grass') && bonusOf(run).grassTwo) return 2;
  return 3;
}
export function hasRoomFor(run, id) {
  if (run.team.includes(null) || run.bench.includes(null)) return true;
  if (!id) return false;
  if (id === 'duckling') return owned(run).some(o => o.m.id === id && o.m.lvl === 1);
  const need = copiesNeeded(run, { id, xtypes: [] });
  return owned(run).filter(o => o.m.id === id && o.m.lvl === 1).length >= need - 1;
}
export function mergeInsts(run, list, lvl) {
  const perm = {}, prog = {};
  for (const x of list) {
    for (const [k, v] of Object.entries(x.perm || {})) perm[k] = Math.max(perm[k] ?? -1e9, v);
    for (const [k, v] of Object.entries(x.prog || {})) prog[k] = Math.max(prog[k] || 0, v);
  }
  const uid = run.uid++;
  if (run.dmgTotal) { let t = 0; for (const x of list) { t += run.dmgTotal[x.uid] || 0; delete run.dmgTotal[x.uid]; } if (t) run.dmgTotal[uid] = t; }
  return {
    uid, id: list[0].id, lvl, shiny: list.some(x => x.shiny), evo: list.some(x => x.evo), perm, prog,
    xtypes: [...new Set(list.flatMap(x => x.xtypes || []))], copies: list.reduce((a, x) => a + (x.copies || 1), 0),
  };
}
function onLevelUp(run, m, from) {
  const b = bonusOf(run);
  if (hasTrainer(run, 'breeder')) addPerm(run, m, 'spd', 10);
  if (b.mergeSpd) addPerm(run, m, 'spd', b.mergeSpd);
  if (m.lvl >= 3 && from < 3 && run.trinkets.includes('elixir')) { useUp(run, 'elixir'); m.lvl++; }
  for (const o of owned(run)) if (o.m.id === 'tadpole' && isEvo(o.m) && o.m !== m) { addPerm(run, o.m, 'dmg', 50); addPerm(run, o.m, 'heal', 50); }
  cel(run, { k: 'merge', id: m.id, lvl: m.lvl });
  // A merge gives a trinket of the animal's tier, but one player action never gives more than one
  // (merge chains, Elixir, Duckling cascades). beginAction() starts a new action.
  if (!run.actGift) { run.actGift = true; queueGift(run, 'merge', MON[m.id].tier); }
  checkEvos(run);
}
// Adds an animal (shop or event). 3 level-1 copies → level 2 (2 with Sun Lamp for Grass); two level 2s → level 3 (cap).
// Duckling: two copies of the same level merge into the next level, no cap. Returns { ok, merged, at }.
export function addMon(run, inst, dest) {
  if (inst.id === 'duckling') { // Duckling: merges only with a copy of the same level (1+1 → 2, 2+2 → 3, ...), no cap
    let cur = inst, at = null, merged = 0;
    for (;;) {
      const twin = owned(run).find(o => o.m.id === 'duckling' && o.m.lvl === cur.lvl && o.m !== cur);
      if (!twin) break;
      const here = at ? owned(run).find(o => o.m === cur) : null;
      if (here) slotsOf(run, here.zone)[here.i] = null;
      const into = here && here.zone === 'team' && twin.zone !== 'team' ? here : twin;
      const from = cur.lvl;
      const m = mergeInsts(run, [twin.m, cur], from + 1);
      slotsOf(run, twin.zone)[twin.i] = null;
      slotsOf(run, into.zone)[into.i] = m; onLevelUp(run, m, from);
      cur = m; at = { zone: into.zone, i: into.i }; merged = m.lvl;
    }
    if (at) return { ok: true, merged, at };
  }
  const need = copiesNeeded(run, inst);
  const same = owned(run).filter(o => o.m.id === inst.id && o.m.lvl === 1);
  if (inst.lvl === 1 && inst.id !== 'duckling' && same.length >= need - 1) {
    const parts = same.slice(0, need - 1);
    const into = parts.find(p => p.zone === 'team') || parts[0];
    for (const p of parts) slotsOf(run, p.zone)[p.i] = null;
    const m = mergeInsts(run, [...parts.map(p => p.m), inst], 2);
    slotsOf(run, into.zone)[into.i] = m; onLevelUp(run, m, 1);
    const up = checkUp(run, m, into);
    return { ok: true, merged: up ? up.lvl : 2, at: up ? up.at : into };
  }
  let spot = null;
  if (dest && !slotsOf(run, dest.zone)[dest.i]) spot = dest;
  if (!spot) { const i = run.team.indexOf(null); if (i >= 0) spot = { zone: 'team', i }; }
  if (!spot) { const i = run.bench.indexOf(null); if (i >= 0) spot = { zone: 'bench', i }; }
  if (!spot) return { ok: false, msg: 'No room on team or bench' };
  slotsOf(run, spot.zone)[spot.i] = inst;
  if (inst.lvl === 2) { const up = checkUp(run, inst, spot); if (up) return { ok: true, merged: up.lvl, at: up.at }; }
  return { ok: true, merged: 0, at: spot };
}
function checkUp(run, m, at) {
  if (m.lvl !== 2 || m.id === 'duckling') return null;
  const other = owned(run).find(o => o.m.id === m.id && o.m.lvl === 2 && o.m.uid !== m.uid);
  if (!other) return null;
  const here = owned(run).find(o => o.m.uid === m.uid);
  const into = here.zone === 'team' ? here : (other.zone === 'team' ? other : here);
  slotsOf(run, here.zone)[here.i] = null; slotsOf(run, other.zone)[other.i] = null;
  const up = mergeInsts(run, [m, other.m], 3);
  slotsOf(run, into.zone)[into.i] = up; onLevelUp(run, up, 2);
  return { lvl: up.lvl, at: { zone: into.zone, i: into.i } };
}
export function checkEvos(run) {
  for (const { m } of owned(run)) if (evoReady(m)) { m.evo = true; cel(run, { k: 'evo', id: m.id }); }
}

// ---------------------------------------------------------------- trinkets and gifts
export function giftPool(run, tier) {
  return TRINKETS.filter(t => t.tier === tier && !t.special && !(t.unique && run.trinkets.includes(t.id)));
}
// gain a trinket (any source outside battle): fires "when you gain a trinket" abilities
function trinketArrives(run, id) { // effects that happen once, when a trinket arrives
  const t = TRINKET[id];
  if (t.fx.rerolls) run.rerollBank += t.fx.rerolls;
  if (t.fx.mask) { useUp(run, id); queueTrainerPick(run); }
  if (t.fx.onlyTier) { useUp(run, id); run.onlyTier = { tier: t.fx.onlyTier, left: 5 }; }
  if (t.fx.shinyLegend) { useUp(run, id); run.legendNext = true; }
  if (t.fx.grassTwo) mergeSweep(run);
}
// merge copies that became mergeable without a purchase (Sun Lamp makes Grass merge at 2 copies)
export function mergeSweep(run) {
  for (let guard = 0; guard < 12; guard++) {
    const groups = {};
    for (const o of owned(run)) if (o.m.lvl === 1 && o.m.id !== 'duckling') (groups[o.m.id] = groups[o.m.id] || []).push(o);
    const id = Object.keys(groups).find(k => groups[k].length >= copiesNeeded(run, groups[k][0].m));
    if (!id) return;
    const parts = groups[id].slice(0, copiesNeeded(run, groups[id][0].m));
    const into = parts.find(p => p.zone === 'team') || parts[0];
    for (const p of parts) slotsOf(run, p.zone)[p.i] = null;
    const m = mergeInsts(run, parts.map(p => p.m), 2);
    slotsOf(run, into.zone)[into.i] = m; onLevelUp(run, m, 1); checkUp(run, m, into);
  }
}
export function gainTrinket(run, id, quiet) {
  const t = TRINKET[id]; if (!t) return;
  run.trinkets.push(id);
  if (!quiet) cel(run, { k: 'gift', id });
  trinketArrives(run, id);
  for (const { m } of owned(run)) {
    if (m.id === 'magpie') addPerm(run, m, 'dmg', 50 * m.lvl);
    if (m.id === 'pitviper') addPerm(run, m, 'poison', 4 * m.lvl);
    if (m.id === 'bowerchick' && !m.evo) { m.prog = m.prog || {}; m.prog.trinkets = (m.prog.trinkets || 0) + 1; }
  }
  checkEvos(run);
}
function queueTrainerPick(run) {
  const r = rngOf(run);
  const opts = r.shuffle(TRAINERS.filter(t => !run.trainers.includes(t.id))).slice(0, 3).map(t => t.id);
  save(run, r);
  if (opts.length) run.giftQueue.push({ kind: 'trainer', options: opts });
}
function randomTrinket(run, r, tier) {
  for (let t = tier; t >= 1; t--) { const p = giftPool(run, t); if (p.length) return r.pick(p).id; }
  return r.pick(JUNK);
}
export function beginAction(run) { run.actGift = false; }
export function queueGift(run, why, tier) { run.giftQueue.push({ kind: 'gift', why, tier: tier || null, options: null }); }
// fills the first queued gift lazily (uses the run's saved RNG once)
export function currentGift(run) {
  const q = run.giftQueue && run.giftQueue[0];
  if (!q) return null;
  if (q.kind === 'gift' && !q.options) {
    const r = rngOf(run);
    const b = bonusOf(run);
    let tier = q.tier || shopRank(run);
    if (b.mapNext) { tier = Math.min(6, tier + 1); useUp(run, 'oldmap'); }
    const n = RULES.giftOptions + (hasTrainer(run, 'gambler') ? 1 : 0);
    let pool = r.shuffle(giftPool(run, tier));
    for (const d of [-1, 1, -2, 2, -3]) { if (pool.length >= n) break; const t = tier + d; if (t >= 1 && t <= 6) pool = pool.concat(r.shuffle(giftPool(run, t)).filter(x => !pool.includes(x))); }
    q.options = pool.slice(0, n).map(t => t.id); q.tier = tier;
    q.greedy = !!b.greedyNext; if (q.greedy) useUp(run, 'mitts');
    save(run, r);
    if (!q.options.length) { run.giftQueue.shift(); return currentGift(run); }
  }
  return q;
}
export function chooseGift(run, id) {
  beginAction(run);
  const q = currentGift(run);
  if (!q || !q.options.includes(id)) return { ok: false, msg: 'Not an option' };
  run.giftQueue.shift();
  if (q.kind === 'trainer') { const r = rngOf(run); applyTrainer(run, id, r); save(run, r); return { ok: true, msg: `${TRAINER[id].name} joins you!` }; }
  const ids = q.greedy ? q.options : [id];
  for (const x of ids) {
    const b = bonusOf(run), t = TRINKET[x];
    let extra = 0;
    if (!t.unique) {
      extra += b.dupAll || 0;
      if (run.trinkets.includes('tripseed')) { extra += 2; useUp(run, 'tripseed'); } else if (run.trinkets.includes('twinseed')) { extra += 1; useUp(run, 'twinseed'); }
    }
    for (let k = 0; k <= extra; k++) gainTrinket(run, x, k > 0);
  }
  return { ok: true, msg: q.greedy ? 'Took every trinket!' : `Got ${TRINKET[id].name}!` };
}

// ---------------------------------------------------------------- shop actions
const runCtx = (run) => ({
  team: run.team, livesLost: livesLost(run),
  addPerm: (x, k, v) => addPerm(run, x, k, v),
  levelUp: (x, n) => {
    const from = x.lvl; x.lvl += n;
    if (x.lvl >= 3 && from < 3 && run.trinkets.includes('elixir')) { useUp(run, 'elixir'); x.lvl++; }
    cel(run, { k: 'merge', id: x.id, lvl: x.lvl }); checkEvos(run);
  },
  trinkets: (tier, n) => { const r = rngOf(run); for (let k = 0; k < n; k++) gainTrinket(run, randomTrinket(run, r, tier)); save(run, r); },
  fx: (o) => applyRunFx(run, o),
});
function applyRunFx(run, o) {
  if (o.k === 'shopDmg') run.shopBuff.dmg = rnd((run.shopBuff.dmg || 0) + o.v);
  if (o.k === 'shopToxic') run.shopBuff.toxicPoison = rnd((run.shopBuff.toxicPoison || 0) + o.v);
  if (o.k === 'nextFly') run.pend.fly.push({ v: o.v, src: o.src });
  if (o.k === 'nextToxic') run.pend.toxic.push({ v: o.v, n: o.n, src: o.src });
}
export function buy(run, shopIdx, dest) {
  beginAction(run);
  const offer = run.shop[shopIdx];
  if (!offer || !offer.mon) return { ok: false, msg: 'Nothing there' };
  const cost = offerPrice(run, shopIdx);
  if (run.gold < cost) return { ok: false, msg: `Need ${cost} gold` };
  const def = MON[offer.mon.id], b = bonusOf(run);
  const inst = offerInst(run, shopIdx);
  if (b.freeT1 && !run.coupon && def.tier === 1) run.coupon = true;
  // one-shot gifts waiting for the next purchase
  const pend = [];
  if (hasType(inst, 'flying') && run.pend.fly.length) { for (const f of run.pend.fly) inst.perm.multi = (inst.perm.multi || 0) + f.v; run.pend.fly = []; pend.push('+Multicast'); }
  if (run.pend.toxic.length) {
    const z = run.pend.toxic[0];
    if (!inst.xtypes.includes('toxic') && !MON[inst.id].types.includes('toxic')) inst.xtypes.push('toxic');
    inst.perm.poison = rnd((inst.perm.poison || 0) + z.v); z.n--; if (z.n <= 0) run.pend.toxic.shift(); pend.push('infected: Toxic');
  }
  if (b.nextSpd) { inst.perm.spd = rnd((inst.perm.spd || 0) + b.nextSpd); useUp(run, 'whistle'); }
  if (b.firstDmg && !run.bought) inst.perm.dmg = rnd((inst.perm.dmg || 0) + b.firstDmg);
  if (b.tonic) { inst.lvl = 2; useUp(run, 'tonic'); }
  if (inst.id === 'magpie' && inst.shiny) inst.perm.dmg = rnd((inst.perm.dmg || 0) + 50 * run.trinkets.length);
  const res = addMon(run, inst, dest);
  if (!res.ok) { return res; }
  run.gold -= cost; run.bought = (run.bought || 0) + 1;
  run.shop[shopIdx] = { mon: null, locked: false };
  const at = res.at && slotsOf(run, res.at.zone)[res.at.i];
  // On Bought (Echo Shell repeats it) and "when you buy a Bug" reactions
  if (at && BOUGHT[at.id]) for (let k = 0; k <= (b.echoBought || 0); k++) BOUGHT[at.id](at, runCtx(run));
  if (hasType(inst, 'bug')) for (const { m } of owned(run)) if (m.id === 'centipede' && m !== at) addPerm(run, m, 'spd', 10 * m.lvl);
  checkEvos(run);
  return { ok: true, merged: res.merged, at: res.at, msg: (res.merged ? `${def.name} reached level ${res.merged}!` : `Bought ${def.name}`) + (pend.length ? ` (${pend.join(', ')})` : '') };
}

// copies an animal of this level stands for: 1 / 3 / 6, then +3 per extra level (Elixir, Mantis); Duckling 1 / 2 / 4 / 8...
export function levelCopies(m) {
  const L = Math.max(1, m.lvl || 1);
  if (m.id === 'duckling') return 2 ** (L - 1);
  return L === 1 ? 1 : L === 2 ? 3 : 6 + 3 * (L - 3);
}
export function sellValue(run, m) {
  if (m.id === 'legegg') return 0;
  const v = sellPerCopy(MON[m.id]) * Math.max(m.copies || 1, levelCopies(m)) + Math.round((m.perm && m.perm.sell) || 0);
  return m.id === 'scarab' && m.shiny ? v * 2 : v;
}
export function sell(run, zone, i) {
  const slots = slotsOf(run, zone), m = slots[i];
  if (!m) return { ok: false, msg: 'Empty' };
  const v = sellValue(run, m);
  run.gold += v; slots[i] = null;
  run.pend.fly = run.pend.fly.filter(f => f.src !== m.uid);
  run.pend.toxic = run.pend.toxic.filter(f => f.src !== m.uid);
  return { ok: true, msg: `Sold ${MON[m.id].name} for ${v}` };
}
export function move(run, from, to) {
  const a = slotsOf(run, from.zone), b = slotsOf(run, to.zone);
  const tmp = a[from.i]; a[from.i] = b[to.i]; b[to.i] = tmp;
  return { ok: true };
}
export const rerollCostNow = (run) => ((run.freeRerolls > 0 || run.rerollBank > 0) ? 0 : RULES.rerollCost);
export function reroll(run) {
  // a locked shop: the first press only unlocks it, so a locked shop is never rerolled by accident
  if (run.shopLocked) { setShopLock(run, false); return { ok: true, unlocked: true }; }
  const c = rerollCostNow(run);
  if (run.gold < c) return { ok: false, msg: `Need ${c} gold` };
  if (run.freeRerolls > 0) run.freeRerolls--; else if (run.rerollBank > 0) run.rerollBank--; else run.gold -= c;
  const r = rngOf(run); rollShop(run, r, true); save(run, r);
  return { ok: true };
}
// The lock covers the whole shop: everything left in it carries over to the next day.
export function setShopLock(run, on) { run.shopLocked = !!on; for (const o of run.shop) o.locked = !!on && !!o.mon; }
export function toggleLock(run) { setShopLock(run, !run.shopLocked); }

// ---------------------------------------------------------------- battle prep
export const maxHpFor = (day) => teamHp(day);
export function battleTeamFromSnap(s) {
  return { mons: s.team, maxHp: teamHp(s.day), trinkets: s.trinkets || [], wins: s.wins || 0, livesLost: s.losses || 0 };
}
// shown "Power": a plain sum of an animal's battle-start numbers (for fun; ranked uses the hidden rating)
export const monPower = (x) => (x.dmg + x.heal + x.shield + x.burn * 3 + x.poison * 5) * x.multi;
export function teamPreview(run) {
  return previewTeam(battleTeamFromSnap({ day: run.day, team: run.team, trinkets: run.trinkets, wins: run.wins, losses: run.losses }));
}
export function runPower(run) {
  const pv = teamPreview(run);
  return Math.round(pv.units.reduce((a, u) => a + (u ? monPower(u) : 0), 0));
}
export function snapshot(run, name) {
  const s = {
    name, day: run.day, wins: run.wins, losses: run.losses, trainers: run.trainers.slice(), trinkets: run.trinkets.slice(),
    team: run.team.map(m => m ? JSON.parse(JSON.stringify({ uid: m.uid, id: m.id, lvl: m.lvl, shiny: m.shiny, evo: m.evo, perm: m.perm, xtypes: m.xtypes, prog: m.prog && Object.keys(m.prog).length ? m.prog : undefined, hatch: m.hatch })) : null),
  };
  s.power = runPower(run);
  return s;
}

// Apply a battle result (res = simulate(...) with the player as side 0).
export function finishBattle(run, res, opp) {
  const won = res.winner === 0;
  const sum = { won, day: run.day, gold: 0, notes: [] };
  const out = res.out[0];
  const byUid = new Map(owned(run).map(o => [o.m.uid, o.m]));
  for (const [uid, d] of Object.entries(out.perm)) { const m = byUid.get(Number(uid)); if (m) for (const [k, v] of Object.entries(d)) m.perm[k] = rnd((m.perm[k] || 0) + v); }
  for (const [uid, n] of Object.entries(out.lvl)) { const m = byUid.get(Number(uid)); if (m) { m.lvl += n; if (n > 0) sum.notes.push(`${MON[m.id].name} is level ${m.lvl} now`); } }
  for (const [uid, p] of Object.entries(out.prog)) { const m = byUid.get(Number(uid)); if (m) { m.prog = m.prog || {}; for (const [k, v] of Object.entries(p)) m.prog[k] = (m.prog[k] || 0) + v; } }
  for (const id of out.lost) useUp(run, id);
  for (const id of out.trinkets) { run.trinkets.push(id); cel(run, { k: 'gift', id }); trinketArrives(run, id); }
  for (const o of out.fx) applyRunFx(run, o);
  const b = bonusOf(run);
  if (won) {
    run.wins++;
    for (let i = 0; i < 6; i++) { const m = run.team[i]; if (m && VICTORY[m.id] && (m.id !== 'leveret' || isEvo(m))) VICTORY[m.id](m, runCtx(run)); }
    if (b.winDmg) for (const m of run.team) if (m) addPerm(run, m, 'dmg', b.winDmg);
    if (b.winGold) { run.gold += b.winGold; sum.gold += b.winGold; }
  } else {
    run.losses++; run.lives--;
    if (run.losses === 4 && run.lives > 0) run.comebackDue = true;
    for (let i = 0; i < 6; i++) {
      const m = run.team[i];
      if (m && m.id === 'baboon') for (const p of adjacent(i)) { const o = run.team[p]; if (o && VICTORY[o.id] && (o.id !== 'leveret' || isEvo(o))) for (let k = 0; k < m.lvl; k++) VICTORY[o.id](o, runCtx(run)); }
    }
    const r = rngOf(run);
    if (b.lossGift) { useUp(run, 'bone'); gainTrinket(run, randomTrinket(run, r, shopRank(run))); }
    if (b.lossLegend) gainTrinket(run, randomTrinket(run, r, 5));
    save(run, r);
  }
  if (b.interest) { const g = Math.floor(run.gold / 10) * b.interest; run.gold += g; sum.gold += g; }
  checkEvos(run);
  run.history.push({ day: run.day, won, opp: opp ? opp.name : '?', t: Math.round(res.t * 10) / 10, power: runPower(run) });
  if (run.wins >= RULES.winsToChampion) { run.phase = 'over'; run.result = 'champion'; }
  else if (run.lives <= 0) { run.phase = 'over'; run.result = 'out'; }
  else { run.day++; startDay(run); }
  return sum;
}

// Opponents come from the evolved library; every snapshot has pct = its strength percentile among that day's teams.
// Ranked aims at a percentile set by your rank; normal mode never shows the weakest 30% (nor the top 35%, the evolved elite).
export const RANK_TARGET = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.97];
export const NORMAL_FLOOR = 0.3, NORMAL_CEIL = 0.65;
export function pickOpponent(run, library, rankIndex = 0) {
  const r = rngOf(run);
  const days = Object.keys(library).map(Number).sort((a, b) => a - b);
  let d = run.day;
  while (d > 1 && !(library[d] && library[d].length)) d--;
  const pool = library[d] || library[days[0]] || [];
  const pct = (x) => (x.pct ?? 0.5);
  let pick;
  if (run.mode === 'ranked') {
    const target = RANK_TARGET[Math.max(0, Math.min(RANK_TARGET.length - 1, rankIndex))];
    const sorted = pool.slice().sort((a, b) => Math.abs(pct(a) - target) - Math.abs(pct(b) - target));
    pick = r.pick(sorted.slice(0, 5));
  } else {
    const ok = pool.filter(x => pct(x) >= NORMAL_FLOOR && pct(x) <= NORMAL_CEIL);
    pick = r.pick(ok.length ? ok : pool);
  }
  save(run, r);
  return { ...pick, day: run.day };
}
export const seedFor = (s) => hash(String(s));
