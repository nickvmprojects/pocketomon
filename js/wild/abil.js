// Wildlands: abilities shared by the shop (run.js) and the battle engine (battle.js).
// "x" is anything animal-like: a battle unit or a run instance. Both have id, lvl, perm, shiny, evo.
// ctx gives: team (6 slots of x|null), addPerm(x, key, v), levelUp(x, n), trinkets(tier, n), fx(obj), livesLost.
import { MON } from './data.js?v=0.8.5';

export const isEvo = (x) => !!(x && x.evo && MON[x.id].evo);
export const typesOf = (x) => {
  const t = MON[x.id].types.slice();
  for (const k of x.xtypes || []) if (!t.includes(k)) t.push(k);
  return t;
};
export const hasType = (x, k) => typesOf(x).includes(k);
const allies = (ctx, x) => ctx.team.filter(o => o && o !== x && !o.ko);

// On Victory abilities (also activated by Baboon after a loss, and by Grizzly Bear in battle)
export const VICTORY = {
  wombat(x, ctx) { ctx.addPerm(x, 'hpb', 50 * x.lvl); },
  mantis(x, ctx) { ctx.levelUp(x, 1); },
  hamster(x, ctx) { ctx.trinkets(1, x.lvl); },
  secbird(x, ctx) { ctx.addPerm(x, 'dmg', 20 * x.lvl); for (const o of allies(ctx, x)) ctx.addPerm(o, 'dmg', 20 * x.lvl); },
  gorilla(x, ctx) { ctx.addPerm(x, 'spd', 10 * x.lvl); for (const o of allies(ctx, x)) if (hasType(o, 'grass')) ctx.addPerm(o, 'spd', 10 * x.lvl); },
  leveret(x, ctx) { if (isEvo(x)) ctx.addPerm(x, 'dmg', 120); },
};
export const hasVictory = (x) => !!VICTORY[x.id] && (x.id !== 'leveret' || isEvo(x));

// On Bought abilities (also activated by Jewel Beetle in battle; Echo Shell repeats them)
export const BOUGHT = {
  grasshopper(x, ctx) {
    ctx.fx({ k: 'shopDmg', v: 5 * x.lvl });
    if (x.shiny) for (const o of ctx.team) if (o) ctx.addPerm(o, 'dmg', 5);
  },
  wasp(x, ctx) { ctx.fx({ k: 'shopToxic', v: x.lvl }); },
  dragonfly(x, ctx) { ctx.fx({ k: 'nextFly', v: x.lvl, src: x.uid }); },
  zombieant(x, ctx) { ctx.fx({ k: 'nextToxic', v: 8 * x.lvl, n: x.shiny ? 2 : 1, src: x.uid }); },
  cockroach(x, ctx) { if (ctx.livesLost > 0) ctx.addPerm(x, 'dmg', 30 * x.lvl * ctx.livesLost); },
};

// evolution checks (run.js calls this after merges, trinkets and battles)
export function evoReady(x) {
  const def = MON[x.id];
  if (!def.evo || x.evo) return false;
  const p = x.prog || {};
  const sh = x.shiny && def.shiny.k === 'unique';
  switch (def.evo.when) {
    case 'lvl3': return x.lvl >= 3;
    case 'trinkets': return (p.trinkets || 0) >= (sh ? 3 : def.evo.need);
    case 'ko': return (p.ko || 0) >= (sh ? 2 : def.evo.need);
    case 'burns': return (p.burns || 0) >= (sh ? 12 : def.evo.need);
    case 'damage': return (p.dmg || 0) >= (sh ? 6000 : def.evo.need);
  }
  return false;
}
export function evoProgress(x) {
  const def = MON[x.id]; if (!def.evo || x.evo) return null;
  const p = x.prog || {}, sh = x.shiny && def.shiny.k === 'unique';
  switch (def.evo.when) {
    case 'lvl3': return { have: x.lvl, need: 3, unit: 'level' };
    case 'trinkets': return { have: p.trinkets || 0, need: sh ? 3 : def.evo.need, unit: 'trinkets' };
    case 'ko': return { have: p.ko || 0, need: sh ? 2 : def.evo.need, unit: 'knockouts' };
    case 'burns': return { have: p.burns || 0, need: sh ? 12 : def.evo.need, unit: 'team Burns' };
    case 'damage': return { have: Math.round(p.dmg || 0), need: sh ? 6000 : def.evo.need, unit: 'team damage' };
  }
  return null;
}
