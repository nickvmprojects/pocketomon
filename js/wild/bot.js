// Wildlands bots: play a run like a player would. A third are "tryhards" that test buys and layouts by simulation
// (the user wants bots as strong as real players, so ranked stays challenging).
import { MON, MONS, TRINKET, RULES, TRAINERS } from './data.js?v=0.8.5';
import * as R from './run.js?v=0.8.5';
import { simulate } from './battle.js?v=0.8.5';
import { hasType, typesOf } from './abil.js?v=0.8.5';

export function makeProfile(r, tryhard = false) {
  return { tryhard, greed: 0.3 + r() * 0.5, favType: r.pick(Object.keys({ brawler: 1, grass: 1, water: 1, fire: 1, hoarder: 1, bug: 1, ghost: 1, toxic: 1, rock: 1, flying: 1, dragon: 1 })), rerolls: tryhard ? 4 : 1 + r.int(2) };
}

// quick strength test: fight a par opponent sized for this day. Higher is better.
function evalTeam(run, team) {
  const me = R.battleTeamFromSnap({ day: run.day, team, trinkets: run.trinkets, wins: run.wins, losses: run.losses });
  const hp = me.maxHp;
  const foe = { mons: [null, null, null, null, null, null], maxHp: hp, trinkets: [], par: hp / 16 };
  const res = simulate(me, foe, {});
  if (res.winner === 0) return 100 - res.t + res.hp[0] / me.maxHp * 5;
  return (1 - res.hp[1] / res.maxHp[1]) * 50;
}
const instValue = (m) => {
  const def = MON[m.id];
  return def.cost * (1 + 0.9 * (m.lvl - 1)) * (m.shiny ? 1.2 : 1) + ((m.perm && m.perm.dmg) || 0) * 0.15;
};

export function botEvent(run, r, prof) {
  const ev = run.event; if (!ev) return;
  R.ensurePassable(run);
  let best = -1, bestS = -1e9;
  ev.choices.forEach((c, i) => {
    if (R.choiceBlocked(run, c)) return;
    let s = r() * 2;
    if (c.kind === 'trainer') s += { farmer: 6, scout: 6, keeper: 5, gambler: 4, breeder: 3, collector: 5, ranger: 4, vet: 4 }[c.id] || 3;
    else if (c.kind === 'wild') s += 6 + MON[c.id].tier;
    else if (c.kind === 'egg') s += 9;
    else if (c.kind === 'gold') s += c.g / 5;
    else if (c.kind === 'trinket') s += 5 + TRINKET[c.id].tier + (c.id === 'laststand' ? 3 : 0);
    else if (c.kind === 'pick4') s += 9;
    else if (c.kind === 'pick') s += 4 + c.tier;
    else if (c.kind === 'mystery') s += 5 + MON[c.id].tier * 0.6;
    else if (c.kind === 'legegg') s += 8;
    else if (c.kind === 'polish') s += 6;
    else if (c.kind === 'coach') s += 6;
    else if (c.kind === 'feast') s += 5 + run.day * 0.3;
    else if (c.kind === 'revive') s += 3 + (RULES.startLives - run.lives) * 2;
    else s += 2;
    if (s > bestS) { bestS = s; best = i; }
  });
  if (best < 0) best = 0;
  const c = ev.choices[best];
  let target;
  if (c && c.needsTarget) {
    const mine = R.owned(run).filter(o => R.validTarget(run, c, o.m));
    const top = mine.sort((a, b) => instValue(b.m) - instValue(a.m))[0];
    if (top) target = { zone: top.zone, i: top.i };
  }
  R.chooseEvent(run, best, target);
}

function pickGifts(run, r, prof) {
  for (let guard = 0; guard < 10; guard++) {
    const q = R.currentGift(run); if (!q) return;
    let id = q.options[0];
    if (q.kind === 'trainer') id = r.pick(q.options);
    else {
      let bs = -1e9;
      for (const o of q.options) {
        const t = TRINKET[o]; let s = t.tier * 2 + r() * 2;
        const f = t.fx;
        if (f.dmg || f.spd || f.castDmg || f.slowAllP || f.hp || f.topAllP || f.perTrinketDmgP) s += 3;
        if (f.flyMulti) s += run.team.filter(m => m && hasType(m, 'flying')).length * 2;
        if (f.toxicPoison || f.shopToxicPoison) s += run.team.filter(m => m && hasType(m, 'toxic')).length;
        if (f.fireBurn || f.shopFireBurn) s += run.team.filter(m => m && hasType(m, 'fire')).length;
        if (f.bugDmgP) s += run.team.filter(m => m && hasType(m, 'bug')).length;
        if (prof.tryhard && (f.income || f.interest || f.winGold)) s += run.day < 6 ? 2 : -2;
        if (s > bs) { bs = s; id = o; }
      }
    }
    R.chooseGift(run, id);
  }
}

// arrange the best 6 owned animals on the team; tryhards test several layouts in simulation
export function arrange(run, r, prof) {
  const all = R.owned(run).map(o => o.m);
  all.sort((a, b) => instValue(b) - instValue(a));
  const top = all.slice(0, 6), rest = all.slice(6);
  let team = Array(6).fill(null);
  top.forEach((m, i) => { team[i] = m; });
  if (prof.tryhard && top.length > 1) {
    let best = team, bs = evalTeam(run, team);
    for (let k = 0; k < 8; k++) {
      const cand = r.shuffle([...top, ...Array(6 - top.length).fill(null)]);
      const s = evalTeam(run, cand);
      if (s > bs) { bs = s; best = cand; }
    }
    team = best;
  } else {
    // simple rules: knockout-makers go where nobody is next to them (top-left corner); healers back
    team = r.shuffle(team.filter(Boolean)).concat(Array(6 - top.length).fill(null)).slice(0, 6);
  }
  run.team = team;
  run.bench = Array(RULES.benchSlots).fill(null);
  rest.slice(0, RULES.benchSlots).forEach((m, i) => { run.bench[i] = m; });
}

export function botShop(run, r, prof) {
  pickGifts(run, r, prof);
  let rolls = 0;
  for (let guard = 0; guard < 40; guard++) {
    // candidate buys: merges first, then the best value per gold that fits (sell the weakest if full and much better)
    let best = -1, bs = 0;
    run.shop.forEach((o, i) => {
      if (!o.mon) return;
      const p = R.offerPrice(run, i); if (p > run.gold) return;
      const m = o.mon, def = MON[m.id];
      const own = R.owned(run).filter(x => x.m.id === m.id);
      let s = def.cost * (1 + def.tier * 0.15) + (m.shiny ? 10 : 0) + r() * 6;
      if (own.length) s += 25 + own.length * 15;
      if (def.types.includes(prof.favType)) s += 8;
      const teamTypes = run.team.filter(Boolean).flatMap(x => typesOf(x));
      for (const t of def.types) s += teamTypes.filter(x => x === t).length * 3;
      if (!R.hasRoomFor(run, m.id)) {
        const worst = R.owned(run).sort((a, b) => instValue(a.m) - instValue(b.m))[0];
        if (!worst || instValue(worst.m) * 1.4 > def.cost * (own.length ? 2 : 1)) return;
        s -= 10;
      }
      if (s > bs) { bs = s; best = i; }
    });
    if (best >= 0) {
      const m = run.shop[best].mon;
      if (!R.hasRoomFor(run, m.id)) { const worst = R.owned(run).sort((a, b) => instValue(a.m) - instValue(b.m))[0]; R.sell(run, worst.zone, worst.i); }
      const res = R.buy(run, best);
      if (res.ok) { pickGifts(run, r, prof); continue; }
    }
    if (rolls < prof.rerolls + (run.day > 4 ? 2 : 0) && run.gold >= R.rerollCostNow(run) + 10) { R.reroll(run); rolls++; continue; }
    break;
  }
  // tryhards: test each remaining affordable offer by simulation (replace the weakest if it improves the team)
  if (prof.tryhard) {
    for (let i = 0; i < run.shop.length; i++) {
      const o = run.shop[i]; if (!o.mon || R.offerPrice(run, i) > run.gold) continue;
      const base = evalTeam(run, run.team);
      const filled = run.team.filter(Boolean).length;
      const trial = run.team.slice();
      let slot = trial.indexOf(null);
      if (slot < 0) { let w = -1, wv = 1e9; trial.forEach((m, k) => { const v = instValue(m); if (v < wv) { wv = v; w = k; } }); slot = w; }
      trial[slot] = R.offerInst(run, i);
      if (evalTeam(run, trial) > base + 1.5) {
        if (!R.hasRoomFor(run, o.mon.id)) { const worst = R.owned(run).filter(x => x.zone === 'bench').sort((a, b) => instValue(a.m) - instValue(b.m))[0] || R.owned(run).sort((a, b) => instValue(a.m) - instValue(b.m))[0]; R.sell(run, worst.zone, worst.i); }
        R.buy(run, i);
        pickGifts(run, r, prof);
      }
      if (filled >= 6 && run.gold < 20) break;
    }
  }
  pickGifts(run, r, prof);
  arrange(run, r, prof);
}

export function botDay(run, r, prof) {
  for (let k = 0; k < 3 && run.phase === 'event'; k++) botEvent(run, r, prof);
  pickGifts(run, r, prof);
  botShop(run, r, prof);
}
