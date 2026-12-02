// Hovering the logo swaps it for a one-shot transparent video, then swaps back. Port of class `ie`.
export class LogoVideo {
  constructor(navbar) {
    this.navbar = navbar;
    this.wrap = document.querySelector('.nl-logo');
    this.logo = document.querySelector('.nl-logo .head-logo');
    this.box = document.querySelector('.logo-video-hover');
    this.video = document.getElementById('logo-video');
    if (!this.wrap || !this.video || !this.box) return;
    this.active = false;
    this.wrap.addEventListener('mouseenter', () => { if (navbar.introReady && !navbar.isOpen && !this.active) this.start(); });
    this.video.addEventListener('ended', () => this.reset());
    window.addEventListener('resize', () => this.active && this.place());
  }
  start() {
    this.active = true;
    this.place();
    this.box.classList.remove('invisible');
    this.logo.style.opacity = '0';
    this.video.currentTime = 0;
    this.video.play().catch(() => {});
  }
  // Fixed-position so it can overflow the navbar's rounded clip
  place() {
    const r = this.wrap.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(this.box).fontSize);
    const w = 7.4 * em;
    Object.assign(this.box.style, { position: 'fixed', width: `${w}px`, height: `${w / 1.71111}px`, top: `${r.top - 1.067 * em}px`, left: `${r.left - 0.67 * em}px` });
  }
  reset() {
    this.active = false;
    Object.assign(this.box.style, { position: '', width: '', height: '', top: '', left: '' });
    this.box.classList.add('invisible');
    this.logo.style.opacity = '';
    this.video.currentTime = 0;
  }
  forceReset() { if (this.active) { this.video.pause(); this.reset(); } }
}
