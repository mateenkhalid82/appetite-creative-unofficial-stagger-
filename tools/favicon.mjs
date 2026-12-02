// Favicon: the Appetite mark from the logo (four code modules, one signal red) on an ink tile.
// Writes favicon.svg + PNGs (16, 32, 180) into src/img/icons/. Run: node tools/favicon.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const INK = [12, 11, 12], RED = [232, 41, 58], WHITE = [255, 255, 255];
// Modules in a 32-unit tile: [x, y, size, radius, colour]
const MODS = [[6, 6, 9, 2, WHITE], [17, 6, 9, 2, RED], [6, 17, 9, 2, WHITE], [18.5, 18.5, 6, 1.4, WHITE]];
const TILE_R = 7;
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

writeFileSync('src/img/icons/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${TILE_R}" fill="${hex(INK)}"/>` +
  MODS.map(([x, y, s, r, c]) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="${hex(c)}"/>`).join('') + '</svg>');

// Tiny rasteriser: rounded rects with 4x4 supersampling, then a minimal PNG encoder
const inRR = (px, py, x, y, w, h, r) => {
  if (px < x || py < y || px > x + w || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r), cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
};
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]), sum = Buffer.alloc(4);
  len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};
function png(size, rounded) {
  const k = 32 / size, SS = 4, raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const px = (x + (sx + 0.5) / SS) * k, py = (y + (sy + 0.5) / SS) * k;
        if (rounded && !inRR(px, py, 0, 0, 32, 32, TILE_R)) continue;
        let c = INK;
        for (const [mx, my, s, rr, mc] of MODS) if (inRR(px, py, mx, my, s, s, rr)) c = mc;
        r += c[0]; g += c[1]; b += c[2]; a += 255;
      }
      const n = SS * SS, o = y * (size * 4 + 1) + 1 + x * 4;
      // straight alpha: average colour over covered samples only
      const cov = a / 255 || 1;
      raw[o] = r / cov; raw[o + 1] = g / cov; raw[o + 2] = b / cov; raw[o + 3] = a / n;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
writeFileSync('src/img/icons/favicon-16x16.png', png(16, true));
writeFileSync('src/img/icons/favicon-32x32.png', png(32, true));
writeFileSync('src/img/icons/apple-touch-icon.png', png(180, false)); // iOS rounds the corners itself
console.log('favicon.svg + 16/32/180 PNGs -> src/img/icons');
