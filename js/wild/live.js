// Live totals for the "for each X" animals (v0.8.6): the running value of their bonus, shown on cards, on the
// tap card and on battle cards (updated mid-battle). Display only: the battle engine has its own formulas and
// tools/wild_rules.mjs checks that these numbers match it.
// c: { zone, wins, ntrink, distinct, livesLost, team (6 slots: { id, lvl, shiny, ko }), pos, foeBurn, foePoison,
//      allyPoison, om (Chameleon multiplier), battle }
// Returns { v, txt, why, k } or null. k: the stat it adds to (for the chip colour).
import { adjacent, AT } from './data.js?v=0.8.6';

export const LIVE_IDS = new Set(['eagle', 'hermitcrab', 'pangolin', 'whale', 'vampbat', 'python', 'cockroach', 'bowerchick', 'conesnail', 'salamander', 'cobra']);
const r1 = (v) => Math.round(v * 10) / 10;
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Chameleon behind (or adjacent, if shiny) repeats Ongoing abilities
export function omOf(team, pos) {
  let m = 1;
  if (!team || pos == null || pos < 0) return m;
  team.forEach((c, cp) => {
    if (!c || c.ko || c.id !== 'chameleon' || cp === pos) return;
    const tg = c.shiny ? adjacent(cp) : [AT.behind(cp)];
    if (tg.includes(pos)) m += c.lvl || 1;
  });
  return m;
}

export function liveTotal(m, c = {}) {
  if (!m || !LIVE_IDS.has(m.id)) return null;
  const L = m.lvl || 1, om = c.om || 1, onTeam = c.pos != null && c.pos >= 0 && !!c.team;
  const adjAllies = () => adjacent(c.pos).filter(p => c.team[p] && !c.team[p].ko).length;
  switch (m.id) {
    case 'eagle': { const w = c.wins || 0, v = 50 * L * w * om; return { v, txt: `+${v}`, why: pl(w, 'win'), k: 'dmg' }; }
    case 'hermitcrab': { const n = c.ntrink || 0, v = r1(0.5 * L * n * om); return { v, txt: `+${v}%`, why: pl(n, 'trinket'), k: 'spd' }; }
    case 'pangolin': { const n = c.ntrink || 0, v = 4 * L * n; return { v, txt: `+${v}`, why: pl(n, 'trinket'), k: 'dmg' }; }
    case 'cockroach': { if (c.zone !== 'shop') return null; const n = c.livesLost || 0, v = 30 * L * n; return { v, txt: `+${v}`, why: `${pl(n, 'life')} lost`.replace('lifes', 'lives'), k: 'dmg' }; }
    case 'bowerchick': { if (!m.evo) return null; const n = c.distinct || 0, v = L * n; return { v, txt: `+${v}`, why: `${n} kind${n === 1 ? '' : 's'} of trinket`, k: 'burn' }; }
    case 'whale': {
      if (!onTeam) return null;
      const th = m.shiny ? 2 : 3, n = c.team.filter((o, p) => o && !o.ko && p !== c.pos && (o.lvl || 1) >= th).length, v = 160 * L * n * om;
      return { v, txt: `+${v}`, why: `${pl(n, 'ally')} Lv${th}+`.replace('allys', 'allies'), k: 'dmg' };
    }
    case 'vampbat': { if (!onTeam) return null; const n = adjAllies(), v = 4 * L * n; return { v, txt: `+${v}`, why: `${n} adjacent`, k: 'poison' }; }
    case 'python': { if (!onTeam) return null; const n = adjAllies(), v = 32 * L * n; return { v, txt: `+${v}`, why: `${n} adjacent`, k: 'shield' }; }
    case 'cobra': { if (!onTeam) return null; const v = Math.round((c.allyPoison || 0) * L); return { v, txt: `+${v}`, why: 'allies\' Poison', k: 'poison' }; }
    case 'conesnail': { if (!c.battle) return null; const p = Math.round(c.foePoison || 0), v = Math.round(p * L * om); return { v, txt: `+${v}`, why: `${p} Poison on foe`, k: 'shield' }; }
    case 'salamander': { if (!c.battle) return null; const b = Math.round(c.foeBurn || 0), v = r1(0.5 * L * b * om); return { v, txt: `+${v}`, why: `${b} Burn on foe`, k: 'burn' }; }
  }
  return null;
}
// what the total adds to, for the tap card label
export const LIVE_LABEL = { dmg: 'Damage', spd: 'speed (ally behind)', burn: 'Burn', poison: 'Poison', shield: 'Shield' };
