// Port of the live site's lerp scroller (class `mt` in common.js). Wheel/touch are intercepted and the
// page is moved with window.scrollTo each frame; `onFrame(y)` drives the scroll animations.
export class SmoothScroll {
  constructor(onFrame) {
    this.onFrame = onFrame;
    this.scrollSpeed = 0.08;
    this.anchorScrollSpeed = 0.035;
    this.scrollAcceleration = 1.8;
    this.touchAcceleration = 4.5;
    this.designViewportHeight = 900;
    this.axisLockThreshold = 6;
    this.currentScroll = this.targetScroll = this.previousScrollValue = window.scrollY;
    this.isAnimating = false;
    this.paused = false;
    this.anchorScrolling = false;
    this.axisLock = null;
    this.direction = 'none';
    this.rafId = null;
    this.tick = this.tick.bind(this);
    history.scrollRestoration = 'manual';
    this.listen();
  }

  viewportFactor() { return Math.max(0.75, Math.min(2.2, window.innerHeight / this.designViewportHeight)); }
  maxScroll() { return document.documentElement.scrollHeight - window.innerHeight; }

  processDelta(d) {
    const a = Math.abs(d);
    if (a < 0.5) return 0;
    const s = Math.min(Math.pow(a, 0.9) * this.viewportFactor(), 0.16 * window.innerHeight);
    return Math.sign(d) * s;
  }

  update(delta, anchor = false) {
    if (!anchor) this.anchorScrolling = false;
    this.targetScroll = Math.max(0, Math.min(this.maxScroll(), this.targetScroll + delta));
    if (!this.isAnimating) { this.isAnimating = true; this.rafId = requestAnimationFrame(this.tick); }
  }

  tick() {
    if (!this.isAnimating) return;
    const k = this.anchorScrolling ? this.anchorScrollSpeed : this.scrollSpeed;
    this.currentScroll = (1 - k) * this.currentScroll + k * this.targetScroll;
    if (this.currentScroll > this.previousScrollValue) this.direction = 'down';
    else if (this.currentScroll < this.previousScrollValue) this.direction = 'up';
    this.previousScrollValue = this.currentScroll;
    document.documentElement.classList.add('scrolling');
    window.scrollTo(0, this.currentScroll);
    this.onFrame(this.currentScroll);
    if (Math.abs(this.targetScroll - this.currentScroll) > 0.5) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.isAnimating = false;
      this.rafId = null;
      this.anchorScrolling = false;
      document.documentElement.classList.remove('scrolling');
      this.currentScroll = this.targetScroll;
      window.scrollTo(0, this.currentScroll);
    }
  }

  // Elements can opt out: data-custom-scroll (all), -wheel, -touch, or -axis="horizontal|vertical" (native on that axis)
  customMode(target) {
    const el = target?.closest?.('[data-custom-scroll], [data-custom-scroll-wheel], [data-custom-scroll-touch], [data-custom-scroll-axis]');
    if (!el) return null;
    const axis = el.getAttribute('data-custom-scroll-axis');
    const full = el.hasAttribute('data-custom-scroll');
    return {
      wheelBlocked: full || el.hasAttribute('data-custom-scroll-wheel'),
      touchBlocked: full || el.hasAttribute('data-custom-scroll-touch'),
      axis: axis === 'horizontal' || axis === 'vertical' ? axis : null,
    };
  }
  nativeAxis(axis, horizontal) { return (axis === 'horizontal' && horizontal) || (axis === 'vertical' && !horizontal); }

  listen() {
    document.addEventListener('wheel', (e) => {
      if (e.ctrlKey || this.paused) return;
      const m = this.customMode(e.target);
      if (m && m.wheelBlocked && !m.axis) return;
      if (m && m.axis && this.nativeAxis(m.axis, Math.abs(e.deltaX) > Math.abs(e.deltaY))) return;
      e.preventDefault();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;
      if (e.deltaMode === 2) d *= window.innerHeight;
      d = this.processDelta(d);
      if (d) this.update(d * this.scrollAcceleration);
    }, { passive: false });

    document.addEventListener('touchstart', (e) => { this.tx = e.touches[0].clientX; this.ty = e.touches[0].clientY; this.axisLock = null; }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (this.paused) return;
      const m = this.customMode(e.target);
      const x = e.touches[0].clientX, y = e.touches[0].clientY;
      if (m && m.touchBlocked && !m.axis) { this.tx = x; this.ty = y; return; }
      if (m && m.axis) {
        if (this.axisLock === null) {
          const dx = x - this.tx, dy = y - this.ty;
          if (Math.abs(dx) < this.axisLockThreshold && Math.abs(dy) < this.axisLockThreshold) return;
          this.axisLock = this.nativeAxis(m.axis, Math.abs(dx) > Math.abs(dy)) ? 'native' : 'engine';
        }
        if (this.axisLock === 'native') { this.tx = x; this.ty = y; return; }
      }
      e.preventDefault();
      const d = (this.ty - y) * this.touchAcceleration * this.viewportFactor();
      this.tx = x; this.ty = y;
      this.update(d);
    }, { passive: false });
    document.addEventListener('touchend', () => { this.axisLock = null; }, { passive: true });

    // Keyboard, scrollbar drag, find-in-page: follow the native scroll
    document.addEventListener('scroll', () => {
      if (this.isAnimating || this.paused) return;
      this.currentScroll = this.targetScroll = window.scrollY;
      this.onFrame(this.currentScroll);
    }, { passive: true });
    window.addEventListener('resize', () => {
      const max = this.maxScroll();
      this.currentScroll = Math.max(0, Math.min(max, this.currentScroll));
      this.targetScroll = Math.max(0, Math.min(max, this.targetScroll));
    }, { passive: true });
  }

  disable() { this.paused = true; document.documentElement.classList.add('disable-scroll'); }
  enable() { this.paused = false; document.documentElement.classList.remove('disable-scroll'); }
  isScrolling() { return Math.abs(this.targetScroll - this.currentScroll) >= 0.5; }

  scrollToAnchor(id) {
    const el = document.getElementById(id);
    if (!el) return;
    this.anchorScrolling = true;
    this.update(el.getBoundingClientRect().top + window.scrollY - this.targetScroll, true);
  }
}
