// Brush stroke drawn by progress 0..1: the dash grows along the path AND the stroke gets fatter,
// so a zig-zag path ends up covering the whole box. Port of class `ne`.
export class PathPaint {
  constructor({ desktopSvg, portraitSvg = null, minStroke = 1, maxStroke = 40 }) {
    this.desktopSvg = desktopSvg;
    this.portraitSvg = portraitSvg;
    this.minStroke = minStroke;
    this.maxStroke = maxStroke;
    this.progress = 0;
    this.mq = window.matchMedia('(orientation: portrait)');
    [desktopSvg, portraitSvg].filter(Boolean).forEach((s) => {
      const p = s.querySelector('path');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
    });
    this.mq.addEventListener('change', () => { this.select(); this.render(); });
    this.select();
    this.render();
  }

  select() {
    const portrait = this.mq.matches && this.portraitSvg;
    this.svg = portrait ? this.portraitSvg : this.desktopSvg;
    this.path = this.svg.querySelector('path');
    this.total = this.path.getTotalLength();
    this.desktopSvg.style.display = portrait ? 'none' : '';
    if (this.portraitSvg) this.portraitSvg.style.display = portrait ? '' : 'none';
  }

  setProgress(p) {
    this.progress = Math.max(0, Math.min(1, p));
    this.render();
  }

  render() {
    const len = this.total * this.progress;
    this.path.setAttribute('stroke-width', this.minStroke + (this.maxStroke - this.minStroke) * this.progress);
    this.path.setAttribute('stroke-dasharray', `${len} ${this.total}`);
    this.path.setAttribute('stroke-linecap', len > 0 ? 'round' : 'butt');
  }
}
