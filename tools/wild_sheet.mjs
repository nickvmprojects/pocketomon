// Exports a contact sheet PNG of every Wildlands sprite (and evolutions): node tools/wild_sheet.mjs out.png
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { spritePixels } from '../js/wild/art.js';
import { MONS } from '../js/wild/data.js';
const list = []; for (const m of MONS) { list.push([m.id, false]); if (m.evo) list.push([m.id, true]); }
const S = 6, N = 20, C = 9, pad = 4, cell = N * S + pad * 2, rows = Math.ceil(list.length / C);
const W = C * cell, H = rows * cell, buf = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { buf[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const o = y * (W * 3 + 1) + 1 + x * 3; const dark = ((Math.floor(x / cell) + Math.floor(y / cell)) % 2) ? 34 : 44; buf[o] = dark; buf[o + 1] = dark; buf[o + 2] = dark + 8; } }
list.forEach(([id, evo], k) => {
  const { px } = spritePixels(id, evo); const ox = (k % C) * cell + pad, oy = Math.floor(k / C) * cell + pad;
  px.forEach((c, i) => { if (!c) return; const x0 = (i % N) * S, y0 = Math.floor(i / N) * S;
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const o = (oy + y0 + dy) * (W * 3 + 1) + 1 + (ox + x0 + dx) * 3; buf[o] = c[0]; buf[o + 1] = c[1]; buf[o + 2] = c[2]; } });
});
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let r = 0xffffffff; for (const x of b) r = t[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(process.argv[2] || 'sheet.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(buf)), chunk('IEND', Buffer.alloc(0))]));
console.log(list.map(x => x[0] + (x[1] ? '*' : '')).join(' '));
