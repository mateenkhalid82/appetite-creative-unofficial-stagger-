// Morphs one SVG path through three shapes (from -> mid -> to) by progress 0..1.
// Replaces the live site's Snap.svg usage (class `k`): paths are converted to absolute cubic segments
// so shapes written with mixed c/C commands can be interpolated number by number.

// Snap's mina easings (exact formulas from snap.svg-min.js; note Snap's "easeout" is pow 1.7)
export const mina = {
  linear: (n) => n,
  easeout: (n) => Math.pow(n, 1.7),
  easein: (n) => Math.pow(n, 0.48),
  easeinout: (a) => {
    if (a === 1) return 1;
    if (a === 0) return 0;
    const b = 0.48 - a / 1.04, c = Math.sqrt(0.1734 + b * b), d = c - b, e = Math.pow(Math.abs(d), 1 / 3) * (d < 0 ? -1 : 1);
    const f = -c - b, g = Math.pow(Math.abs(f), 1 / 3) * (f < 0 ? -1 : 1), h = e + g + 0.5;
    return 3 * (1 - h) * h * h + h * h * h;
  },
};

// Handles the commands these shapes use: M, C/c, L/l, H/h, V/v, Z. Lines become cubics (Snap's l2c).
export function toCubic(d) {
  const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  const out = [];
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = '';
  const num = () => parseFloat(tok[i++]);
  const line = (nx, ny) => { out.push([x, y, nx, ny, nx, ny]); x = nx; y = ny; };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase();
    switch (cmd.toUpperCase()) {
      case 'M': x = (rel ? x : 0) + num(); y = (rel ? y : 0) + num(); sx = x; sy = y; out.push(['M', x, y]); cmd = rel ? 'l' : 'L'; break;
      case 'C': { const ox = rel ? x : 0, oy = rel ? y : 0; const p = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy]; out.push(p); x = p[4]; y = p[5]; break; }
      case 'L': line((rel ? x : 0) + num(), (rel ? y : 0) + num()); break;
      case 'H': line((rel ? x : 0) + num(), y); break;
      case 'V': line(x, (rel ? y : 0) + num()); break;
      case 'Z': out.push(['Z']); x = sx; y = sy; break;
      default: throw new Error(`blobMorph: unsupported path command ${cmd}`);
    }
  }
  return out;
}

const lerpSeg = (a, b, t) => a.map((v, k) => (typeof v === 'string' ? v : v + (b[k] - v) * t));
const toD = (segs) => segs.map((s) => (s[0] === 'M' || s[0] === 'Z' ? s.join(' ') : `C ${s.join(' ')}`)).join(' ');

export class BlobMorph {
  constructor(svg, { from, mid, to }) {
    this.f = toCubic(from); this.m = toCubic(mid); this.t = toCubic(to);
    if (this.f.length !== this.m.length || this.m.length !== this.t.length) throw new Error('blobMorph: shapes differ in segment count');
    this.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.appendChild(this.path);
    this.playing = false;
  }
  setProgress(p) {
    const segs = p <= 0.5
      ? this.f.map((s, k) => lerpSeg(s, this.m[k], 2 * p))
      : this.m.map((s, k) => lerpSeg(s, this.t[k], 2 * (p - 0.5)));
    this.path.setAttribute('d', toD(segs));
  }
  play(direction = 'forward', duration = 1000, ease = mina.linear) {
    if (this.playing) return;
    this.playing = true;
    const a = direction === 'forward' ? 0 : 1, b = 1 - a, t0 = performance.now();
    this.setProgress(a);
    const step = (now) => {
      if (!this.playing) return;
      const r = Math.min((now - t0) / duration, 1);
      this.setProgress(a + (b - a) * ease(r));
      if (r < 1) requestAnimationFrame(step); else this.playing = false;
    };
    requestAnimationFrame(step);
  }
}

export const SHAPES = {
  from: 'M3000,1000c0,0-2247.49,0-2499,0C249.49,1000,0,796.66,0,497C0,196.03,246.85,0,501,0c246.16,0,2499,0,2499,0V1000z',
  mid: 'M3000,1000c0,0-2998.81,0-3000,0c-1.2,0,0-203.34,0-503C0,196.03-0.79,0,0,0c0.53,0,3000,0,3000,0V1000z',
  to: 'M3000,1000c0,0-2998.81,0-3000,0c-1.2,0,501-36,501-503C501,41.27-0.79,0,0,0c0.53,0,3000,0,3000,0V1000z',
};
