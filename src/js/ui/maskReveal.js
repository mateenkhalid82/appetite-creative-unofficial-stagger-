// Reveals a photo through a fat brush stroke on hover; on leave the tail chases the head and erases it.
// Port of class `ae`: the image moves into an SVG <foreignObject> masked by a stroked path.
const NS = 'http://www.w3.org/2000/svg';
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const r2 = (n) => Math.round(100 * n) / 100;

export class MaskReveal {
  constructor({ container, pathD, viewBox = '0 0 100 100', minStroke = 1, maxStroke = 60, duration = 0.4 }) {
    if (!container) return;
    Object.assign(this, { container, minStroke, maxStroke, duration, head: 0, tail: 0, token: 0 });
    const id = `mask-reveal-${Math.random().toString(36).slice(2, 9)}`;
    const img = container.querySelector('img');
    const [, , w, h] = viewBox.split(' ').map(Number);
    container.innerHTML = '';

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('preserveAspectRatio', 'none');
    Object.assign(svg.style, { width: '100%', height: '100%', display: 'block' });
    const mask = document.createElementNS(NS, 'mask');
    mask.setAttribute('id', id);
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    this.path = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ d: pathD, fill: 'none', stroke: 'white', 'stroke-linejoin': 'round' })) this.path.setAttribute(k, v);
    mask.appendChild(this.path);
    const fo = document.createElementNS(NS, 'foreignObject');
    fo.setAttribute('width', w);
    fo.setAttribute('height', h);
    fo.setAttribute('mask', `url(#${id})`);
    const div = document.createElementNS('http://www.w3.org/1999/xhtml', 'div');
    Object.assign(div.style, { width: '100%', height: '100%', backgroundImage: `url(${img.getAttribute('src')})`, backgroundSize: 'cover', backgroundPosition: 'center' });
    fo.appendChild(div);
    svg.append(mask, fo);
    container.appendChild(svg);
    this.total = this.path.getTotalLength();
    this.paint();

    container.addEventListener('mouseenter', () => this.open());
    container.addEventListener('mouseleave', () => this.close());
  }

  open() {
    if (Math.max(0, this.head - this.tail) < 0.01) { this.head = 0; this.tail = 0; }
    if (Math.abs(this.head - this.total) < 0.01 && this.tail < 0.01) return;
    this.animateTo(this.total, 0);
  }
  close() {
    if (Math.max(0, this.head - this.tail) < 0.01) return;
    this.animateTo(this.head, this.head);
  }
  animateTo(head, tail) {
    const h0 = this.head, t0 = this.tail, ms = 1000 * this.duration, token = ++this.token, start = performance.now();
    const step = (now) => {
      if (token !== this.token) return;
      const p = Math.min(1, (now - start) / ms), e = easeOutCubic(p);
      this.head = h0 + (head - h0) * e;
      this.tail = t0 + (tail - t0) * e;
      this.paint();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // Stroke width grows with the visible length, so a full stroke covers the whole photo
  paint() {
    let len = Math.max(0, this.head - this.tail);
    const cap = this.total - 0.5;
    if (len > cap) len = Math.max(0, cap);
    const p = this.path;
    p.setAttribute('stroke-width', r2(this.minStroke + (this.maxStroke - this.minStroke) * (this.total > 0 ? len / this.total : 0)));
    p.setAttribute('stroke-dasharray', `${r2(len)} ${r2(this.total - len)}`);
    p.setAttribute('stroke-dashoffset', `${r2(-this.tail)}`);
    p.setAttribute('shape-rendering', 'geometricPrecision');
    p.setAttribute('stroke-linecap', len > 0.01 ? 'round' : 'butt');
  }
}
