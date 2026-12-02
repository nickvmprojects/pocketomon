// Contact sheet of every Wildlands sprite: original (left) and Game Boy Color palette (right), shiny below.
// Usage: node tools/gbc_sheet.mjs [out.png]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { MONS } from '../js/wild/data.js';
import { spritePixels, gbcPixels } from '../js/wild/art.js';

const S = 4, N = 20, COLS = 8;
const ids = [...MONS.map(m => [m.id, false]), ...MONS.filter(m => m.evo).map(m => [m.id, true]), ['legegg', false]];
const cellW = (N * 2 + 3) * S, cellH = (N + 2) * S;
const W = COLS * cellW, H = Math.ceil(ids.length / COLS) * cellH;
const img = Buffer.alloc(W * H * 3, 0xf0);
const put = (x0, y0, { px }) => px.forEach((c, i) => {
  if (!c) return;
  const x = (i % N) * S + x0, y = Math.floor(i / N) * S + y0;
  for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const o = ((y + dy) * W + x + dx) * 3; img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2]; }
});
ids.forEach(([id, evo], k) => {
  const x = (k % COLS) * cellW, y = Math.floor(k / COLS) * cellH + S;
  const sp = spritePixels(id, evo);
  put(x, y, sp); put(x + (N + 1) * S, y, gbcPixels(sp));
});
// PNG encode (RGB, no filter)
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const out = process.argv[2] || '/home/claude/scratch/gbc_sheet.png';
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', out, W + '×' + H);
