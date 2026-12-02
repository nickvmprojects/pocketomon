// Smart Wildlands bot ("brain"): a genome of preferences + simulation-tested decisions.
// Every buy, gift, event pick and layout is tested against a small panel of strong opponents for that day,
// aiming at the shortest kill time. The genome supplies what simulation can't see: long-term plans
// (which animals to collect for merges/synergies, how much to reroll, how much gold to keep).
import { MON, MONS, TRINKET, RULES } from './data.js?v=0.8.5';
import * as R from './run.js?v=0.8.5';
import { simulate } from './battle.js?v=0.8.5';
import { hasType, typesOf } from './abil.js?v=0.8.5';

export const ARCHES = ['rock', 'toxic', 'fire', 'water', 'grass', 'bug', 'ghost', 'flying', 'dragon', 'brawler', 'hoarder', 'duck', 'none'];
// extra plans the type list misses (the user's expected power pairs are seeded on purpose)
const CORE = {
  rock: ['tortoise', 'goat', 'rhino', 'elephant'],
  toxic: ['conesnail', 'dartfrog', 'cobra', 'stonefish'],
  duck: ['duckling', 'goldfish', 'whale'],
  brawler: ['mantis', 'baboon', 'grizzly'],
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function seedGenome(r, arch = r.pick(ARCHES)) {
  const pri = {};
  for (const m of MONS) {
    let p = (r() - 0.5) * 1.2;
    if (arch === 'duck' ? m.types.includes('water') : m.types.includes(arch)) p += 2.5;
    if ((CORE[arch] || []).includes(m.id)) p += 2;
    pri[m.id] = Math.round(p * 100) / 100;
  }
  return {
    arch, pri, mergeG: 2 + r() * 6, priW: 0.5 + r() * 2.5, thr: -1 + r() * 3, rerolls: r.int(7), save: r.int(16),
    goldVal: 0.3 + r() * 1.2, eggVal: 4 + r() * 8, ecoEarly: r() * 4,
  };
}
export function mutate(g, r, rate = 1) {
  const c = JSON.parse(JSON.stringify(g));
  for (const k of Object.keys(c.pri)) if (r() < 0.15 * rate) c.pri[k] = Math.round(clamp(c.pri[k] + (r() - 0.5) * 2.4, -3, 6) * 100) / 100;
  if (r() < 0.06 * rate) { const n = seedGenome(r); c.arch = n.arch; for (const k of Object.keys(c.pri)) c.pri[k] = Math.round((c.pri[k] + n.pri[k]) * 50) / 100; }
  const jig = (k, a, b, s) => { if (r() < 0.3 * rate) c[k] = clamp(c[k] + (r() - 0.5) * s, a, b); };
  jig('mergeG', 0, 10, 2); jig('priW', 0.2, 4, 0.8); jig('thr', -3, 4, 1.2); jig('save', 0, 25, 6); jig('goldVal', 0.1, 2, 0.4); jig('eggVal', 0, 14, 3); jig('ecoEarly', 0, 6, 1.5);
  if (r() < 0.3 * rate) c.rerolls = clamp(c.rerolls + r.int(3) - 1, 0, 8);
  return c;
}
export function cross(a, b, r) {
  const c = JSON.parse(JSON.stringify(a));
  for (const k of Object.keys(c.pri)) if (r() < 0.5) c.pri[k] = b.pri[k];
  for (const k of ['mergeG', 'priW', 'thr', 'rerolls', 'save', 'goldVal', 'eggVal', 'ecoEarly']) if (r() < 0.5) c[k] = b[k];
  if (r() < 0.5) c.arch = b.arch;
  return c;
}

// ------------------------------------------------------------------ evaluation
// score of a team vs the panel: a win scores 100 minus seconds taken; a loss scores the share of enemy HP removed.
const cache = new Map();
export function evalRun(run, panel, team = run.team) {
  const me = R.battleTeamFromSnap({ day: run.day, team, trinkets: run.trinkets, wins: run.wins, losses: run.losses });
  const key = JSON.stringify([team.map(m => m && [m.id, m.lvl, m.shiny, m.evo, m.perm, m.xtypes]), run.trinkets, run.wins, run.losses, run.day, panel.id]);
  const hit = cache.get(key); if (hit !== undefined) return hit;
  let tot = 0;
  panel.teams.forEach((foe, i) => {
    const res = simulate(me, foe, { seed: 911 + i });
    tot += res.winner === 0 ? 100 - res.t + (res.hp[0] / res.maxHp[0]) * 5 : (1 - res.hp[1] / res.maxHp[1]) * 55;
  });
  const v = tot / Math.max(1, panel.teams.length);
  if (cache.size > 40000) cache.clear();
  cache.set(key, v);
  return v;
}
const clone = (run) => structuredClone(run);
const instValue = (m) => MON[m.id].cost * (1 + 0.9 * (m.lvl - 1)) * (m.shiny ? 1.2 : 1) + ((m.perm && m.perm.dmg) || 0) * 0.15;

// ------------------------------------------------------------------ layout: hill-climb positions and bench swaps
export function arrangeSmart(run, panel) {
  const all = R.owned(run).map(o => o.m);
  let team = run.team.slice();
  // fill empty team slots from the bench, best first
  const bench = all.filter(m => !team.includes(m)).sort((a, b) => instValue(b) - instValue(a));
  for (let i = 0; i < 6 && bench.length; i++) if (!team[i]) team[i] = bench.shift();
  let best = evalRun(run, panel, team);
  for (let pass = 0; pass < 2; pass++) {
    let improved = false;
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) {
      if (!team[a] && !team[b]) continue;
      const t = team.slice(); [t[a], t[b]] = [t[b], t[a]];
      const s = evalRun(run, panel, t);
      if (s > best + 0.05) { best = s; team = t; improved = true; }
    }
    for (const m of all.filter(x => !team.includes(x))) for (let a = 0; a < 6; a++) {
      const t = team.slice(); t[a] = m;
      const s = evalRun(run, panel, t);
      if (s > best + 0.05) { best = s; team = t; improved = true; }
    }
    if (!improved) break;
  }
  run.team = team;
  const rest = all.filter(m => !team.includes(m)).sort((a, b) => instValue(b) - instValue(a));
  run.bench = Array(RULES.benchSlots).fill(null);
  rest.slice(0, RULES.benchSlots).forEach((m, i) => { run.bench[i] = m; });
  return best;
}
// cheap layout for trial buys: keep the team, drop new arrivals into empty slots or over the weakest
function quickPlace(run) {
  const all = R.owned(run).map(o => o.m);
  const team = run.team.slice();
  const out = all.filter(m => !team.includes(m)).sort((a, b) => instValue(b) - instValue(a));
  for (const m of out) {
    let i = team.indexOf(null);
    if (i < 0) { let w = -1, wv = 1e9; team.forEach((x, k) => { const v = instValue(x); if (v < wv) { wv = v; w = k; } }); if (instValue(m) > wv) i = w; }
    if (i >= 0) team[i] = m;
  }
  run.team = team;
}

// ------------------------------------------------------------------ gifts / events
function giftScore(run, g, id) {
  const t = TRINKET[id]; if (!t) return 0; const f = t.fx || {};
  let s = 0;
  if (run.day < 7 && (f.income || f.interest || f.winGold)) s += g.ecoEarly;
  return s;
}
export function pickGiftsSmart(run, g, panel, r) {
  for (let guard = 0; guard < 12; guard++) {
    const q = R.currentGift(run); if (!q) return;
    let id = q.options[0], bs = -1e9;
    for (const o of q.options) {
      const c = clone(run); R.chooseGift(c, o);
      const s = evalRun(c, panel) + giftScore(run, g, o) + r() * 0.1;
      if (s > bs) { bs = s; id = o; }
    }
    R.chooseGift(run, id);
  }
}
const TRAINER_VAL = { farmer: 6, scout: 6, keeper: 5, gambler: 4, breeder: 3, collector: 5, ranger: 4, vet: 4 };
export function eventSmart(run, g, panel, r) {
  const ev = run.event; if (!ev) return;
  R.ensurePassable(run);
  const base = evalRun(run, panel);
  let best = 0, bs = -1e9;
  ev.choices.forEach((c, i) => {
    if (R.choiceBlocked(run, c)) return;
    let s;
    if (c.kind === 'gold') s = c.g * g.goldVal * 0.25;
    else if (c.kind === 'egg' || c.kind === 'legegg') s = g.eggVal + (c.kind === 'legegg' ? 2 : 0);
    else if (c.kind === 'trainer') s = TRAINER_VAL[c.id] || 3;
    else {
      const t = clone(run);
      R.chooseEvent(t, i, targetFor(t, c));
      pickGiftsSmart(t, g, panel, r);
      quickPlace(t);
      s = evalRun(t, panel) - base + (c.kind === 'pick4' ? 4 : 2);
    }
    s += r() * 0.5;
    if (s > bs) { bs = s; best = i; }
  });
  const c = ev.choices[best];
  R.chooseEvent(run, best, targetFor(run, c));
}
function targetFor(run, c) {
  if (!c || !c.needsTarget) return undefined;
  const top = R.owned(run).filter(o => R.validTarget(run, c, o.m)).sort((a, b) => instValue(b.m) - instValue(a.m))[0];
  return top ? { zone: top.zone, i: top.i } : undefined;
}

// ------------------------------------------------------------------ shop
function sellWorst(run) {
  const w = R.owned(run).filter(x => x.zone === 'bench').sort((a, b) => instValue(a.m) - instValue(b.m))[0]
    || R.owned(run).sort((a, b) => instValue(a.m) - instValue(b.m))[0];
  if (w) R.sell(run, w.zone, w.i);
}
function prior(run, g, id) {
  const copies = R.owned(run).filter(x => x.m.id === id).length;
  return g.pri[id] + (copies ? g.mergeG * (1 + copies * 0.5) : 0) + MON[id].tier * 0.4;
}
export function shopSmart(run, g, panel, r) {
  pickGiftsSmart(run, g, panel, r);
  let rolls = 0;
  for (let guard = 0; guard < 30; guard++) {
    const base = evalRun(run, panel);
    const cands = [];
    run.shop.forEach((o, i) => { if (o.mon && R.offerPrice(run, i) <= run.gold) cands.push({ i, id: o.mon.id, p: prior(run, g, o.mon.id) }); });
    cands.sort((a, b) => b.p - a.p);
    let pick = null, ps = -1e9;
    for (const c of cands.slice(0, 3)) {
      const t = clone(run);
      if (!R.hasRoomFor(t, c.id)) sellWorst(t);
      if (!R.buy(t, c.i).ok) continue;
      pickGiftsSmart(t, g, panel, r); quickPlace(t);
      const gain = evalRun(t, panel) - base + c.p * g.priW;
      if (gain > ps) { ps = gain; pick = c; }
    }
    const spare = run.gold - (pick ? R.offerPrice(run, pick.i) : 0);
    if (pick && ps > g.thr && (spare >= Math.min(g.save, 3 * run.day) || ps > g.thr + 8)) {
      if (!R.hasRoomFor(run, pick.id)) sellWorst(run);
      if (R.buy(run, pick.i).ok) { pickGiftsSmart(run, g, panel, r); quickPlace(run); continue; }
    }
    if (rolls < g.rerolls && run.gold >= R.rerollCostNow(run) + 8) { R.reroll(run); rolls++; continue; }
    break;
  }
  pickGiftsSmart(run, g, panel, r);
  return arrangeSmart(run, panel);
}
export function daySmart(run, g, panel, r) {
  for (let k = 0; k < 3 && run.phase === 'event'; k++) eventSmart(run, g, panel, r);
  pickGiftsSmart(run, g, panel, r);
  return shopSmart(run, g, panel, r);
}
export { hasType };

// ------------------------------------------------------------------ build labels (Lab report, meta report)
// A team gets every tag that fits: engines first, then a dominant type (3+ animals of it).
export function buildTags(team, trinkets = []) {
  const t = team.filter(Boolean), ids = t.map(m => m.id), n = (id) => ids.filter(x => x === id).length;
  const ty = (k) => t.filter(m => typesOf(m).includes(k)).length, out = [];
  const duck = t.find(m => m.id === 'duckling'); if (duck && duck.lvl >= 3) out.push('Big Duckling');
  if (n('eagle') >= 2) out.push('Eagle stack');
  if (trinkets.length >= 25) out.push('Trinket hoard');
  if (ids.includes('goat') && ty('rock') >= 2) out.push('Goat + Rock');
  if (ty('toxic') >= 3 || n('conesnail') >= 2) out.push('Poison');
  if (t.find(m => m.id === 'mantis' && m.lvl >= 4)) out.push('Mantis climb');
  const types = ['rock', 'fire', 'water', 'grass', 'bug', 'ghost', 'flying', 'dragon', 'brawler', 'hoarder'];
  let best = null, bc = 2; for (const k of types) { const c = ty(k); if (c > bc) { bc = c; best = k; } }
  if (best && !(best === 'toxic')) out.push(best[0].toUpperCase() + best.slice(1) + ' team');
  return out.length ? out : ['Mixed'];
}
