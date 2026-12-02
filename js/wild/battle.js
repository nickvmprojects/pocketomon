// Wildlands battle engine. Deterministic (seeded), runs in browser and Node.
// Clock ticks every 0.1s: cooldowns charge, ready animals cast in slot order (slot 0 player, slot 0 opponent,
// slot 1 player, ...). Burn ticks every 0.5s (deals its stacks, then loses 1). Poison ticks every 1s (never fades).
// Both hit Shield first. Grid: slot = row × 3 + column; column 2 is the front.
import { MON, RULES, TRINKET, TRINKETS, JUNK, AT, adjacent, colOf, rowOf, TOP_MIDDLE, lvMult, castMult, lvGrant, trinketBonus } from './data.js?v=0.8.6';
import { VICTORY, BOUGHT, hasType, isEvo, typesOf, evoReady } from './abil.js?v=0.8.6';
import { makeRng } from '../rng.js?v=0.7.7';
import { liveTotal, LIVE_IDS } from './live.js?v=0.8.6';

const DT = 0.1, TPS = 10;
const FLAT = ['dmg', 'heal', 'shield', 'burn', 'poison', 'hpb', 'sell'];
const CASTK = ['dmg', 'heal', 'shield', 'burn', 'poison'];

function makeUnit(inst, side, pos) {
  if (!inst) return null;
  const def = MON[inst.id];
  return {
    side, pos, def, id: inst.id, uid: inst.uid, lvl: inst.lvl || 1, lvl0: inst.lvl || 1, shiny: !!inst.shiny, evo: !!inst.evo,
    xtypes: inst.xtypes || [], perm: { ...(inst.perm || {}) }, perm0: { ...(inst.perm || {}) }, temp: {}, prog0: { ...(inst.prog || {}) }, hatch: inst.hatch,
    charge: 0, ko: false, casts: 0, dealt: 0, sup: 0, castOnce: false, off: false, gTier: inst.shiny && inst.id === 'platypus' ? 2 : 1,
  };
}

export function simulate(teamA, teamB, opts = {}) {
  const log = opts.log ? [] : null;
  const rng = makeRng(opts.seed ?? 20261201);
  let events = [];
  const ev = (e) => { if (log) events.push(e); };
  let actor = null;

  const makeSide = (team, side) => {
    const s = {
      side, units: [], trinkets: (team.trinkets || []).slice(), wins: team.wins || 0, livesLost: team.livesLost || 0,
      burn: 0, poison: 0, shield: 0, dmgDealt: 0, healed: 0, burnBy: new Map(), poisonBy: new Map(),
      out: { perm: {}, lvl: {}, prog: {}, trinkets: [], fx: [], lost: [] },
    };
    for (let i = 0; i < 6; i++) s.units.push(makeUnit(team.mons[i], side, i));
    s.B = trinketBonus(s.trinkets);
    s.ntrink = s.trinkets.length;
    s.ntypes = new Set(s.units.filter(Boolean).flatMap(u => typesOf(u)).filter(k => k !== 'egg')).size;
    return s;
  };
  const S = [makeSide(teamA, 0), makeSide(teamB, 1)];
  const foeOf = (s) => S[1 - s.side];
  const live = (s) => s.units.filter(u => u && !u.ko);
  const at = (s, p) => (p >= 0 && p < 6 ? s.units[p] : null);
  const alive = (u) => u && !u.ko;
  const adjOf = (s, u) => (s.B.allAdj ? s.units.filter(o => o && o !== u) : adjacent(u.pos).map(p => s.units[p]).filter(Boolean));
  const recalc = (s) => { s.B = trinketBonus(s.trinkets); s.ntrink = s.trinkets.length; };
  const distinctTrinkets = (s) => new Set(s.trinkets).size;
  const commons = (s) => s.trinkets.filter(id => TRINKET[id] && TRINKET[id].tier === 1).length;
  const prog = (u) => { const o = S[u.side].out.prog; return (o[u.uid] = o[u.uid] || {}); };
  // v0.8.5: progress-based evolutions happen the moment they qualify, mid-battle (the run evolves the animal after)
  function evoCheck(u) {
    if (!u || u.evo || !u.def.evo) return;
    const d = S[u.side].out.prog[u.uid] || {}, p = { ...u.prog0 };
    for (const [k, v] of Object.entries(d)) p[k] = (p[k] || 0) + v;
    if (evoReady({ id: u.id, lvl: u.lvl, shiny: u.shiny, evo: false, prog: p })) { u.evo = true; ev({ k: 'evo', s: u.side, pos: u.pos }); }
  }

  // Primal Stone: flat gains are 80% bigger (not multicast or % bonuses)
  const flatK = (s, key) => (FLAT.includes(key) ? 1 + (s.B.primal || 0) / 100 : 1);
  function addPerm(u, key, v) {
    if (!u || !v) return;
    v *= flatK(S[u.side], key);
    u.perm[key] = (u.perm[key] || 0) + v;
    ev({ k: 'grow', s: u.side, pos: u.pos, key, v });
  }
  function addTemp(u, key, v) { if (!u || !v) return; u.temp[key] = (u.temp[key] || 0) + v * flatK(S[u.side], key); }

  // ---------------------------------------------------------------- stats
  // Chameleon: the ally behind (both adjacent if shiny) applies its Ongoing abilities extra times
  function oMul(u) {
    if (u.off) return 0;
    const s = S[u.side];
    let m = 1;
    for (const c of s.units) if (alive(c) && c.id === 'chameleon' && c !== u && !c.off) {
      const tg = c.shiny ? adjOf(s, c) : [at(s, AT.behind(c.pos))];
      if (tg.includes(u)) m += c.lvl;
    }
    return m;
  }
  const isOngoing = (u) => (u.def.tags || []).includes('ongoing') || (u.id === 'peachick' && isEvo(u));
  function stat(u, key) {
    const s = S[u.side], foe = foeOf(s), B = s.B, def = u.def;
    if (key === 'dmg' && u.alpha !== undefined) return u.alpha;
    let v = (def.cast[key] || 0) * castMult(def, key, u.lvl);
    if (u.shiny && def.shiny.k === 'stats') v *= 1.25;
    v += (u.perm[key] || 0) + (u.temp[key] || 0);
    if (key === 'dmg') { v += (B.dmg || 0) + (B.typeDmg || 0) * (s.ntypes || 0) + (B.perCommon || 0) * commons(s) + (u.pos === TOP_MIDDLE ? B.topDmg || 0 : 0); }
    if (key === 'burn' && hasType(u, 'fire')) v += B.fireBurn || 0;
    if (key === 'burn' && u.id === 'firefly' && u.shiny) v += 1;
    if (key === 'poison' && hasType(u, 'toxic')) v += B.toxicPoison || 0;
    // ongoing extras
    const om = isOngoing(u) ? oMul(u) : 1;
    if (key === 'shield' && u.id === 'conesnail') v += foe.poison * u.lvl * om;
    if (key === 'burn' && u.id === 'salamander') v += 0.5 * u.lvl * foe.burn * om;
    if ((key === 'dmg' || key === 'heal') && u.id === 'whale') v += 160 * u.lvl * live(s).filter(o => o !== u && o.lvl >= (u.shiny ? 2 : 3)).length * om;
    if (key === 'dmg' && u.id === 'eagle') v += 50 * u.lvl * s.wins * om;
    if (key === 'burn' && u.id === 'bowerchick' && isEvo(u)) v += u.lvl * distinctTrinkets(s);
    if (v === 0) return 0;
    let p = (u.perm['p' + key] || 0) + (u.temp['p' + key] || 0);
    const cd = cdOf(u);
    if (key === 'dmg') p += (cd >= 5 ? B.slowDmgP || 0 : 0) + (hasType(u, 'bug') ? B.bugDmgP || 0 : 0) + (B.perTrinketDmgP || 0) * s.ntrink;
    p += (cd >= 5 ? B.slowAllP || 0 : 0) + (u.pos === TOP_MIDDLE ? B.topAllP || 0 : 0);
    return Math.max(0, v * (1 + p / 100));
  }
  const cdOf = (u) => Math.max(0.5, u.def.cd - (u.shiny && u.def.shiny.k === 'cd' ? 1 : 0) + (u.temp.cdAdd || 0));
  function spdOf(u) {
    const s = S[u.side], B = s.B;
    let p = (u.perm.spd || 0) + (u.temp.spd || 0) + (B.spd || 0);
    if (colOf(u.pos) === 0) p += B.backSpd || 0;
    if (colOf(u.pos) === 2) p += B.frontSpd || 0;
    if (u.pos === TOP_MIDDLE) p += B.topSpd || 0;
    for (const c of s.units) if (alive(c) && c.id === 'hermitcrab' && !c.off && AT.behind(c.pos) === u.pos) p += 0.5 * c.lvl * s.ntrink * oMul(c);
    return Math.max(-80, p);
  }
  function multiOf(u) {
    const s = S[u.side], B = s.B;
    let m = (u.def.cast.multi || 1) + (u.def.lvlMulti ? u.lvl - 1 : 0) + (u.perm.multi || 0) + (u.temp.multi || 0);
    if (hasType(u, 'flying')) m += B.flyMulti || 0;
    if (u.pos === TOP_MIDDLE) m += B.topMulti || 0;
    for (const c of s.units) if (alive(c) && c !== u && c.id === 'peachick' && isEvo(c) && !c.off && (hasType(u, 'flying') || hasType(u, 'grass'))) m += oMul(c);
    return Math.max(1, Math.round(m));
  }

  // ---------------------------------------------------------------- damage, heal, shield
  function damage(s, amt, kind) {
    if (amt <= 0) return 0;
    let a = amt;
    if (s.shield > 0 && kind !== 'sudden') { const ab = Math.min(s.shield, a); s.shield -= ab; a -= ab; }
    s.hp -= a;
    ev({ k: 'dmg', s: s.side, v: amt, kind, by: kind === 'hit' && actor && actor.side !== s.side ? actor.pos : undefined });
    if (kind === 'hit' && actor && actor.side !== s.side) {
      actor.dealt += amt;
      for (const o of foeOf(s).units) if (o && o.id === 'peachick' && !isEvo(o)) { prog(o).dmg = (prog(o).dmg || 0) + amt; evoCheck(o); }
    }
    return amt;
  }
  function heal(s, amt, u) {
    if (amt <= 0) return;
    amt *= 1 + (s.B.healRecv || 0) / 100;
    const h = Math.min(amt, s.maxHp - s.hp);
    s.hp += h; s.healed += h; if (u) u.sup += h;
    ev({ k: 'heal', s: s.side, v: amt });
  }
  function shield(s, amt, u) {
    if (amt <= 0) return;
    amt *= 1 + (s.B.shieldRecv || 0) / 100;
    s.shield += amt; if (u) u.sup += amt;
    ev({ k: 'shield', s: s.side, v: amt });
  }

  // ---------------------------------------------------------------- trinkets gained mid-battle (kept after it)
  function trinketPool(s, tier) {
    return TRINKETS.filter(t => t.tier === tier && !(t.unique && s.trinkets.includes(t.id)));
  }
  function gainTrinket(s, id) {
    s.trinkets.push(id); recalc(s); s.out.trinkets.push(id);
    ev({ k: 'trinket', s: s.side, id });
    for (const u of s.units) if (alive(u)) {
      if (u.id === 'magpie') addPerm(u, 'dmg', 50 * u.lvl);
      if (u.id === 'pitviper') addPerm(u, 'poison', 4 * u.lvl);
    }
    for (const u of s.units) if (u && u.id === 'bowerchick' && !isEvo(u)) { prog(u).trinkets = (prog(u).trinkets || 0) + 1; evoCheck(u); }
  }
  function gainRandom(s, tier, n) {
    for (let k = 0; k < n; k++) {
      let t = tier, pool = trinketPool(s, t);
      while (!pool.length && t > 1) pool = trinketPool(s, --t);
      gainTrinket(s, pool.length ? rng.pick(pool).id : rng.pick(JUNK));
    }
  }

  // ---------------------------------------------------------------- knockouts and revives
  function knockOut(u, by) {
    if (!u || u.ko) return;
    const s = S[u.side];
    u.ko = true; u.charge = 0;
    ev({ k: 'ko', s: u.side, pos: u.pos, by: by ? [by.side, by.pos] : undefined });
    if (u.id === 'possumkit') { if (isEvo(u)) addPerm(u, 'multi', u.lvl); else { prog(u).ko = (prog(u).ko || 0) + 1; evoCheck(u); } }
    if (u.id === 'blackcat') gainRandom(s, u.shiny ? 2 : 1, u.lvl);
    for (const o of s.units) if (o && o.id === 'redfox' && (o === u || !o.ko)) addPerm(o, 'burn', 3 * o.lvl);
    for (const side of S) for (const o of side.units) if (alive(o) && o.id === 'raven') addPerm(o, 'dmg', 60 * o.lvl);
    for (const o of s.units) if (alive(o) && o.id === 'hyena' && u.id !== 'hyena') { addTemp(o, 'dmg', 0.85 * o.lvl * stat(u, 'dmg')); ev({ k: 'grow', s: o.side, pos: o.pos, key: 'dmg' }); }
  }

  // ---------------------------------------------------------------- ability context (shared VICTORY / BOUGHT hooks)
  const ctxOf = (s) => ({
    team: s.units, livesLost: s.livesLost,
    addPerm, levelUp: (x, n) => { x.lvl += n; s.out.lvl[x.uid] = (s.out.lvl[x.uid] || 0) + n; ev({ k: 'lvl', s: x.side, pos: x.pos, lvl: x.lvl }); },
    trinkets: (tier, n) => gainRandom(s, tier, n),
    fx: (o) => s.out.fx.push(o),
  });

  // ---------------------------------------------------------------- battle start abilities
  function startAbility(u) {
    const s = S[u.side], foe = foeOf(s), prev = actor; actor = u;
    let did = true;
    switch (u.id) {
      case 'vampbat': for (const o of adjOf(s, u)) if (alive(o)) { knockOut(o, u); addTemp(u, 'poison', 4 * u.lvl); } break;
      case 'raccoon': for (let k = 0; k < u.lvl; k++) {
        if (u.shiny && rng() < 0.25) gainRandom(s, 1, 1); else gainTrinket(s, rng.pick(JUNK));
      } break;
      case 'firetoad': addPerm(u, 'burn', 4 * u.lvl); addPerm(u, 'poison', 4 * u.lvl); break;
      case 'jellyfish': for (const o of live(s)) if (o !== u && o.lvl >= (u.shiny ? 2 : 3)) { addPerm(o, 'dmg', 15 * u.lvl); addPerm(o, 'heal', 15 * u.lvl); } break;
      case 'komodo': for (const side of S) for (const o of side.units) if (o && isOngoing(o) && (u.shiny || rowOf(o.pos) === rowOf(u.pos))) { o.off = true; ev({ k: 'off', s: o.side, pos: o.pos }); } break;
      case 'koala': for (const o of (u.shiny ? live(s) : adjOf(s, u))) if (alive(o) && o !== u && hasType(o, 'grass')) addPerm(o, 'spd', 7 * u.lvl); break;
      case 'pangolin': addPerm(u, 'dmg', 4 * u.lvl * s.ntrink); addPerm(u, 'shield', 4 * u.lvl * s.ntrink); break;
      case 'cobra': { let tot = 0; for (const o of live(s)) if (o !== u && o.id !== 'cobra') tot += stat(o, 'poison'); addTemp(u, 'poison', tot * u.lvl); break; }
      default: did = false;
    }
    actor = prev;
    if (did) ev({ k: 'cast', s: u.side, pos: u.pos, start: true });
    return did;
  }

  // ---------------------------------------------------------------- casting
  let chain = null, depth = 0;
  function react(s, fn) { // run reactions with a loop guard (each animal reacts at most once per chain)
    const top = !chain; if (top) chain = new Set([actor].filter(Boolean));
    if (depth < 12) { depth++; fn(); depth--; }
    if (top) chain = null;
  }
  function trigger(u, from) {
    if (!alive(u) || chain.has(u)) return;
    chain.add(u);
    ev({ k: 'trig', s: u.side, pos: u.pos, from });
    cast(u, true);
  }
  function charge(u, secs) { if (!alive(u) || u.id === 'waterdragon' || u.id === 'snowmonkey') return; u.charge += secs; ev({ k: 'charge', s: u.side, pos: u.pos, v: secs }); }
  function battleLevel(u, n) {
    if (!alive(u) || u.lvl >= 3) return;
    u.lvl = Math.min(3, u.lvl + n); ev({ k: 'lvl', s: u.side, pos: u.pos, lvl: u.lvl, temp: true });
  }

  // Multicast repeats the whole cast: numbers, On Cast ability and the reactions it starts. A top-level repetition
  // opens its own reaction chain (so a level 3 Goat can make the same Tortoise cast 3 times); a triggered cast's
  // repetitions stay in the chain that triggered it (no infinite loops).
  function cast(u, triggered) {
    const n = multiOf(u);
    for (let r = 0; r < n && alive(u); r++) castOnce(u, triggered, r);
  }
  function castOnce(u, triggered, rep) {
    const s = S[u.side], foe = foeOf(s);
    const prev = actor; actor = u;
    ev({ k: 'cast', s: u.side, pos: u.pos, trig: !!triggered, rep });
    let gaveShield = false, gaveHeal = false;
    const d = stat(u, 'dmg'); if (d > 0) s.dmgDealt += damage(foe, d, 'hit');
    const h = stat(u, 'heal'); if (h > 0) { heal(s, h, u); gaveHeal = true; }
    const sh = stat(u, 'shield'); if (sh > 0) { shield(s, sh, u); gaveShield = true; }
    const b = stat(u, 'burn'); if (b > 0) { foe.burn += b; foe.burnBy.set(u, (foe.burnBy.get(u) || 0) + b); ev({ k: 'fx', fx: 'burn', s: foe.side, v: b }); s.burnCount = (s.burnCount || 0) + 1; for (const o of s.units) if (o && o.id === 'pandacub' && !isEvo(o)) { prog(o).burns = (prog(o).burns || 0) + 1; evoCheck(o); } }
    const p = stat(u, 'poison'); if (p > 0) { foe.poison += p; foe.poisonBy.set(u, (foe.poisonBy.get(u) || 0) + p); ev({ k: 'fx', fx: 'poison', s: foe.side, v: p }); }
    u.casts++;
    const first = !u.castOnce; u.castOnce = true;
    if (s.B.castDmg) addTemp(u, 'dmg', s.B.castDmg);
    react(s, () => {
      onCast(u, first);
      actor = prev;
      if (gaveShield) for (const o of s.units) if (alive(o) && o !== u && o.id === 'rhino' && u.id !== 'rhino') trigger(o, u.pos);
      if (gaveHeal) for (const o of s.units) if (alive(o) && o !== u && o.id === 'rhino' && o.shiny && u.id !== 'rhino') trigger(o, u.pos);
      for (const o of s.units) if (alive(o) && o !== u && o.id === 'pistolshrimp' && u.id !== 'pistolshrimp' && u.lvl >= (o.shiny ? 2 : 3)) trigger(o, u.pos);
      if (hasType(u, 'toxic')) for (const o of s.units) if (alive(o) && o.id === 'dartfrog' && o !== u) { addTemp(u, 'spd', 5 * o.lvl); }
    });
    actor = prev;
  }

  function onCast(u, first) {
    const s = S[u.side], foe = foeOf(s), L = u.lvl;
    switch (u.id) {
      case 'armadillo': u.temp.shield = (u.temp.shield || 0) - (u.shiny ? 10 : 20); break;
      case 'tortoise': addTemp(u, 'dmg', 70 * L); addTemp(u, 'shield', 70 * L); break;
      case 'beardragon': { addPerm(at(s, AT.behind(u.pos)), 'spd', 3 * L); if (u.shiny) addPerm(at(s, AT.front(u.pos)), 'spd', 3 * L); break; }
      case 'goldfish': if (first) { battleLevel(at(s, AT.above(u.pos)), lvGrant(u.lvl)); if (u.shiny) battleLevel(at(s, AT.below(u.pos)), lvGrant(u.lvl)); } break;
      case 'waterdragon': { charge(at(s, AT.behind(u.pos)), L); if (u.shiny) charge(at(s, AT.front(u.pos)), L); break; }
      case 'python': for (const o of adjOf(s, u)) if (alive(o)) { knockOut(o, u); addPerm(u, 'shield', 32 * L); } break;
      case 'fireant': addTemp(u, 'burn', 10 * L); break;
      case 'barnowl': for (const o of s.units) if (o && o.ko) { o.ko = false; o.charge = 0; addTemp(o, 'spd', 15 * L); ev({ k: 'revive', s: o.side, pos: o.pos }); } break;
      case 'snowmonkey': for (const o of (u.shiny ? live(s) : adjOf(s, u))) if (o !== u && (hasType(o, 'fire') || hasType(o, 'water'))) charge(o, L); break;
      case 'pandacub': if (isEvo(u)) addPerm(u, 'burn', 2); break;
      case 'jewelbeetle': {
        const tg = [at(s, AT.above(u.pos))]; if (u.shiny) tg.push(at(s, AT.below(u.pos)));
        const reps = L * (1 + (s.B.echoBought || 0));
        for (const o of tg) if (alive(o) && BOUGHT[o.id]) for (let k = 0; k < reps; k++) BOUGHT[o.id](o, ctxOf(s));
        break;
      }
      case 'goat': { // 1 Rock ally per cast; merging adds Multicast (+1 per level) and +50% Shield per level
        const rocks = live(s).filter(o => o !== u && o.id !== 'goat' && hasType(o, 'rock'));
        if (rocks.length) {
          const o = u.shiny ? rocks.reduce((a, b) => (stat(b, 'dmg') + stat(b, 'shield') > stat(a, 'dmg') + stat(a, 'shield') ? b : a)) : rng.pick(rocks);
          trigger(o, u.pos);
        }
        break;
      }
      case 'elephant': for (const o of live(s)) if (o !== u) { const sh = stat(o, 'shield'); if (sh > 0) addTemp(o, 'dmg', 0.8 * L * sh); } break;
      case 'crocodile': {
        for (let k = 0; k < L; k++) for (const o of adjOf(s, u)) if (alive(o)) startAbility(o);
        u.temp.cdAdd = (u.temp.cdAdd || 0) + (u.shiny ? 3 : 6); break;
      }
      case 'platypus': gainRandom(s, u.gTier, L); u.gTier = Math.min(6, u.gTier + 1); break;
      case 'grizzly': {
        const tg = [at(s, AT.above(u.pos))]; if (u.shiny) tg.push(at(s, AT.below(u.pos)));
        for (const o of tg) if (alive(o) && VICTORY[o.id] && (o.id !== 'leveret' || isEvo(o))) for (let k = 0; k < L; k++) VICTORY[o.id](o, ctxOf(s));
        break;
      }
      case 'hornlizard': { const f = at(s, AT.front(u.pos)); if (alive(f)) { f.temp.multi = (f.temp.multi || 0) + L; ev({ k: 'grow', s: f.side, pos: f.pos, key: 'multi' }); } u.temp.cdAdd = (u.temp.cdAdd || 0) + (u.shiny ? 4 : 8); break; }
      case 'seadragon': for (const o of adjOf(s, u)) battleLevel(o, lvGrant(L)); break;
      case 'vulture': {
        const o = foe.units[u.pos];
        if (alive(o)) {
          for (const k of CASTK) { const v = stat(o, k); if (v > 0) addTemp(u, k, v * L); }
          knockOut(o, u);
        }
        break;
      }
    }
  }

  // ---------------------------------------------------------------- setup
  for (const s of S) {
    const team = s.side === 0 ? teamA : teamB;
    let hp = team.maxHp + (s.B.hp || 0);
    s.par = team.par || 0;
    for (const u of s.units) if (u && u.id === 'wombat') hp += (50 * u.lvl * (u.shiny ? 1.25 : 1) + (u.perm.hpb || 0)) * oMul(u);
    hp *= 1 + (s.B.hpP || 0) / 100;
    s.maxHp = Math.round(hp); s.hp = s.maxHp;
  }
  if (opts.preview) return S.map(s => ({ maxHp: s.maxHp, units: s.units.map(u => u && {
    dmg: stat(u, 'dmg'), heal: stat(u, 'heal'), shield: stat(u, 'shield'), burn: stat(u, 'burn'), poison: stat(u, 'poison'),
    multi: multiOf(u), cd: cdOf(u), spd: spdOf(u), lvl: u.lvl }) }));
  // live totals (display only, log mode): battle-start ones are fixed by the team as it starts
  const START_LIVE = new Set(['pangolin', 'vampbat', 'cobra']);
  const liveOf = (u) => {
    const s = S[u.side], foe = foeOf(s);
    const c = { battle: true, wins: s.wins, ntrink: s.ntrink, distinct: distinctTrinkets(s), pos: u.pos, om: isOngoing(u) ? oMul(u) : 1,
      team: s.units.map(o => o && { id: o.id, lvl: o.lvl, shiny: o.shiny, ko: o.ko }), foeBurn: foe.burn, foePoison: foe.poison,
      allyPoison: live(s).filter(o => o !== u && o.id !== 'cobra').reduce((a, o) => a + stat(o, 'poison'), 0) };
    const r = liveTotal({ id: u.id, lvl: u.lvl, shiny: u.shiny, evo: u.evo }, c);
    return r ? `${r.txt}|${r.why}|${r.k}` : '';
  };
  if (log) for (const s of S) for (const u of s.units) if (u && START_LIVE.has(u.id)) u.lt0 = liveOf(u);
  // Battle start abilities and trinkets, in slot order
  for (let p = 0; p < 6; p++) for (const s of S) {
    const u = s.units[p];
    if (!alive(u)) continue;
    const reps = 1 + (s.B.echoStart || 0);
    for (let k = 0; k < reps; k++) startAbility(u);
  }
  for (const s of S) {
    const B = s.B, U = live(s);
    if (B.jelly) for (const u of U) if (u.def.tier <= 2 && u.lvl < 3) { const n = 3 - u.lvl; u.lvl = 3; s.out.lvl[u.uid] = (s.out.lvl[u.uid] || 0) + n; ev({ k: 'lvl', s: s.side, pos: u.pos, lvl: 3 }); }
    if (B.startSpd && U.length) addPerm(rng.pick(U), 'spd', B.startSpd);
    if (B.startDmg) for (const u of U) addPerm(u, 'dmg', B.startDmg);
    if (B.startBackDmg) for (const u of U) if (colOf(u.pos) === 0) addPerm(u, 'dmg', B.startBackDmg);
    if (B.startBackSpd) for (const u of U) if (colOf(u.pos) === 0) addPerm(u, 'spd', B.startBackSpd);
    if (B.startFrontShieldP) for (const u of U) if (colOf(u.pos) === 2) addPerm(u, 'pshield', B.startFrontShieldP);
    if (B.startFrontHealP) for (const u of U) if (colOf(u.pos) === 2) addPerm(u, 'pheal', B.startFrontHealP);
    if (B.lone && U.length === 1) { addPerm(U[0], 'multi', 1); const i = s.trinkets.indexOf('wolffang'); if (i >= 0) { s.trinkets.splice(i, 1); recalc(s); s.out.lost.push('wolffang'); } }
    if (B.tusk && U.length) { const u = U.reduce((a, b) => (cdOf(b) > cdOf(a) ? b : a)); u.temp.pdmg = (u.temp.pdmg || 0) + B.tusk; }
    if (B.alpha) { const top = s.units[TOP_MIDDLE]; if (alive(top)) { const d = stat(top, 'dmg'); for (const u of U) u.alpha = d; } }
  }
  if (log) { log.push(frame(0)); events = []; }

  // ---------------------------------------------------------------- main loop
  let tick = 0, winner = null, endT = 0, sdOn = false;
  const maxTicks = RULES.hardCapSeconds * TPS;
  while (tick < maxTicks) {
    tick++;
    const t = tick / TPS;
    for (const s of S) for (const u of s.units) if (alive(u)) u.charge += DT * Math.max(0.2, 1 + spdOf(u) / 100);
    if (tick % 5 === 0) for (const s of S) if (s.burn >= 1) { // burn: every 0.5s
      const d = damage(s, s.burn, 'burn'); credit(s.burnBy, d); s.burn -= 1;
      if (s.burn < 1) { s.burn = 0; s.burnBy.clear(); }
    }
    if (tick % TPS === 0) {
      for (const s of S) if (s.poison > 0) { const d = damage(s, s.poison, 'poison'); credit(s.poisonBy, d); }
      for (const s of S) if (s.par) damage(foeOf(s), s.par, 'hit');
      if (t > RULES.battleSeconds) {
        if (!sdOn) { sdOn = true; ev({ k: 'sudden' }); }
        for (const s of S) damage(s, s.maxHp * RULES.suddenDeathRamp * (t - RULES.battleSeconds), 'sudden');
      }
    }
    // casts after the status ticks, so a fresh Burn/Poison waits a full interval before it first hurts
    for (let p = 0; p < 6; p++) for (const s of S) {
      const u = s.units[p];
      if (alive(u) && u.charge >= cdOf(u) - 1e-9) { u.charge -= cdOf(u); cast(u, false); }
    }
    if (log) { log.push(frame(t)); events = []; }
    if (S[0].hp <= 0 || S[1].hp <= 0) { winner = S[1].hp <= 0 ? 0 : 1; endT = t; break; }
  }
  if (winner === null) { endT = RULES.hardCapSeconds; winner = S[0].hp / S[0].maxHp >= S[1].hp / S[1].maxHp ? 0 : 1; }

  // outcome per side: permanent stat changes, level changes, evolution progress, trinkets
  for (const s of S) {
    for (const u of s.units) if (u) {
      const d = {};
      for (const k of Object.keys(u.perm)) { const v = (u.perm[k] || 0) - (u.perm0[k] || 0); if (Math.abs(v) > 1e-9) d[k] = v; }
      if (Object.keys(d).length) s.out.perm[u.uid] = d;
    }
  }
  return {
    winner, t: endT, log, hp: [Math.max(0, S[0].hp), Math.max(0, S[1].hp)], maxHp: [S[0].maxHp, S[1].maxHp],
    dealt: [S[0].dmgDealt, S[1].dmgDealt],
    out: [S[0].out, S[1].out],
    report: S.map(s => s.units.map(u => (u ? { dmg: Math.round(u.dealt), sup: Math.round(u.sup), casts: u.casts } : null))),
  };

  function credit(map, amt) {
    let tot = 0; for (const v of map.values()) tot += v;
    if (tot <= 0) return;
    for (const [u, v] of map) u.dealt += amt * v / tot;
  }
  function frame(t) {
    return {
      t, ev: events,
      s: S.map(s => ({
        hp: s.hp, sh: s.shield, burn: s.burn, poison: s.poison, max: s.maxHp,
        ch: s.units.map(u => (u && !u.ko ? Math.max(0, Math.min(1, u.charge / cdOf(u))) : 0)),
        ko: s.units.map(u => !!(u && u.ko)), lv: s.units.map(u => (u ? u.lvl : 0)),
        dm: s.units.map(u => (u ? Math.round(u.dealt) : 0)), nt: s.ntrink,
        // per-cast output for the battle card chips: damage|heal|shield|burn|poison|multicast|evolved
        lt: s.units.map(u => (u && LIVE_IDS.has(u.id) ? (u.lt0 !== undefined ? u.lt0 : liveOf(u)) : '')),
        ef: s.units.map(u => (u ? [stat(u, 'dmg'), stat(u, 'heal'), stat(u, 'shield'), stat(u, 'burn'), stat(u, 'poison')].map(v => Math.round(v)).join('|') + '|' + multiOf(u) + '|' + (u.evo ? 1 : 0) : '')),
      })),
    };
  }
}

// effective numbers for the shop and the battle inspector: what each animal has at battle start
export function previewTeam(team, foe = null) {
  return simulate(team, foe || { mons: [null, null, null, null, null, null], maxHp: 1e9, trinkets: [] }, { preview: true })[0];
}

// ------------------------------------------------------------------ hidden team rating (ranked matchmaking)
// kill: seconds to empty a passive dummy with the team's own HP. survive: seconds lasted vs a par attacker.
export function rateTeam(team) {
  const hp = team.maxHp;
  const dummy = { mons: [null, null, null, null, null, null], maxHp: hp, trinkets: [] };
  const kill = simulate(team, dummy).t;
  const par = { mons: [null, null, null, null, null, null], maxHp: 1e9, trinkets: [], par: hp / 20 };
  const survive = simulate(team, par).t;
  return { kill, survive, rating: Math.round(survive / kill * 1000) / 1000 };
}
