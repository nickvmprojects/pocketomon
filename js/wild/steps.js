// Wildlands battle steps (v0.8.6): turns a battle log (simulate(..., { log: true })) into readable steps for the
// narrator and STEP mode. One step = one animal action: its cast with every Multicast repeat, plus the reactions it
// caused (triggered casts, K.O.s, evolutions, level ups, trinkets). Burn / Poison / sudden death ticks between two
// actions are bundled into one "tick" step. Each step carries the team state at its end (HP, Shield, Burn, Poison,
// K.O., level), rebuilt from the events so a step in the middle of a 0.1s frame shows the right numbers.
// Big moments get a ★ tag: biggest hit, K.O.s, evolutions, sudden death, comebacks (HP lead flips), final blow.
// Pure: runs in the browser and in Node (tools/wild_rules.mjs tests it).

const clone = (st) => st.map(x => ({ ...x, ko: x.ko.slice(), lv: x.lv.slice() }));

export function buildSteps(res) {
  const log = res.log, steps = [];
  const f0 = log[0];
  // state before any event: full HP, no shield, no stacks (battle start abilities can't deal damage)
  const st = f0.s.map(s => ({ hp: s.max, sh: 0, burn: 0, poison: 0, max: s.max, ko: s.ko.map(() => false), lv: s.lv.slice() }));
  let cur = null;
  const open = (kind, fi, o = {}) => { cur = { kind, fi0: fi, fi, t: log[fi].t, ev: [], ...o }; steps.push(cur); return cur; };
  for (let fi = 0; fi < log.length; fi++) {
    const f = log[fi];
    for (const e of f.ev) {
      const tick = e.k === 'dmg' && (e.kind === 'burn' || e.kind === 'poison' || e.kind === 'sudden');
      // battle start: an ability's effects come before its cast event, so the cast event claims the open step
      if (e.k === 'cast' && e.start && fi === 0) {
        if (cur && cur.loose && !cur.closed) Object.assign(cur, { s: e.s, pos: e.pos, loose: false }); else open('start', fi, { s: e.s, pos: e.pos });
        cur.closed = true;
      } else if (e.k === 'cast' && !e.trig && !e.start && !(e.rep > 0)) open('act', fi, { s: e.s, pos: e.pos });
      else if (e.k === 'sudden') open('sudden', fi);
      else if (tick) { if (!cur || cur.kind !== 'tick') open('tick', fi); }
      else if (!cur || cur.kind === 'tick' || cur.kind === 'sudden' || cur.closed) open('start', fi, { s: e.s, pos: e.pos, loose: true });
      cur.ev.push(e); cur.fi = fi; cur.t = f.t;
      // rebuild team state
      const S = e.s !== undefined ? st[e.s] : null;
      if (e.k === 'dmg') {
        let a = e.v;
        if (e.kind !== 'sudden' && S.sh > 0) { const ab = Math.min(S.sh, a); S.sh -= ab; a -= ab; }
        S.hp -= a;
        if (e.kind === 'burn') { S.burn -= 1; if (S.burn < 1) S.burn = 0; }
      } else if (e.k === 'heal') S.hp = Math.min(S.max, S.hp + e.v);
      else if (e.k === 'shield') S.sh += e.v;
      else if (e.k === 'fx') { if (e.fx === 'burn') S.burn += e.v; else S.poison += e.v; }
      else if (e.k === 'ko') S.ko[e.pos] = true;
      else if (e.k === 'revive') S.ko[e.pos] = false;
      else if (e.k === 'lvl') S.lv[e.pos] = e.lvl;
      if (cur) cur.st = clone(st);
    }
    // snap to the engine's numbers at the end of every frame (no drift)
    f.s.forEach((s, i) => { Object.assign(st[i], { hp: s.hp, sh: s.sh, burn: s.burn, poison: s.poison, ko: s.ko.slice(), lv: s.lv.slice() }); });
    if (cur && cur.fi === fi) cur.st = clone(st);
  }
  for (const sp of steps) summarize(sp);
  markStars(steps, res);
  return steps;
}

// numbers per acting animal: the main actor, then every animal that reacted
function summarize(sp) {
  const who = new Map(); let act = null;
  const get = (s, pos) => { const k = s * 10 + pos; if (!who.has(k)) who.set(k, { s, pos, n: 0, dmg: 0, heal: 0, shield: 0, burn: 0, poison: 0, trig: false }); return who.get(k); };
  sp.react = []; sp.dot = [{ burn: 0, poison: 0, sudden: 0 }, { burn: 0, poison: 0, sudden: 0 }];
  for (const e of sp.ev) {
    if (e.k === 'cast') { act = get(e.s, e.pos); act.n++; if (e.trig) act.trig = true; }
    else if (e.k === 'dmg' && e.kind === 'hit') { if (e.by !== undefined) get(1 - e.s, e.by).dmg += e.v; }
    else if (e.k === 'dmg') sp.dot[e.s][e.kind] += e.v;
    else if (e.k === 'heal' && act) act.heal += e.v;
    else if (e.k === 'shield' && act) act.shield += e.v;
    else if (e.k === 'fx' && act) act[e.fx] += e.v;
    else if (['ko', 'evo', 'lvl', 'trinket', 'revive', 'off'].includes(e.k)) sp.react.push(e);
  }
  const all = [...who.values()];
  sp.main = sp.s !== undefined ? who.get(sp.s * 10 + sp.pos) || null : null;
  sp.others = all.filter(x => x !== sp.main);
  sp.hit = all.reduce((a, x) => a + x.dmg, 0);
}

const STAR_RANK = { 'FINAL BLOW': 6, 'K.O.': 5, EVOLVED: 4, COMEBACK: 3, 'BIG HIT': 2, 'SUDDEN DEATH': 1 };
function star(sp, label) { if (!sp.star || STAR_RANK[label] > STAR_RANK[sp.star]) sp.star = label; }
function markStars(steps, res) {
  let big = null;
  for (const sp of steps) {
    if (sp.kind === 'act' && sp.hit > 0 && (!big || sp.hit > big.hit)) big = sp;
    if (sp.kind === 'act' && sp.react.some(e => e.k === 'ko')) star(sp, 'K.O.');
    if (sp.react.some(e => e.k === 'evo')) star(sp, 'EVOLVED');
    if (sp.kind === 'sudden') star(sp, 'SUDDEN DEATH');
  }
  if (big) star(big, 'BIG HIT');
  // comeback: the HP lead (by % of max HP) changes hands after 5s, when the new leader had trailed by 15%+; max twice
  let lead = 0, flips = 0, def = [0, 0]; // def[side]: how far that side has trailed since the last flip
  for (const sp of steps) {
    if (!sp.st) continue;
    const d = sp.st[0].hp / sp.st[0].max - sp.st[1].hp / sp.st[1].max;
    def = [Math.max(def[0], -d), Math.max(def[1], d)];
    const now = d > 0.02 ? 1 : d < -0.02 ? -1 : 0;
    if (now && lead && now !== lead) {
      const side = now === 1 ? 0 : 1;
      if (def[side] >= 0.15 && flips < 2 && sp.t >= 5) { star(sp, 'COMEBACK'); flips++; }
      def = [Math.max(0, -d), Math.max(0, d)];
    }
    if (now) lead = now;
  }
  const last = [...steps].reverse().find(sp => sp.kind === 'act' || sp.kind === 'tick');
  if (last && res.hp[res.winner === 0 ? 1 : 0] <= 0) star(last, 'FINAL BLOW');
}

// ------------------------------------------------------------------ narrator text
// names: [[side 0 names by slot], [side 1 ...]]. Your animals plain, the opponent's as "FOE X".
const n0 = (v) => Math.round(v);
export function stepText(sp, names) {
  const nm = (s, pos) => `${s ? 'FOE ' : ''}${names[s][pos] || '?'}`;
  const parts = (x) => {
    const out = [];
    if (x.dmg >= 0.5) out.push(`for ${n0(x.dmg)}`);
    if (x.burn >= 0.5) out.push(x.dmg >= 0.5 ? `+${n0(x.burn)} Burn` : `for ${n0(x.burn)} Burn`);
    if (x.poison >= 0.5) out.push(x.dmg >= 0.5 || x.burn >= 0.5 ? `+${n0(x.poison)} Poison` : `for ${n0(x.poison)} Poison`);
    const att = out.length ? `attacked${x.n > 1 ? ` ×${x.n}` : ''} ${out.join(' ')}` : '';
    const sup = [];
    if (x.heal >= 0.5) sup.push(`healed ${n0(x.heal)}`);
    if (x.shield >= 0.5) sup.push(`shielded ${n0(x.shield)}`);
    if (!att && sup.length && x.n > 1) sup[0] = sup[0].replace(/^(\w+)/, `$1 ×${x.n}`);
    return [att, ...sup].filter(Boolean).join(', ') || (x.n > 1 ? `acted ×${x.n}` : 'acted');
  };
  const react = () => {
    const bits = [];
    const trig = sp.others.filter(x => x.n > 0);
    for (const x of trig.slice(0, 3)) bits.push(`${nm(x.s, x.pos)} ${x.trig ? 'reacted' : 'joined'}${x.n > 1 ? ` ×${x.n}` : ''}${x.dmg >= 0.5 ? ` (${n0(x.dmg)})` : ''}`);
    if (trig.length > 3) bits.push(`+${trig.length - 3} more`);
    const seen = new Set();
    for (const e of sp.react) {
      const key = e.k + e.s + ':' + e.pos; if (seen.has(key)) continue; seen.add(key);
      if (e.k === 'ko') bits.push(`K.O. ${nm(e.s, e.pos)}`);
      else if (e.k === 'evo') bits.push(`${nm(e.s, e.pos)} EVOLVED`);
      else if (e.k === 'lvl') bits.push(`${nm(e.s, e.pos)} LV ${e.lvl}`);
      else if (e.k === 'revive') bits.push(`${nm(e.s, e.pos)} is back`);
      else if (e.k === 'off') bits.push(`${nm(e.s, e.pos)} switched off`);
    }
    const tr = sp.react.filter(e => e.k === 'trinket');
    if (tr.length) bits.push(`${tr.length} trinket${tr.length > 1 ? 's' : ''} found`);
    return bits.join(' · ');
  };
  if (sp.kind === 'tick') {
    const d = sp.dot, side = (s) => n0(d[s].burn + d[s].poison + d[s].sudden);
    const kinds = ['burn', 'poison', 'sudden'].filter(k => d[0][k] + d[1][k] >= 0.5);
    const label = kinds.map(k => (k === 'sudden' ? 'sudden death' : k)).join(' and ');
    const who = [[1, names.foe || 'FOE'], [0, 'YOU']].filter(([s]) => side(s) > 0).map(([s, w]) => `${w} -${side(s)}`).join(', ');
    return { line: `${label.charAt(0).toUpperCase() + label.slice(1)}: ${who}.`, sub: '', tick: true };
  }
  if (sp.kind === 'sudden') return { line: 'SUDDEN DEATH! Both teams start to drain.', sub: '' };
  if (sp.kind === 'start') {
    if (sp.loose || !sp.main) return { line: 'Trinkets kick in.', sub: react() };
    return { line: `Battle start: ${nm(sp.s, sp.pos)} ${sp.main.dmg + sp.main.heal + sp.main.shield + sp.main.burn + sp.main.poison >= 0.5 ? parts(sp.main) : 'activates'}.`, sub: react() };
  }
  const x = sp.main || { n: 1, dmg: 0, heal: 0, shield: 0, burn: 0, poison: 0 };
  return { line: `${nm(sp.s, sp.pos)} ${parts(x)}${sp.star === 'BIG HIT' || sp.star === 'FINAL BLOW' ? '!' : '.'}`, sub: react() };
}
