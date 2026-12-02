// Card illustrations (problems, how it works, who it's for) drawn in a hand-inked style:
// hand-inked brown outlines (a displacement filter roughens every stroke), orange fills printed slightly
// off-register, speed lines, ink speckles and emphasis ticks. Colours are the site's theme tokens.
// Run: node tools/illustrations.mjs  (writes into src/img/ill/)
import { mkdirSync, writeFileSync } from 'node:fs';

// Appetite palette, matching the site tokens: ink, ink panel, signal red, paper
const INK = '#0c0b0c', DARK = '#141214', OR = '#e8293a', PAPER = '#f2f1ef', W = '#fff';
const FONT = 'font-family="Arial Black, Arial, sans-serif" font-weight="900"';
const OUT = 'src/img/ill';

// ---------- primitives
const rough = (scale = 3.2, seed = 4) =>
  `<defs><filter id="ink" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;
const svg = (w, h, body, { bg = null, seed = 4 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${rough(3.2, seed)}` +
  (bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : '') + `<g filter="url(#ink)">${body}</g></svg>`;

const line = (d, c = INK, w = 6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
// Off-register print fill: colour shifted down-left of its outline, like a two-colour print
const off = (d, c = OR, dx = -6, dy = 5) => `<path d="${d}" fill="${c}" transform="translate(${dx} ${dy})"/>`;
// A shape: optional base colour exactly under the line, optional off-register colour, then the outline
const shape = (d, { base = W, tint = null, c = INK, w = 6, dx, dy } = {}) =>
  (base ? fill(d, base) : '') + (tint ? off(d, tint, dx, dy) : '') + line(d, c, w);
const R = (x, y, w, h, r = 0) => `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
const C = (cx, cy, r) => `M${cx - r},${cy} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z`;
const E = (cx, cy, rx, ry) => `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0 Z`;
const txt = (x, y, size, c, s, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" ${FONT} ${extra}>${s}</text>`;

let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
// Ink speckles scattered in an ellipse
const speck = (cx, cy, rx, ry, n, c = OR, s = 7) => {
  seed = s; let o = '';
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()); o += `<circle cx="${(cx + Math.cos(a) * rx * d).toFixed(1)}" cy="${(cy + Math.sin(a) * ry * d).toFixed(1)}" r="${(0.8 + rnd() * 2.4).toFixed(1)}" fill="${c}"/>`; }
  return o;
};
// Tapered brush stroke (ground lines, shadows)
const brush = (x1, x2, y, t = 4, c = INK) => fill(`M${x1},${y} Q${(x1 + x2) / 2},${y - t} ${x2},${y} Q${(x1 + x2) / 2},${y + t} ${x1},${y} Z`, c);
// Emphasis ticks radiating from a point
const ticks = (cx, cy, r, angles, c = INK, w = 5, len = 16) => angles.map((a) => {
  const t = (a * Math.PI) / 180;
  return line(`M${cx + Math.cos(t) * r},${cy + Math.sin(t) * r} L${cx + Math.cos(t) * (r + len)},${cy + Math.sin(t) * (r + len)}`, c, w);
}).join('');
let clipN = 0;
// Diagonal ink hatching clipped to a shape (shadow sides)
const hatch = (d, c = INK, gap = 11, w = 2.4) => {
  const id = `h${++clipN}`, n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let l = '';
  for (let x = x0 - (y1 - y0); x < x1; x += gap) l += `M${x},${y1} L${x + (y1 - y0)},${y0} `;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${l}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" clip-path="url(#${id})" opacity=".55"/>`;
};
// Short white gloss streak on a coloured surface
const gloss = (x, y, len, c = W, w = 5) => line(`M${x},${y + len} Q${x},${y} ${x + len * 0.6},${y}`, c, w);
const sparkle = (cx, cy, r, c = OR) => fill(`M${cx},${cy - r} Q${cx},${cy} ${cx + r},${cy} Q${cx},${cy} ${cx},${cy + r} Q${cx},${cy} ${cx - r},${cy} Q${cx},${cy} ${cx},${cy - r} Z`, c);

// Small code: three finder squares + a few modules
const code = (x, y, s, c = INK, bg = W) => {
  const m = s / 7; let o = fill(R(x - m * 0.6, y - m * 0.6, s + m * 1.2, s + m * 1.2, m), bg);
  for (const [fx, fy] of [[0, 0], [4, 0], [0, 4]]) o += fill(R(x + fx * m, y + fy * m, 3 * m, 3 * m, m * 0.5), c) + fill(R(x + fx * m + m * 0.5, y + fy * m + m * 0.5, 2 * m, 2 * m, m * 0.3), bg) + fill(R(x + fx * m + m, y + fy * m + m, m, m, m * 0.2), c);
  for (const [cx, cy] of [[4, 4], [5, 5], [6, 4], [4, 6], [6, 6], [5, 3]]) o += fill(R(x + cx * m + m * 0.1, y + cy * m + m * 0.1, m * 0.8, m * 0.8, m * 0.2), c);
  return o;
};

// Gable-top carton: white body, orange band printed off-register, optional face / code
function carton(x, y, w, h, { band = OR, face = false, qr = false, c = INK, base = W, lw = 6 } = {}) {
  const t = h * 0.22;
  const top = `M${x},${y + t} L${x + w * 0.16},${y + h * 0.07} H${x + w * 0.84} L${x + w},${y + t} Z`;
  const fin = R(x + w * 0.16, y, w * 0.68, h * 0.07, 3);
  const body = R(x, y + t, w, h - t, 6);
  const bandD = R(x, y + t + (h - t) * 0.14, w, (h - t) * 0.2, 0);
  let o = shape(fin, { base, c, w: lw }) + shape(top, { base, c, w: lw }) + fill(body, base) + off(bandD, band) +
    hatch(R(x + w * 0.76, y + t, w * 0.24, h - t, 0), c, 10, lw * 0.4) + hatch(`M${x + w * 0.5},${y + h * 0.07} H${x + w * 0.84} L${x + w},${y + t} H${x + w * 0.5} Z`, c, 9, lw * 0.4) +
    line(`M${x + w * 0.5},${y + h * 0.07} V${y + t}`, c, lw * 0.6) + line(body, c, lw);
  if (face) {
    const fy = y + t + (h - t) * 0.58;
    o += fill(C(x + w * 0.36, fy, w * 0.045), c) + fill(C(x + w * 0.64, fy, w * 0.045), c) +
      line(`M${x + w * 0.34},${fy + h * 0.09} H${x + w * 0.66}`, c, lw * 0.8) +
      [0.39, 0.45, 0.51, 0.57, 0.63].map((k) => line(`M${x + w * k},${fy + h * 0.075} V${fy + h * 0.105}`, c, lw * 0.45)).join('');
  }
  if (qr) o += code(x + w * 0.28, y + t + (h - t) * 0.45, w * 0.44, c, base);
  return o;
}

const files = {};

// ================= Problem cards (538 x 400, white like the originals)
files['problem1.svg'] = svg(538, 400,
  brush(40, 470, 360, 5) + brush(120, 400, 378, 3) + speck(260, 350, 200, 18, 40) +
  `<g transform="rotate(-4 240 190)">` +
  shape(R(70, 70, 330, 230, 16)) + off(R(70, 70, 330, 40, 12), OR) + line(R(70, 70, 330, 230, 16)) + line('M70,110 H400') +
  [92, 114, 136].map((cx) => shape(C(cx, 90, 6), { w: 4 })).join('') +
  line('M100,150 H220', INK, 6) + line('M100,178 H200', INK, 6) + line('M100,206 H215', INK, 6) + line('M100,234 H180', INK, 6) +
  shape(R(245, 135, 125, 135, 10), { tint: OR }) + hatch(R(70, 255, 330, 45, 0), INK, 12) + line('M258,150 L357,255 M357,150 L258,255', INK, 3) + txt(272, 222, 40, INK, 'AD', 'opacity=".9"') +
  '</g>' +
  // cursor zipping past
  line('M150,300 H215', INK, 5) + line('M165,318 H220', INK, 5) + line('M182,336 H222', INK, 5) +
  shape('M232,282 L232,350 L248,336 L260,362 L274,356 L262,330 L285,330 Z', { w: 5 }) +
  // the stat badge
  `<g transform="rotate(10 452 92)">${shape(C(452, 92, 54), { base: OR })}${gloss(414, 66, 26)}${''}${txt(408, 101, 25, INK, '0.01%')}</g>` +
  ticks(452, 92, 64, [-150, -120, -90]));

files['problem2.svg'] = svg(538, 400,
  brush(70, 330, 362, 6) + brush(110, 290, 378, 3) + speck(200, 360, 140, 14, 30) +
  carton(125, 60, 160, 295, { face: true }) +
  // empty, sleepy speech bubble
  shape('M320,70 H470 Q500,70 500,100 V170 Q500,200 470,200 H380 L345,232 L350,200 H320 Q290,200 290,170 V100 Q290,70 320,70 Z', { tint: OR }) +
  [350, 395, 440].map((cx) => fill(C(cx, 135, 9), INK)).join('') + gloss(306, 88, 30) +
  txt(440, 270, 34, INK, 'z') + txt(468, 248, 26, INK, 'z') + txt(490, 230, 18, INK, 'z') +
  ticks(205, 60, 22, [-160, -130, -100, -70, -40]));

files['problem3.svg'] = svg(538, 400,
  brush(30, 510, 360, 5) + speck(270, 352, 230, 14, 34) +
  carton(50, 165, 105, 190, { qr: true }) +
  // dashed hop to the shop
  `<path d="M165,220 Q235,140 300,200" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 14"/>` +
  line('M284,186 L302,202 L280,210', INK, 5) +
  // shop with striped awning and a locked vault
  shape(R(310, 175, 190, 180, 4)) + hatch(R(310, 190, 190, 30, 0), INK, 10) +
  [0, 1, 2, 3, 4].map((i) => shape(`M${300 + i * 42},150 H${342 + i * 42} V178 Q${321 + i * 42},198 ${300 + i * 42},178 Z`, { base: i % 2 ? W : OR, w: 5 })).join('') +
  line('M300,150 H510', INK, 6) +
  shape(C(405, 270, 52), { tint: OR }) + shape(C(405, 270, 26), { w: 5 }) + line('M405,232 V244 M405,296 V308 M367,270 H379 M431,270 H443', INK, 5) +
  // the question the brand is left with
  `<g transform="rotate(-10 105 105)">${txt(70, 140, 110, OR, '?', `stroke="${INK}" stroke-width="5" paint-order="stroke"`)}</g>` +
  ticks(105, 95, 58, [-60, -30, 0]));

files['problem4.svg'] = svg(538, 400,
  brush(40, 500, 364, 5) + speck(280, 355, 210, 14, 30) +
  // press rollers
  shape(R(60, 70, 190, 56, 28), { tint: OR }) + shape(E(80, 98, 14, 26)) + shape(R(60, 134, 190, 46, 23)) + shape(E(80, 157, 12, 21)) +
  // printed sheet coming out
  shape('M120,180 H300 Q330,180 330,210 V340 H120 Z') + line('M150,215 H280 M150,243 H260 M150,271 H285', INK, 6) +
  `<g transform="rotate(-12 240 300)">${shape(R(175, 280, 150, 46, 8), { base: W, c: OR, w: 6 })}${txt(186, 314, 24, OR, 'PRINTED')}</g>` +
  // padlock
  line('M380,215 V185 Q380,140 425,140 Q470,140 470,185 V215', INK, 14) + line('M380,215 V185 Q380,140 425,140 Q470,140 470,185 V215', OR, 5) +
  shape(R(355, 210, 140, 115, 18), { base: OR }) + hatch(R(455, 210, 40, 115, 0), INK, 10) + gloss(372, 226, 30) + fill(C(425, 255, 12), INK) + line('M425,262 V292', INK, 9) +
  ticks(425, 265, 84, [-40, -15, 10], INK, 5, 14));

files['problem5.svg'] = svg(538, 400,
  brush(50, 480, 366, 5) + speck(250, 356, 200, 14, 30) +
  // clipboard + empty dashed chart
  shape(R(70, 55, 260, 300, 18), { base: OR }) + gloss(84, 70, 34) + shape(R(92, 85, 216, 250, 10)) + shape(R(150, 40, 100, 40, 10)) +
  line('M118,300 H285 M118,300 V120', INK, 5) +
  [[135, 0.35], [175, 0.6], [215, 0.45], [255, 0.75]].map(([x, v]) => `<path d="${R(x, 300 - 160 * v, 24, 160 * v, 4)}" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="7 7"/>`).join('') +
  // magnifier with the open question
  line('M425,255 L495,335', INK, 30) + line('M425,255 L495,335', OR, 16) +
  shape(C(390, 215, 72), { base: W, w: 9 }) + off(C(390, 215, 60), OR, -5, 5) + fill(C(390, 215, 56), W) +
  txt(363, 248, 92, INK, '?') + ticks(390, 215, 84, [-160, -130, -100]));

// ================= How it works (935 x 924, dark card; white ink art in the upper half like the originals)
const hw = (b) => svg(935, 924, b, { bg: DARK, seed: 9 });
files['hiw1.svg'] = hw(
  shape(C(467, 290, 165), { base: null, c: W, w: 8 }) + off(C(467, 290, 120), OR, -9, 7) + shape(C(467, 290, 120), { base: null, c: W, w: 8 }) +
  shape(C(467, 290, 70), { base: DARK, c: W, w: 8 }) + code(437, 260, 60, DARK, W) +
  // dart
  line('M770,70 L520,255', W, 14) + line('M770,70 L520,255', OR, 5) +
  shape('M770,70 L815,40 L800,85 Z', { base: OR, c: W, w: 6 }) + shape('M770,70 L800,30 L812,62 Z', { base: OR, c: W, w: 6 }) +
  ticks(520, 255, 38, [130, 160, 190, 220], W, 6, 22) + speck(467, 480, 230, 20, 36, OR, 11));

files['hiw2.svg'] = hw(
  `<g transform="rotate(-8 430 290)">` + shape(R(330, 90, 220, 400, 36), { base: DARK, c: W, w: 8 }) + shape(R(352, 130, 176, 300, 18), { base: null, c: W, w: 5 }) +
  [[372, 160, OR], [432, 160, W], [492, 160, OR], [372, 210, W], [432, 210, OR], [492, 210, W]].map(([x, y, c]) => fill(R(x, y, 46, 36, 6), c)).join('') +
  shape(C(440, 330, 20), { base: OR, c: W, w: 5 }) + line('M395,395 H485', W, 9) + line('M420,110 H460', W, 6) + '</g>' +
  // stylus sketching a squiggle
  line('M700,120 L590,330', W, 22) + line('M700,120 L590,330', OR, 10) + shape('M590,330 L578,366 L604,343 Z', { base: W, c: W, w: 5 }) +
  line('M560,385 Q600,360 630,395 T700,390', OR, 7) + sparkle(740, 220, 26) + sparkle(290, 150, 18, W) + speck(470, 520, 220, 18, 30, OR, 13));

files['hiw3.svg'] = hw(
  carton(190, 140, 190, 340, { c: W, base: DARK, qr: true, lw: 8 }) +
  `<path d="M590,250 L360,330 L360,430 Z" fill="${OR}" opacity=".35"/>` +
  `<g transform="rotate(12 650 280)">${shape(R(560, 90, 180, 350, 30), { base: DARK, c: W, w: 8 })}${shape(R(580, 125, 140, 260, 14), { base: null, c: W, w: 5 })}` +
  code(605, 170, 90, DARK, W) + fill(R(600, 300, 100, 40, 20), OR) + txt(616, 329, 24, DARK, 'PLAY') + '</g>' +
  sparkle(800, 150, 30) + sparkle(150, 170, 20, W) + sparkle(470, 160, 16) + speck(470, 500, 260, 18, 34, OR, 17));

files['hiw4.svg'] = hw(
  line('M180,460 H760 M180,460 V120', W, 8) +
  off('M200,440 L300,380 L390,400 L480,300 L570,320 L700,170 L700,440 Z', OR, -8, 6) +
  line('M200,440 L300,380 L390,400 L480,300 L570,320 L700,170', W, 9) + line('M660,170 H702 V212', W, 9) +
  [[300, 380], [390, 400], [480, 300], [570, 320]].map(([x, y]) => shape(C(x, y, 12), { base: DARK, c: W, w: 6 })).join('') +
  // flag planted at the peak
  line('M745,160 V70', W, 7) + shape('M745,72 L815,90 L745,112 Z', { base: OR, c: W, w: 6 }) +
  ticks(700, 170, 46, [-120, -90, -60], OR, 7, 24) + speck(470, 500, 260, 16, 30, OR, 19));

// ================= Who it's for icons (200 x 200 on white cards)
const ic = (b, s) => svg(200, 200, b, { seed: s });
files['icon1.svg'] = ic(carton(62, 22, 80, 150, { lw: 5 }) + brush(40, 165, 184, 4) + ticks(102, 22, 16, [-150, -120, -60, -30], INK, 4, 12), 3);
files['icon2.svg'] = ic(
  shape('M100,30 L170,62 L170,140 L100,174 L30,140 L30,62 Z', { w: 5 }) + off('M30,62 L100,96 L100,174 L30,140 Z', OR, -5, 4) +
  hatch('M100,96 L170,62 L170,140 L100,174 Z', INK, 9) + line('M30,62 L100,96 L170,62 M100,96 V174', INK, 5) + line('M65,46 L135,79', INK, 10) + line('M65,46 L135,79', OR, 4) +
  brush(30, 170, 188, 4) + ticks(170, 40, 10, [-90, -50, -10], INK, 4, 12), 5);
files['icon3.svg'] = ic(
  `<g transform="rotate(-38 92 92)">${fill(R(30, 66, 124, 54, 27), W)}${off('M92,66 H127 Q154,66 154,93 Q154,120 127,120 H92 Z', OR)}${line(R(30, 66, 124, 54, 27), INK, 5)}${line('M92,66 V120', INK, 5)}${line('M45,82 Q50,74 62,74', INK, 3)}</g>` +
  shape(E(130, 160, 26, 12), { w: 4 }) + shape(E(160, 140, 22, 10), { w: 4 }) + line('M118,160 H142', INK, 3) +
  ticks(60, 50, 20, [-160, -125, -90], INK, 4, 12), 7);
files['icon4.svg'] = ic(
  `<g transform="rotate(-10 100 100)">${shape('M20,60 H180 V85 Q164,85 164,100 Q164,115 180,115 V140 H20 V115 Q36,115 36,100 Q36,85 20,85 Z', { base: OR, w: 5 })}` +
  `<path d="M135,62 V138" stroke="${INK}" stroke-width="4" stroke-dasharray="6 8"/>${code(52, 74, 52, INK, OR)}</g>` +
  sparkle(170, 40, 14, INK) + brush(30, 170, 178, 4), 9);
files['icon5.svg'] = ic(
  shape('M100,62 C80,48 48,46 22,52 V160 C48,154 80,156 100,170 C120,156 152,154 178,160 V52 C152,46 120,48 100,62 Z', { w: 5 }) +
  off('M100,62 C80,48 48,46 22,52 V160 C48,154 80,156 100,170 Z', OR, -5, 4) +
  line('M100,62 C80,48 48,46 22,52 V160 C48,154 80,156 100,170 C120,156 152,154 178,160 V52 C152,46 120,48 100,62 Z M100,62 V170', INK, 5) +
  line('M118,85 H160 M118,105 H155 M118,125 H162', INK, 4) +
  shape('M100,34 c-8,-12 -26,-4 -19,10 l19,18 l19,-18 c7,-14 -11,-22 -19,-10z', { base: OR, w: 4 }) + brush(25, 175, 186, 4), 11);

// ================= Prefooter side art (transparent, sits on the paper page beside the character)
files['side-pack.svg'] = svg(460, 460,
  brush(40, 420, 432, 6) + brush(90, 360, 448, 3) + speck(230, 425, 190, 16, 40) +
  carton(50, 120, 150, 300, { qr: true }) +
  `<path d="M300,215 L170,265 L170,360 Z" fill="${OR}" opacity=".28"/>` +
  `<g transform="rotate(12 340 230)">${shape(R(270, 70, 150, 290, 26), { base: INK })}${shape(R(284, 100, 122, 220, 14), { base: W, w: 4 })}` +
  shape(C(345, 180, 30), { base: OR, w: 4 }) + fill('M336,165 L360,180 L336,195 Z', W) +
  line('M305,240 H385', INK, 7) + line('M305,262 H360', INK, 7) + fill(R(300, 285, 90, 22, 11), OR) + line('M330,82 H360', W, 5) + '</g>' +
  sparkle(430, 60, 22) + sparkle(30, 90, 14, INK) + sparkle(250, 40, 12) +
  ticks(125, 120, 20, [-150, -120, -90, -60, -30], INK, 5, 14), { seed: 21 });

mkdirSync(OUT, { recursive: true });
for (const [name, content] of Object.entries(files)) writeFileSync(`${OUT}/${name}`, content);
console.log(`${Object.keys(files).length} card illustrations -> ${OUT}`);
