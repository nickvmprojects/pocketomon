// Wildlands pixel art: every animal is a 20×20 sprite built from simple shapes (an archetype + parameters),
// then auto-outlined and shaded (light from above). Few pixels, strong silhouettes. Facing right (the front).
// spritePixels() is pure (used by tools to export a contact sheet); monImg() renders an <img> in the browser.
import { MON } from './data.js?v=0.8.6';

const N = 20;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (c, t, k) => c.map((v, i) => Math.round(v + (t[i] - v) * k));

// per animal: archetype + parameters + palette (m main, a alt, b belly, c accent, x beak/horn/legs, e eye)
const P = (m, a, b, c, x, e) => ({ m, a, b, c, x: x || '#2b2420', e: e || '#111111' });
export const ART = {
  leveret: { k: 'hare', p: P('#c9a27a', '#a07a55', '#f1e3cf', '#e8a0a0') },
  leveret_evo: { k: 'hare', big: 1, p: P('#a8835e', '#7d5c3e', '#efe0c8', '#e89090') },
  wombat: { k: 'quad', bw: 6.5, bh: 4, hr: 3.4, ears: 'round', tail: 'stub', legs: 'short', snout: 1, p: P('#8a6a4a', '#6a4e34', '#b8977a', '#3a2a1e') },
  tadpole: { k: 'tadpole', p: P('#4a5a4a', '#334033', '#7c8c6c', '#9aa88a') },
  tadpole_evo: { k: 'frog', bulky: 1, p: P('#5f8a3a', '#466a2a', '#e8e0a0', '#3a5a22') },
  bowerchick: { k: 'bird', bw: 4, bh: 3.6, beak: 'short', tail: 'short', p: P('#5a4a7a', '#3e335a', '#8a7aa0', '#ff8a3d', '#f2c14e') },
  bowerchick_evo: { k: 'bird', bw: 4.5, beak: 'short', tail: 'long', crest: 1, p: P('#2c2f7a', '#1e2058', '#4a50a8', '#ff8a3d', '#f2c14e', '#7fd0ff') },
  firefly: { k: 'fly', glow: 1, p: P('#3a3020', '#2a2418', '#6a5a3a', '#fff35a', '#2a2418') },
  grasshopper: { k: 'hopper', p: P('#7cc04a', '#5a9a32', '#b8e07a', '#4a7a22') },
  possumkit: { k: 'quad', bw: 4.5, bh: 2.8, hr: 2.6, ears: 'round', tail: 'thin', tailRole: 'c', legs: 'short', snout: 2, p: P('#b8b4b0', '#8a8682', '#e8e4e0', '#e8a0a8', '#e8a0a8') },
  possumkit_evo: { k: 'quad', bw: 5.5, bh: 3.2, hr: 3, ears: 'round', tail: 'thin', tailRole: 'c', legs: 'short', snout: 2, p: P('#9a96a8', '#6e6a80', '#e0dce8', '#e8a0a8', '#e8a0a8', '#b0a0ff') },
  vampbat: { k: 'bat', p: P('#4a3a4a', '#6a3a5a', '#8a6a7a', '#b03050', '#e8e0e0', '#ff4060') },
  raccoon: { k: 'quad', bw: 5.5, bh: 3.4, hr: 3.2, ears: 'round', tail: 'ring', legs: 'short', snout: 1, mask: 1, p: P('#8e8a86', '#6a6662', '#d8d4d0', '#2a2624', '#2b2420', '#ffffff') },
  stonefish: { k: 'fish', bumpy: 1, p: P('#8a7a62', '#6a5a46', '#a89878', '#c06a4a') },
  armadillo: { k: 'quad', bw: 6, bh: 3.6, hr: 2.4, ears: 'small', tail: 'thin', legs: 'short', snout: 2, shell: 1, p: P('#c8a888', '#9a7a5e', '#e0c8b0', '#7a5a42') },
  duckling: { k: 'bird', bw: 4.6, bh: 3.8, hr: 3.2, beak: 'duck', tail: 'short', fluffy: 1, p: P('#ffd84a', '#e8b82a', '#fff0a0', '#ff9a2a', '#ff9a2a') },
  wasp: { k: 'fly', stripes: 1, p: P('#ffcc22', '#2a2418', '#ffe070', '#2a2418', '#2a2418') },
  squirrel: { k: 'squirrel', p: P('#c0703a', '#9a5228', '#f0d8b8', '#8a4420') },
  tortoise: { k: 'quad', bw: 6, bh: 3.8, hr: 2.4, ears: 'none', tail: 'stub', legs: 'short', snout: 1, shell: 2, p: P('#8a9a5a', '#5a6a3a', '#c8c890', '#3e4a24') },
  beardragon: { k: 'lizard', frill: 1, p: P('#c8a060', '#a07a40', '#e8d0a0', '#e07a3a') },
  firetoad: { k: 'frog', spots: 1, p: P('#3a6a3a', '#2a4a2a', '#ff6a2a', '#1a2a1a') },
  conesnail: { k: 'snail', p: P('#e8d8b0', '#8a5a3a', '#f0e8d0', '#5a3a2a', '#c8a0c0') },
  redfox: { k: 'quad', bw: 5.5, bh: 3.2, hr: 2.9, ears: 'pointy', tail: 'bushy', tailTip: 1, legs: 'long', snout: 2, p: P('#e0602a', '#b04818', '#f8e8d8', '#2a1a14') },
  scarab: { k: 'beetle', p: P('#e0b030', '#a87a10', '#f8e080', '#7a5a08', '#3a2a08') },
  mantis: { k: 'shrimp', claw: 1, p: P('#3ac0a0', '#e04a8a', '#a0e8d0', '#ffcc30', '#ff6a3a') },
  blackcat: { k: 'quad', bw: 5, bh: 3, hr: 2.9, ears: 'pointy', tail: 'curl', legs: 'long', snout: 0, p: P('#2a2630', '#1a1820', '#3a3644', '#ffd84a', '#1a1820', '#ffd84a') },
  hamster: { k: 'quad', bw: 5, bh: 4, hr: 3.5, ears: 'round', tail: 'none', legs: 'short', snout: 0, cheeks: 1, p: P('#e8a860', '#c08040', '#fff0d8', '#f0b8a0') },
  baboon: { k: 'ape', face: 'red', p: P('#9a8a6a', '#7a6a4a', '#c8b898', '#d04a4a') },
  centipede: { k: 'centipede', p: P('#a03a2a', '#7a2a1a', '#d06a4a', '#ffb030', '#ffb030') },
  goldfish: { k: 'fish', fancy: 1, p: P('#ff8a2a', '#ffb050', '#ffd090', '#ffe8c0') },
  dragonfly: { k: 'dragonfly', p: P('#2a8ac0', '#1a5a8a', '#7ad0ff', '#d8f4ff', '#1a5a8a') },
  zombieant: { k: 'ant', shroom: 1, p: P('#6a4a3a', '#4a3226', '#8a6a5a', '#d8d0a0', '#2a1a14') },
  magpie: { k: 'bird', bw: 4.4, beak: 'short', tail: 'long', pied: 1, p: P('#1a1a2a', '#2a3a6a', '#f0f0f0', '#3a6ad0', '#1a1a1a') },
  waterdragon: { k: 'lizard', crest: 1, p: P('#4aa07a', '#2a7a5a', '#b8e8c8', '#2a5a7a') },
  secbird: { k: 'bird', bw: 4.2, bh: 3.4, hr: 2.6, beak: 'hook', tail: 'long', legs: 'long', crest: 2, p: P('#b8bcc0', '#2a2a2a', '#e8e8e8', '#2a2a2a', '#f0a030') },
  jellyfish: { k: 'jelly', p: P('#d07ae0', '#a050c0', '#f0c0f8', '#ff9af0') },
  python: { k: 'snake', pattern: 1, p: P('#8a7a4a', '#5a4a2a', '#c8b880', '#3a2e1a') },
  fireant: { k: 'ant', p: P('#d03a1a', '#a02a10', '#ff7a4a', '#ffb030', '#3a1a10') },
  rhino: { k: 'quad', bw: 7, bh: 4.2, hr: 3, ears: 'small', tail: 'stub', legs: 'short', snout: 2, horn: 1, p: P('#9a9a98', '#787876', '#c0c0bc', '#e8e0d0', '#e8e0d0') },
  barnowl: { k: 'owl', p: P('#d8a868', '#b08040', '#f8f0e8', '#8a6a40', '#e0c8a0') },
  cockroach: { k: 'beetle', long: 1, p: P('#7a3a1a', '#5a2a10', '#a85a2a', '#3a1a0a', '#3a1a0a') },
  snowmonkey: { k: 'ape', face: 'pink', p: P('#d8d0c8', '#a8a098', '#f0ece8', '#e87a7a') },
  pitviper: { k: 'snake', pattern: 2, p: P('#6a9a3a', '#4a7a2a', '#c8e090', '#3a5a1a') },
  raven: { k: 'bird', bw: 4.6, beak: 'long', tail: 'short', p: P('#2a2a3a', '#1a1a2a', '#3a3a4e', '#6a6aa0', '#1a1a1a', '#c0c0ff') },
  komodo: { k: 'lizard', big: 1, p: P('#7a6a4a', '#5a4a32', '#a89878', '#e05a4a') },
  hyena: { k: 'quad', bw: 5.5, bh: 3.4, hr: 3, ears: 'round', tail: 'thin', legs: 'long', snout: 2, spots: 1, slope: 1, p: P('#c8a870', '#a08050', '#e8d8b0', '#4a3a2a') },
  dartfrog: { k: 'frog', spots: 2, p: P('#2a7aff', '#1a4ac0', '#5aa0ff', '#1a1a2a') },
  pandacub: { k: 'quad', bw: 5, bh: 3.2, hr: 3, ears: 'round', tail: 'ring', legs: 'short', snout: 1, face: 1, p: P('#c8502a', '#8a3018', '#f8e8d8', '#5a2a14') },
  pandacub_evo: { k: 'quad', bw: 6, bh: 3.6, hr: 3.3, ears: 'round', tail: 'ring', legs: 'short', snout: 1, face: 1, flame: 1, p: P('#e0602a', '#9a3818', '#fff0e0', '#5a2a14') },
  jewelbeetle: { k: 'beetle', iridescent: 1, p: P('#2ac0a0', '#2a6ad0', '#8af0d0', '#c040c0', '#1a2a3a') },
  koala: { k: 'bear', koala: 1, p: P('#a8a8b0', '#808088', '#e8e8ec', '#2a2a30') },
  pangolin: { k: 'quad', bw: 6.2, bh: 3.6, hr: 2.4, ears: 'none', tail: 'thick', legs: 'short', snout: 2, scales: 1, p: P('#a8784a', '#7a5430', '#d8b088', '#5a3a1e') },
  gorilla: { k: 'ape', big: 1, face: 'dark', p: P('#3a3a42', '#2a2a30', '#5a5a66', '#a8a8b0') },
  goat: { k: 'quad', bw: 5.5, bh: 3.4, hr: 2.6, ears: 'small', tail: 'stub', legs: 'long', snout: 1, goatHorns: 1, beard: 1, p: P('#f0ece4', '#c8c0b4', '#ffffff', '#8a7a6a', '#8a7a6a') },
  whale: { k: 'whale', p: P('#4a6a9a', '#34507a', '#a8c0d8', '#2a3a5a') },
  hermitcrab: { k: 'crab', p: P('#e05a3a', '#c0a070', '#f0a080', '#8a6a4a', '#e05a3a') },
  pistolshrimp: { k: 'shrimp', claw: 2, p: P('#e85a4a', '#ffb070', '#ffc0b0', '#ff8a3d', '#ff6a3a') },
  eagle: { k: 'bird', bw: 4.8, bh: 3.8, hr: 2.8, beak: 'hook', tail: 'short', legs: 'short', head: 'gold', p: P('#6a4a2a', '#4a3218', '#8a6a42', '#e8c050', '#f0c030') },
  elephant: { k: 'elephant', p: P('#9a9aa4', '#7a7a84', '#c0c0c8', '#f0e8d8', '#f0e8d8') },
  crocodile: { k: 'lizard', croc: 1, p: P('#4a6a3a', '#34502a', '#a8b880', '#2a3a1a', '#f0f0e0') },
  platypus: { k: 'quad', bw: 5.5, bh: 3, hr: 2.6, ears: 'none', tail: 'flat', legs: 'short', snout: 3, bill: 1, p: P('#7a5a3a', '#5a3e26', '#a8886a', '#5a3e26', '#8a8a92') },
  cobra: { k: 'snake', hood: 1, p: P('#c8a040', '#8a6a20', '#f0e0a0', '#3a2a10') },
  chameleon: { k: 'lizard', curl: 1, casque: 1, p: P('#5ac04a', '#e0c030', '#b8f0a0', '#3a8ae0') },
  salamander: { k: 'lizard', small: 1, spots: 1, p: P('#2a2a2a', '#1a1a1a', '#3a3a3a', '#ffcc22', '#ffcc22', '#ffcc22') },
  grizzly: { k: 'bear', hump: 1, p: P('#7a5232', '#5a3a22', '#a8784e', '#2a1a10') },
  hornlizard: { k: 'lizard', horns: 1, wide: 1, p: P('#c8a070', '#9a7a50', '#e8d0a8', '#8a5a3a', '#f0e0c0') },
  peachick: { k: 'bird', bw: 4.2, beak: 'short', tail: 'short', crest: 3, p: P('#9a8a6a', '#7a6a4a', '#c8b898', '#2a8ac0', '#6a5a3a') },
  peachick_evo: { k: 'bird', bw: 4.4, beak: 'short', tail: 'fan', crest: 3, p: P('#2a6ad0', '#2a8a5a', '#3a9ae0', '#e0c030', '#6a5a3a') },
  seadragon: { k: 'seadragon', p: P('#d8a040', '#a87a20', '#f0d080', '#7ab040') },
  vulture: { k: 'bird', bw: 4.8, bh: 3.8, hr: 2.3, beak: 'hook', tail: 'short', legs: 'short', bald: 1, ruff: 1, p: P('#3a3230', '#2a2422', '#5a4e4a', '#e8b8a0', '#e8d0b0') },
};

// The Legendary Egg: a cream egg with gold and violet speckles, lit from the top left, with a dark outline.
function eggPixels() {
  const px = new Array(N * N).fill(null), ink = new Array(N * N).fill(0), cx = 9.5, cy = 11, rx = 6.2, ry = 7.6;
  const inside = (x, y) => { const dy = (y - cy) / ry, w = rx * (1 - 0.18 * dy); return ((x - cx) / w) ** 2 + dy * dy <= 1; };
  const spots = [[7, 8, 1], [12, 10, 2], [9, 14, 1], [12, 15, 2], [6, 12, 2], [10, 6, 1], [13, 13, 1]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!inside(x, y)) { if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1)) { px[y * N + x] = [24, 18, 14]; ink[y * N + x] = 1; } continue; }
    const light = (cx - 2 - x) * 0.05 + (cy - 4 - y) * 0.05;
    let c = [236, 222, 186].map(v => Math.max(0, Math.min(255, Math.round(v * (1 + light)))));
    const sp = spots.find(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) <= 0);
    const sp2 = spots.find(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) === 1 && (sx + sy) % 2 === 0);
    if (sp || sp2) c = (sp || sp2)[2] === 1 ? [232, 176, 48] : [150, 96, 210];
    if ((x - (cx - 2.5)) ** 2 + (y - (cy - 4)) ** 2 < 1.6) c = [255, 250, 232];
    px[y * N + x] = c;
  }
  return { n: N, px, ink };
}
export function spritePixels(id, evo) {
  if (id === 'legegg') return eggPixels();
  const spec = (evo && ART[id + '_evo']) || ART[id] || ART.wombat;
  const g = new Array(N * N).fill(null);
  const set = (x, y, r) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = r; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? g[y * N + x] : null);
  const ell = (cx, cy, rx, ry, r, onlyOn) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1 && (!onlyOn || onlyOn.includes(get(x, y)))) set(x, y, r);
    }
  };
  const rect = (x, y, w, h, r) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, r); };
  const line = (x0, y0, x1, y1, r, w = 1) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (w <= 1) set(x, y, r); else ell(x, y, w / 2, w / 2, r);
    }
  };
  const eye = (x, y, big) => { set(x, y, 'e'); if (big) { set(x, y - 1, 'e'); set(x - 1, y, 'w'); } };
  const s = spec;

  const legs4 = (bx, by, bw, bh, len, r = 'a') => {
    for (const lx of [bx - bw + 1.6, bx - bw + 3.2, bx + bw - 3.4, bx + bw - 1.8]) line(lx, by + bh - 1, lx, by + bh - 1 + len, r);
  };

  switch (s.k) {
    case 'quad': {
      const bw = s.bw || 5.5, bh = s.bh || 3.3, bx = 8.5, by = 13 - (s.legs === 'long' ? 1 : 0), hr = s.hr || 3;
      const leg = s.legs === 'long' ? 3.5 : s.legs === 'none' ? 0 : 2;
      // tail first (behind body)
      if (s.tail === 'bushy') { ell(bx - bw - 1.5, by - 2.5, 2.6, 3.6, 'm'); if (s.tailTip) ell(bx - bw - 2.4, by - 5.2, 1.4, 1.2, 'b'); }
      if (s.tail === 'thin') line(bx - bw + 1, by, bx - bw - 3.5, by - 2.5, s.tailRole || 'm');
      if (s.tail === 'curl') { line(bx - bw + 1, by, bx - bw - 2, by - 4, 'm'); line(bx - bw - 2, by - 4, bx - bw - 0.5, by - 6, 'm'); }
      if (s.tail === 'ring') { for (let i = 0; i < 5; i++) ell(bx - bw - 0.8 - i * 0.9, by - 1 - i * 0.9, 1.5, 1.5, i % 2 ? 'c' : 'm'); }
      if (s.tail === 'stub') ell(bx - bw, by - 1, 1.2, 1.2, 'm');
      if (s.tail === 'flat') ell(bx - bw - 1.5, by + 0.5, 2.6, 1.3, 'c');
      if (s.tail === 'thick') line(bx - bw + 1, by, bx - bw - 3, by + 2, 'm', 2.6);
      legs4(bx, by, bw, bh, leg, 'a');
      ell(bx, by, bw, bh, 'm');
      if (s.slope) ell(bx + 2, by - 1, bw - 2, bh, 'm');
      ell(bx + 1, by + 1.4, bw - 2, bh - 1.8, 'b', ['m']);
      if (s.shell) { ell(bx - 0.3, by - 0.6, bw + 0.2, bh + 0.2, 'a', null); for (let i = -2; i <= 2; i++) line(bx + i * 2, by - bh, bx + i * 2, by + bh - 1.5, s.shell === 2 ? 'c' : 'm'); if (s.shell === 2) ell(bx - 0.3, by - 0.8, bw - 2.2, bh - 1.6, 'c', ['a']); }
      if (s.scales) for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) set(bx + x * 2 + (y % 2), by - 2 + y * 1.6, 'a');
      if (s.spots) for (const [dx, dy] of [[-3, -1], [-1, 0], [1, -1.5], [3, 0], [-2, 1.5]]) set(bx + dx, by + dy, 'c');
      const hx = bx + bw - 0.4, hy = by - (s.legs === 'long' ? 2.6 : 2.2) - (hr - 2.6);
      if (s.ears === 'pointy') { line(hx - 1.2, hy - hr + 1, hx - 1.6, hy - hr - 1.8, 'm', 1.8); line(hx + 1, hy - hr + 1, hx + 1.4, hy - hr - 1.8, 'm', 1.8); }
      if (s.ears === 'round') { ell(hx - 1.6, hy - hr + 0.6, 1.3, 1.3, 'a'); ell(hx + 1.2, hy - hr + 0.4, 1.2, 1.2, 'a'); }
      if (s.ears === 'small') ell(hx - 1, hy - hr + 0.6, 0.9, 1, 'a');
      ell(hx, hy, hr, hr * 0.92, 'm');
      if (s.snout) { rect(hx + hr - 1, hy, s.snout + 1, 2, s.bill ? 'x' : 'm'); set(hx + hr + s.snout - 0.2, hy, s.bill ? 'x' : 'k'); }
      if (s.face) { ell(hx + 0.6, hy + 0.6, hr - 1, hr - 1.4, 'b', ['m']); }
      if (s.mask) { rect(hx - 1.6, hy - 1.4, hr + 2, 2, 'c'); set(hx - 1.6, hy - 1.6, 'b'); }
      if (s.cheeks) ell(hx + 0.6, hy + 1.4, 1.6, 1.2, 'c');
      if (s.horn) { line(hx + hr + s.snout - 0.6, hy - 0.4, hx + hr + s.snout - 0.2, hy - 3.2, 'x', 1.6); }
      if (s.goatHorns) { line(hx - 0.5, hy - hr + 0.8, hx - 3, hy - hr - 1.6, 'x', 1.4); line(hx - 3, hy - hr - 1.6, hx - 4, hy - hr + 0.4, 'x'); }
      if (s.beard) line(hx + 1.6, hy + 2, hx + 1.2, hy + 3.8, 'b');
      if (s.flame) { ell(bx - bw - 2.6, by - 5.5, 1.2, 1.6, 'c'); set(bx - bw - 2.6, by - 7.2, 'c'); }
      eye(hx + 1, hy - 0.8, hr >= 3.2);
      break;
    }
    case 'hare': {
      const big = s.big ? 1 : 0;
      ell(5.5, 13.5, 2, 1.4, 'b');
      ell(8.5, 12.5, 4.3 + big * 0.6, 3.8 + big * 0.4, 'm');
      ell(9.3, 13.6, 2.6, 2, 'b', ['m']);
      rect(10, 16, 4 + big, 1, 'a');
      const hx = 12.6 + big * 0.4, hy = 7.5;
      line(hx - 1.2, hy - 2, hx - 2.4, hy - 7 - big, 'm', 1.8); line(hx + 0.4, hy - 2, hx + 0.2, hy - 7.4 - big, 'm', 1.8);
      line(hx + 0.3, hy - 3, hx + 0.2, hy - 6.4 - big, 'c');
      ell(hx, hy, 3, 2.7, 'm');
      set(hx + 2.8, hy + 0.4, 'c');
      eye(hx + 1, hy - 0.6);
      break;
    }
    case 'squirrel': {
      ell(4.8, 7.5, 3.4, 5.6, 'm'); ell(5.6, 6.5, 2, 4, 'b', ['m']);
      ell(10, 12.5, 3.6, 4, 'm'); ell(10.8, 13.4, 2.2, 2.8, 'b', ['m']);
      rect(9, 16, 4, 1, 'a');
      ell(12.6, 7.4, 2.8, 2.5, 'm'); line(11.6, 5, 11.4, 3.6, 'm', 1.6);
      set(15, 7.8, 'k'); eye(13.4, 6.8);
      ell(13, 11.4, 1, 1, 'c');
      break;
    }
    case 'bird': {
      const bw = s.bw || 4.4, bh = s.bh || 3.6, bx = 9, by = 11.4, hr = s.hr || 2.8;
      if (s.tail === 'fan') { ell(4.5, 7.5, 4.4, 6.2, 'c'); for (const [x, y] of [[3, 4], [5.5, 2.6], [2.4, 7.6], [4.8, 6], [3.4, 10.4]]) { set(x, y, 'a'); set(x + 0.5, y, 'b'); } }
      if (s.tail === 'long') line(bx - bw + 1, by, bx - bw - 4, by + 1.2, 'a', 1.8);
      if (s.tail === 'short') line(bx - bw + 1, by, bx - bw - 1.6, by + 0.6, 'a', 1.6);
      if (s.legs === 'long') { line(bx - 0.6, by + bh - 1, bx - 1, by + bh + 3.6, 'x'); line(bx + 1.2, by + bh - 1, bx + 1.6, by + bh + 3.6, 'x'); }
      else { line(bx - 0.4, by + bh - 1, bx - 0.4, by + bh + 1.2, 'x'); line(bx + 1.2, by + bh - 1, bx + 1.2, by + bh + 1.2, 'x'); }
      ell(bx, by, bw, bh, 'm');
      ell(bx + 1.2, by + 1, bw - 1.6, bh - 1.5, s.pied ? 'b' : 'b', ['m']);
      ell(bx - 0.8, by - 0.2, bw - 1.2, bh - 1.4, 'a', ['m', 'b']);
      const hx = bx + bw - 1.4, hy = by - bh - hr + 2.6;
      if (s.crest === 1) line(hx - 0.6, hy - hr + 0.4, hx - 2.2, hy - hr - 1.6, 'c', 1.4);
      if (s.crest === 2) for (let i = 0; i < 3; i++) line(hx - 1, hy - 1 + i * 0.6, hx - 4.4, hy - 2.6 + i * 1.4, 'a');
      if (s.crest === 3) { line(hx, hy - hr, hx - 0.4, hy - hr - 2.2, 'x'); line(hx + 1, hy - hr, hx + 1.4, hy - hr - 2.2, 'x'); set(hx - 0.4, hy - hr - 2.6, 'c'); set(hx + 1.4, hy - hr - 2.6, 'c'); }
      if (s.ruff) ell(hx - 0.6, hy + hr - 0.4, hr + 0.6, 1.4, 'b');
      ell(hx, hy, hr, hr * 0.95, s.head === 'gold' ? 'c' : s.bald ? 'c' : 'm');
      if (s.fluffy) set(hx - 0.4, hy - hr - 0.4, 'm');
      const bxk = hx + hr - 0.6;
      if (s.beak === 'short') { set(bxk + 0.6, hy, 'x'); set(bxk + 1.4, hy + 0.2, 'x'); }
      if (s.beak === 'long') { line(bxk + 0.4, hy, bxk + 2.6, hy + 0.4, 'x'); }
      if (s.beak === 'hook') { set(bxk + 0.6, hy - 0.2, 'x'); set(bxk + 1.5, hy, 'x'); set(bxk + 1.5, hy + 1, 'x'); }
      if (s.beak === 'duck') rect(bxk + 0.2, hy + 0.2, 3, 1.4, 'x');
      eye(hx + 0.6, hy - 0.6, hr >= 3);
      break;
    }
    case 'owl': {
      ell(9.5, 11, 5, 6, 'm'); ell(10, 12.6, 3.6, 4, 'b', ['m']);
      for (const [x, y] of [[9, 12], [11, 13.5], [9.6, 15], [11.6, 11]]) set(x, y, 'c');
      ell(6.4, 11, 2.4, 4.4, 'a', ['m']);
      ell(10.2, 5.6, 4.2, 3.8, 'm'); ell(10.6, 6, 3.2, 3, 'b');
      eye(9.2, 5.6, true); eye(12.2, 5.6, true); set(10.8, 7.6, 'x');
      line(9, 17, 9, 17.6, 'x'); line(11.6, 17, 11.6, 17.6, 'x');
      break;
    }
    case 'bat': {
      for (const sx of [-1, 1]) {
        const tip = 10 + sx * 8.6;
        ell(10 + sx * 4.6, 9, 4.8, 3.2, 'a');
        line(10 + sx * 1.6, 7.6, tip, 5.2, 'm'); line(tip, 5.2, 10 + sx * 5, 12, 'm');
      }
      ell(10, 10, 2.6, 3.4, 'm'); ell(10, 5.8, 2.4, 2.2, 'm');
      line(8.8, 4.4, 8, 2.2, 'm', 1.4); line(11.2, 4.4, 12, 2.2, 'm', 1.4);
      set(9.2, 5.6, 'e'); set(10.8, 5.6, 'e'); set(10, 7.4, 'x');
      break;
    }
    case 'fly': {
      ell(8.2, 7.4, 3.4, 2.4, 'w'); ell(10.6, 6.8, 2.6, 2, 'w');
      ell(8, 11.2, 4.4, 2.6, 'm');
      if (s.stripes) for (const x of [6, 8.4, 10.6]) line(x, 9, x, 13.4, 'a');
      if (s.glow) ell(4.8, 11.6, 2.4, 2.2, 'c');
      ell(13, 10.4, 2.1, 2, s.stripes ? 'a' : 'm');
      line(13.4, 8.6, 15.6, 6.4, 'x'); for (const x of [7, 9, 11]) line(x, 13.4, x - 0.6, 15.2, 'x');
      if (s.stripes) set(3.4, 11.6, 'x');
      eye(13.8, 10.2);
      break;
    }
    case 'dragonfly': {
      ell(8, 6.6, 5.6, 1.6, 'w'); ell(8.6, 9.8, 5, 1.4, 'w');
      line(1.6, 8.6, 13, 8.4, 'm', 1.8);
      for (const x of [3, 5, 7, 9]) set(x, 8.2, 'a');
      ell(13.6, 8.2, 2.2, 2, 'a'); ell(15.4, 8, 1.6, 1.8, 'm');
      eye(16, 7.4);
      break;
    }
    case 'hopper': {
      ell(9, 11.6, 5.6, 2.2, 'm');
      line(6, 11, 10.4, 6.8, 'a', 2); line(10.4, 6.8, 4.6, 15.6, 'a', 1.4);
      line(12, 13, 13.2, 15.6, 'x'); line(14, 13, 15, 15.4, 'x');
      ell(14.8, 10.6, 2.4, 2.2, 'm');
      line(15.2, 8.6, 9, 4, 'x');
      set(8, 10.4, 'c'); set(10, 10.4, 'c');
      eye(15.6, 10.2);
      break;
    }
    case 'beetle': {
      const L = s.long ? 6.2 : 5.2;
      for (const x of [6, 9, 12]) { line(x, 13, x - 1.4, 16, 'x'); }
      ell(8.6, 11.6, L, 3.8, 'm');
      line(8.6 + L - 1, 8.4, 4, 11.6, s.iridescent ? 'c' : 'a');
      ell(10, 10.6, L - 2.6, 1.6, s.iridescent ? 'b' : 'b', ['m']);
      ell(8.6 + L + 0.8, 11.6, 2, 1.8, 'a');
      line(8.6 + L + 2, 10.4, 8.6 + L + 3.6, 8, 'x'); line(8.6 + L + 1.6, 10.2, 8.6 + L + 2.2, 7.6, 'x');
      eye(8.6 + L + 1.4, 11.2);
      break;
    }
    case 'ant': {
      for (const x of [7.6, 9.6, 11]) { line(x, 12, x - 1.6, 15.6, 'x'); line(x, 12, x + 1.2, 15.6, 'x'); }
      ell(4.8, 12, 3, 2.4, 'm'); ell(9.2, 11.6, 2, 1.5, 'm'); ell(13.4, 10.6, 2.4, 2.2, 'a');
      line(14.6, 8.8, 16.6, 6.4, 'x'); line(16.6, 6.4, 17.4, 7.4, 'x');
      if (s.shroom) { line(13.4, 8.4, 13.4, 4.6, 'c'); ell(13.4, 4, 2.2, 1.4, 'c'); set(12.8, 3.6, 'm'); }
      eye(14.4, 10.2);
      break;
    }
    case 'centipede': {
      const pts = [[3, 12], [5, 11], [7, 12], [9, 13], [11, 12], [13, 11], [15, 10.4]];
      pts.forEach(([x, y], i) => { line(x, y + 1, x - 0.6, y + 3, 'x'); line(x, y - 1, x - 0.6, y - 2.6, i < 6 ? 'x' : 'c'); });
      pts.forEach(([x, y], i) => ell(x, y, i === 6 ? 2 : 1.6, i === 6 ? 1.8 : 1.6, i % 2 ? 'a' : 'm'));
      line(16, 9, 17.6, 7, 'c'); eye(15.6, 10);
      break;
    }
    case 'fish': {
      const bump = s.bumpy;
      line(3, 10, 1, 7, 'a', 1.6); line(3, 10, 1, 13, 'a', 1.6);
      if (s.fancy) { ell(2.6, 7, 2, 2.6, 'a'); ell(2.6, 13, 2, 2.6, 'a'); }
      ell(9.4, 10, bump ? 6.4 : 6, bump ? 4.2 : 3.6, 'm');
      ell(10.4, 11.6, 4, 1.8, 'b', ['m']);
      line(7, 6.6, 10.6, 5.6, 'a', 1.4);
      if (bump) for (const [x, y] of [[7, 8], [9.6, 7], [12, 8.4], [6, 10.6], [8.6, 10], [11, 10.4]]) set(x, y, 'c');
      set(15, 11, 'x'); eye(13, 9, true);
      break;
    }
    case 'tadpole': {
      line(9, 11, 6, 13, 'a', 1.8); line(6, 13, 2.6, 11, 'a', 1.4); line(2.6, 11, 1, 12.4, 'a');
      ell(12.2, 10, 4.2, 3.4, 'm'); ell(12.8, 11.4, 2.6, 1.6, 'b', ['m']);
      eye(14, 8.8, true);
      break;
    }
    case 'frog': {
      const k = s.bulky ? 0.6 : 0;
      ell(5.6, 13.8, 3, 2.4, 'm');
      ell(9.4, 12, 5.6 + k, 4 + k, 'm');
      ell(10.4, 13.8, 3.6, 2, 'b', ['m']);
      ell(10.4, 7.8, 1.8, 1.8, 'm'); ell(13.6, 8.2, 1.8, 1.8, 'm');
      if (s.spots === 1) for (const [x, y] of [[6, 10], [8.4, 9.4], [6.6, 12.4]]) set(x, y, 'c');
      if (s.spots === 2) for (const [x, y] of [[5.6, 10.4], [8, 9.6], [10.2, 10.4], [6.4, 13], [12, 10.4]]) set(x, y, 'c');
      line(13, 15, 15, 16.4, 'a', 1.6); line(4, 16, 7.6, 16.4, 'a', 1.4);
      eye(10.6, 7.4, true); eye(13.8, 7.8, true);
      line(12.6, 11, 15, 11, 'a');
      break;
    }
    case 'snail': {
      ell(9.6, 15, 7, 1.6, 'm'); line(15.6, 14, 17.6, 11.4, 'm', 1.4); set(17.6, 11, 'x');
      ell(8.6, 10, 5.4, 4.6, 'a');
      for (let i = 0; i < 4; i++) line(4 + i * 2.4, 6.4, 5.4 + i * 2.4, 13.6, 'c');
      ell(8.6, 10, 2, 1.8, 'b');
      eye(16.6, 12.4);
      break;
    }
    case 'crab': {
      ell(6.2, 9.6, 4.4, 4.2, 'a'); ell(6.2, 9.6, 2.4, 2.2, 'c'); ell(6.6, 9.4, 0.9, 0.9, 'a');
      for (const x of [9, 11, 13]) line(x, 13, x + 0.6, 16, 'm');
      ell(11.6, 12, 3.4, 2.2, 'm');
      ell(15.6, 10.6, 2.2, 1.8, 'm'); line(15.6, 9, 17.4, 8.4, 'm', 1.4);
      line(12.6, 9.6, 13, 6.4, 'x'); line(14, 9.6, 14.6, 6.6, 'x'); set(13, 6, 'e'); set(14.6, 6.2, 'e');
      break;
    }
    case 'shrimp': {
      line(2, 11, 0.6, 8.4, 'b', 1.6); line(2, 11, 0.6, 13.6, 'b', 1.6);
      for (let i = 0; i < 5; i++) ell(3.6 + i * 2.2, 11 - Math.sin(i / 4 * Math.PI) * 1.6, 1.8, 2.2, i % 2 ? 'a' : 'm');
      ell(14.6, 9.6, 2.4, 2, 'm');
      for (const x of [6, 8, 10]) line(x, 12.6, x, 15, 'c');
      line(15.6, 8, 18.6, 4.6, 'x'); line(15, 8, 13, 3.6, 'x');
      if (s.claw === 1) { line(14.4, 11, 16.6, 14.6, 'c', 1.8); line(16.6, 14.6, 18.4, 12.4, 'c', 1.4); }
      if (s.claw === 2) { ell(16.8, 13, 2.4, 1.8, 'c'); set(18.6, 12.4, 'w'); }
      eye(15.6, 9, true);
      break;
    }
    case 'jelly': {
      for (let i = 0; i < 5; i++) { const x = 6 + i * 2; line(x, 10, x + (i % 2 ? 0.8 : -0.8), 17, i % 2 ? 'a' : 'c'); }
      ell(10, 8, 6.4, 5, 'm');
      for (let y = 9; y < 14; y++) for (let x = 0; x < N; x++) if (get(x, y) === 'm') set(x, y, null);
      ell(10, 7.6, 4, 2.6, 'b', ['m']);
      ell(8.4, 6, 1.2, 0.9, 'w');
      break;
    }
    case 'snake': {
      const pts = [[2, 15], [5, 16], [8, 14.6], [10, 12.6], [8.6, 10.4], [10.4, 8.4], [13.2, 7.6]];
      for (let i = 0; i < pts.length - 1; i++) line(...pts[i], ...pts[i + 1], 'm', 3);
      if (s.pattern) pts.slice(0, -1).forEach(([x, y], i) => set(x, y, s.pattern === 2 ? 'c' : i % 2 ? 'a' : 'c'));
      if (s.hood) ell(13.4, 8.4, 2.6, 3.8, 'a');
      ell(14.6, 6.8, 2.6, 2, 'm');
      ell(14.6, 7.8, 1.6, 0.8, 'b', ['m']);
      line(17, 7.4, 18.6, 7.8, 'x');
      eye(15.4, 6.2);
      break;
    }
    case 'lizard': {
      const big = s.big ? 0.8 : s.small ? -0.8 : 0, w = s.wide ? 1 : 0;
      if (s.curl) { line(5, 12.6, 2.4, 11, 'm', 1.6); ell(2.8, 9, 1.8, 1.8, 'm'); ell(2.8, 9, 0.7, 0.7, 'a'); }
      else line(5, 12.6, 0.6, s.croc ? 13 : 15.4, 'm', s.croc ? 2.4 : 1.6);
      for (const lx of [6.4, 8.8, 11.6, 13.6]) line(lx, 13.4, lx - 0.4, 15.4, 'a', 1.4);
      ell(9.4, 12.2, 5 + big + w, 2.4 + big * 0.5 + w * 0.6, 'm');
      ell(10, 13.4, 3.6 + big, 1.2, 'b', ['m']);
      if (s.croc) { rect(14, 10, 5.6, 2.2, 'm'); for (const x of [15, 17, 18.6]) set(x, 12.2, 'x'); ell(14.4, 10.6, 2.4, 2, 'm'); for (let x = 3; x < 14; x += 2) set(x, 10.2, 'a'); eye(14.6, 9.6); break; }
      const hx = 15 + big * 0.5, hy = 10.2 - big * 0.4;
      if (s.frill) ell(hx - 1, hy + 1.6, 2.2, 2, 'c');
      if (s.crest) for (let x = 6; x < 14; x += 1.6) set(x, 9.8, 'c');
      if (s.horns) { for (const [x, y] of [[hx - 2, hy - 2.4], [hx - 0.6, hy - 2.8], [hx - 2.8, hy - 1]]) set(x, y, 'x'); for (let x = 6; x < 13; x += 2) set(x, 9.8, 'c'); }
      if (s.casque) ell(hx - 1.2, hy - 1.8, 1.6, 1.6, 'm');
      ell(hx, hy, 2.6, 2, 'm');
      rect(hx + 1.6, hy, 1.6, 1.2, 'm');
      if (s.spots) for (const [x, y] of [[6, 11], [8.6, 12], [11, 11], [13, 12.4], [hx, hy - 0.6]]) set(x, y, 'c');
      if (s.big) for (const [x, y] of [[7, 11.4], [10, 11], [12.4, 11.6]]) set(x, y, 'a');
      eye(hx + 0.8, hy - 0.6);
      break;
    }
    case 'ape': {
      const big = s.big ? 0.8 : 0;
      ell(8.8, 11.8, 4.6 + big, 5 + big, 'm');
      ell(9.8, 12.6, 2.6, 3.2, 'b', ['m']);
      line(12.2, 9, 14.2, 16.4, 'm', 2 + big); line(6, 15, 6, 17, 'a', 1.6); line(10.6, 15.4, 11, 17, 'a', 1.6);
      if (s.face === 'dark') ell(9, 7, 4.6, 2.4, 'm');
      ell(11.4, 6.2, 3.2 + big * 0.4, 3 + big * 0.4, 'm');
      ell(12.4, 6.8, 2.2, 2, s.face === 'red' || s.face === 'pink' ? 'c' : 'b');
      if (s.face === 'red') rect(13.4, 6.6, 2, 1.4, 'c');
      if (s.big) ell(8, 10, 2.8, 2, 'c', ['m']);
      eye(12.6, 5.8);
      break;
    }
    case 'bear': {
      ell(8.6, 12.2, 6 + (s.hump ? 0.6 : 0), 4.4, 'm');
      if (s.hump) ell(7.6, 8.6, 3, 1.6, 'm');
      ell(9.4, 13.6, 3.6, 2.4, 'b', ['m']);
      legs4(8.6, 12.2, 6, 4.4, 1.8, 'a');
      const hx = 14.2, hy = 8.6;
      if (s.koala) { ell(hx - 2.4, hy - 2.4, 2.2, 2, 'm'); ell(hx - 2.2, hy - 2.2, 1.2, 1, 'b'); ell(hx + 2, hy - 2.6, 1.8, 1.6, 'm'); }
      else { ell(hx - 1.8, hy - 2.6, 1.2, 1.2, 'a'); ell(hx + 1.2, hy - 2.8, 1.2, 1.2, 'a'); }
      ell(hx, hy, 3.2, 3, 'm');
      if (s.koala) ell(hx + 1.6, hy + 0.6, 1.2, 1.6, 'c'); else { rect(hx + 2, hy + 0.2, 2, 1.8, 'b'); set(hx + 3.6, hy + 0.2, 'k'); }
      eye(hx + 0.6, hy - 0.8);
      break;
    }
    case 'elephant': {
      ell(8.4, 11.2, 6.6, 4.6, 'm');
      legs4(8.4, 11.2, 6.6, 4.6, 2.2, 'a');
      line(2, 10, 1, 13, 'm');
      ell(14.2, 8.6, 3, 3.2, 'm');
      ell(12.4, 9.2, 2.6, 3.4, 'a');
      line(16.6, 9.6, 18.2, 14.6, 'm', 2); line(18.2, 14.6, 17.4, 16, 'm', 1.4);
      line(16, 11.4, 17.8, 12.2, 'x');
      eye(15, 7.8);
      break;
    }
    case 'whale': {
      line(3, 9, 0.6, 6, 'm', 2); line(3, 9, 1, 12, 'm', 2);
      ell(10.6, 10, 8, 4.4, 'm');
      ell(11.6, 12.4, 6, 1.8, 'b', ['m']);
      for (let x = 8; x < 17; x += 1.6) set(x, 12.6, 'a');
      line(10, 14, 8.6, 16, 'a', 1.6);
      eye(16, 9.6);
      ell(11, 4.4, 0.8, 1, 'w'); set(10.4, 3.4, 'w'); set(11.6, 3.4, 'w');
      break;
    }
    case 'seadragon': {
      line(6, 16, 4, 12, 'm', 1.6); line(4, 12, 7, 8, 'm', 2.2);
      ell(9.4, 9, 3.4, 2.6, 'm');
      ell(13, 6.8, 2, 1.8, 'm'); line(14.6, 7.2, 18, 7.6, 'm', 1.2);
      for (const [x, y] of [[6, 6.6], [9, 6], [11, 11.6], [5, 14], [8, 12], [3, 9.6], [12, 5]]) { ell(x, y, 1.2, 1, 'c'); }
      eye(13.4, 6.4);
      break;
    }
  }

  // auto-outline: empty pixels next to any filled pixel
  const out = g.slice();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (g[y * N + x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const v = get(x + dx, y + dy); return v && v !== 'w'; })) out[y * N + x] = 'o';
  }
  // colors with light from above: lighter where the pixel above is empty, darker where the pixel below is empty
  const pal = spec.p;
  const base = { m: pal.m, a: pal.a, b: pal.b, c: pal.c, x: pal.x, e: pal.e, k: '#111111', w: '#ffffff' };
  const ol = mix(hex(pal.m), [8, 6, 12], 0.82);
  const px = new Array(N * N).fill(null), ink = new Array(N * N).fill(0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = out[y * N + x]; if (!r) continue;
    if (r === 'o') { px[y * N + x] = ol; ink[y * N + x] = 1; continue; }
    let c = hex(base[r] || pal.m);
    if (r !== 'e' && r !== 'k' && r !== 'w') {
      const up = get(x, y - 1), dn = get(x, y + 1);
      if (!up) c = mix(c, [255, 255, 255], 0.22);
      else if (!dn) c = mix(c, [0, 0, 0], 0.25);
    }
    px[y * N + x] = c;
  }
  return { n: N, px, ink };
}

// ---------------------------------------------------------------- Game Boy Color palette (v0.8.6)
// Every sprite becomes 3 shades + ink, like a GBC cartridge: colours get saturation ×1.35, then k-means picks
// 3 shades; they are lifted −28 / +4 / +40 (dark, mid, light) and snapped to 15-bit colour (steps of 8).
// The outline and near-black pixels (eyes) become the ink colour #181818. Pure, so tools can use it too.
const INK = [24, 24, 24];
const lumOf = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
function saturate([r, g, b], k) {
  const l = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
  return [r, g, b].map(v => Math.max(0, Math.min(255, l + (v - l) * k)));
}
const snap15 = (v) => Math.max(0, Math.min(248, Math.round(v / 8) * 8));
export function gbcPixels({ n, px, ink }) {
  const out = new Array(px.length).fill(null), pts = [], at = [];
  px.forEach((c, i) => {
    if (!c) return;
    if ((ink && ink[i]) || lumOf(c) < 40) { out[i] = INK; return; }
    pts.push(saturate(c, 1.35)); at.push(i);
  });
  if (!pts.length) return { n, px: out };
  // k-means (k = 3) seeded with the darkest, median and lightest colours: deterministic
  const order = pts.map((p, i) => [lumOf(p), i]).sort((a, b) => a[0] - b[0]);
  const uniq = new Set(pts.map(p => p.map(Math.round).join())).size, k = Math.min(3, uniq);
  let cen = k === 1 ? [pts[order[0][1]]] : k === 2 ? [pts[order[0][1]], pts[order[order.length - 1][1]]]
    : [pts[order[0][1]], pts[order[order.length >> 1][1]], pts[order[order.length - 1][1]]];
  cen = cen.map(c => c.slice());
  let lab = new Array(pts.length).fill(0);
  for (let it = 0; it < 10; it++) {
    lab = pts.map(p => { let b = 0, bd = Infinity; cen.forEach((c, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = j; } }); return b; });
    cen = cen.map((c, j) => { const m = pts.filter((_, i) => lab[i] === j); return m.length ? [0, 1, 2].map(ch => m.reduce((a, p) => a + p[ch], 0) / m.length) : c; });
  }
  const rank = cen.map((c, j) => [lumOf(c), j]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const LIFT = k === 1 ? [4] : k === 2 ? [-28, 40] : [-28, 4, 40];
  const shade = []; rank.forEach((j, r) => { shade[j] = cen[j].map(v => snap15(v + LIFT[r])); });
  at.forEach((i, q) => { out[i] = shade[lab[q]]; });
  return { n, px: out };
}

// ---------------------------------------------------------------- browser rendering (cached data URLs)
const cache = new Map();
// Shiny palette: every color is turned ~50° round the color wheel, a little more saturated and brighter.
function shinyColor([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d > 1e-6) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  // pale and grey pixels (white goats, grey fins) get a soft gold tint, coloured ones turn round the wheel
  if (s < 0.18) { h = 45; s = Math.max(s, 0.45); } else h = (h + 50 + 360) % 360;
  s = Math.min(1, s * 1.15); const L = Math.min(0.9, l * 1.04);
  const c = (1 - Math.abs(2 * L - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = L - c / 2;
  const [R, G, B] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((R + m) * 255), Math.round((G + m) * 255), Math.round((B + m) * 255)];
}
export function monUrl(id, evo, shiny) {
  const key = id + (evo ? '*' : '') + (shiny ? '✦' : '');
  if (cache.has(key)) return cache.get(key);
  const sp = spritePixels(id, evo);
  if (shiny) sp.px = sp.px.map(c => (c ? shinyColor(c) : c));
  const { n, px } = gbcPixels(sp);
  const cv = document.createElement('canvas'); cv.width = n; cv.height = n;
  const cx = cv.getContext('2d'), im = cx.createImageData(n, n);
  px.forEach((c, i) => { if (!c) return; im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; });
  cx.putImageData(im, 0, 0);
  const url = cv.toDataURL();
  cache.set(key, url);
  return url;
}
export function monImg(m, cls = '') {
  const id = typeof m === 'string' ? m : m.id, evo = typeof m === 'string' ? false : !!m.evo, shiny = typeof m === 'string' ? false : !!m.shiny;
  return `<img class="px ${cls}" src="${monUrl(id, evo, shiny)}" alt="${MON[id] ? MON[id].name : ''}" draggable="false">`;
}
