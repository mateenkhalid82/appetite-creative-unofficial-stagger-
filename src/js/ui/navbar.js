// Navbar: intro widen, menu open/close sequence. Port of class `te` (exact durations, delays and eases).
import { animate, stagger } from 'animejs';
import { isPortrait } from '../core/device.js';

const EASE_H_OPEN = 'outElastic(1, 0.4)';
const EASE_H_CLOSE = 'inOutCubic';
const EASE_W = 'inOutQuint';
const EASE_ITEMS = 'outElastic(0.65, 0.6)';
const ECHO_LEAD = 19;
const TRAVEL_VW = 25;

// Measure a CSS width token like --w-x6 in px
const tokenWidth = (token) => {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;width:var(${token})`;
  document.body.appendChild(d);
  const w = d.offsetWidth;
  d.remove();
  return w;
};

export class Navbar {
  constructor({ onBeforeOpen, scroller } = {}) {
    this.navbar = document.getElementById('nlNavbar');
    this.menuBtn = document.getElementById('nlMenuBtn');
    this.dropdown = document.getElementById('nlDropdown');
    this.echo = document.getElementById('nlEcho');
    if (!this.navbar) return;
    this.onBeforeOpen = onBeforeOpen;
    this.scroller = scroller;
    this.bar = this.navbar.querySelector('.nl-bar');
    this.langLinks = [...this.navbar.querySelectorAll('.nl-lang-list li:not(.act) a')];
    this.langBorders = [...this.navbar.querySelectorAll('.nl-lang-list li:not(.act) a .nl-lang-border')];
    this.langWrap = this.navbar.querySelector('.nl-lang-wrap');
    this.auditBtn = this.navbar.querySelector('.nl-audit-btn');
    this.logo = this.navbar.querySelector('.head-logo');
    this.items = [...this.navbar.querySelectorAll('.nl-nav-list li')];
    this.menuLabel = this.menuBtn.querySelector('.nl-label-menu');
    this.fader = document.querySelector('.mainmenu-fader-layout');
    const cs = getComputedStyle(document.documentElement);
    this.WHITE = cs.getPropertyValue('--white').trim() || '#ffffff';
    this.BROWN = cs.getPropertyValue('--brown').trim() || '#0c0b0c';
    this.BROWNBG = cs.getPropertyValue('--brown-bg').trim() || '#141214';
    this.PASTEL = cs.getPropertyValue('--pastel').trim() || '#f2f1ef';
    this.isOpen = false;
    this.introReady = false;
    this.running = [];
    this.openW = tokenWidth('--w-x6');
    this.measureClosed();
    this.barH = this.bar.offsetHeight;
    this.snapToIntro();
    this.bind();
  }

  travel() { return Math.round((window.innerWidth * TRAVEL_VW) / (100 / (isPortrait() ? 3 : 1))); }
  measureClosed() {
    if (isPortrait()) return;
    const w = this.navbar.style.width;
    if (w) this.navbar.style.width = '';
    this.closedW = this.navbar.offsetWidth;
    if (w) this.navbar.style.width = w;
  }
  go(t, p) {
    if (!t || (Array.isArray(t) && !t.length)) return;
    this.running.push(animate(t, p));
  }
  stopAll() { this.running.forEach((a) => { try { a.pause(); } catch {} }); this.running = []; }

  bind() {
    this.menuBtn.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));
    document.addEventListener('click', (e) => { if (this.isOpen && !this.navbar.contains(e.target)) this.close(); });
    // In-page anchors: smooth scroll (slow anchor lerp) and close the menu
    this.navbar.querySelectorAll('.nl-nav-list a[href*="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const [path, id] = a.getAttribute('href').split('#');
      if ((path.replace(/\/$/, '') || '/') !== (location.pathname.replace(/\/$/, '') || '/')) return;
      e.preventDefault();
      this.scroller?.scrollToAnchor(id);
      this.close();
    }));
    window.addEventListener('resize', () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        this.openW = tokenWidth('--w-x6');
        this.barH = this.bar.offsetHeight;
        if (!this.isOpen) { this.measureClosed(); if (this.echo) this.echo.style.height = `${this.barH}px`; return; }
        this.navbar.style.width = '';
        if (!isPortrait()) { this.closedW = this.navbar.offsetWidth; this.navbar.style.width = `${this.openW}px`; if (this.echo) this.echo.style.width = `${this.openW}px`; }
        this.dropdown.style.height = 'auto';
        const h = this.dropdown.offsetHeight;
        this.dropdown.style.height = `${h}px`;
        if (this.echo) this.echo.style.height = `${this.barH + h}px`;
      }, 100);
    });
  }

  // Start state before the intro: a one-column pill holding only the logo
  snapToIntro() {
    this.introReady = false;
    this.stopAll();
    this.isOpen = false;
    this.navbar.classList.remove('nl-open');
    const w = this.navbar.style.width;
    if (w) this.navbar.style.width = '';
    this.introNaturalW = this.navbar.offsetWidth;
    this.introW = tokenWidth(isPortrait() ? '--w-x3' : '--w-x1');
    this.dropdown.style.height = '0px';
    this.navbar.style.width = `${this.introW}px`;
    this.navbar.style.backgroundColor = this.WHITE;
    this.bar.style.gridTemplateColumns = '0 1fr 0';
    [this.menuBtn, this.auditBtn, this.langWrap].forEach((el) => el && (el.style.opacity = '0'));
    if (this.echo) { this.echo.style.height = `${this.barH}px`; this.echo.style.visibility = 'hidden'; }
    const t = this.travel();
    this.items.forEach((li) => { li.style.opacity = '0'; li.style.transform = `translateY(${-t}px)`; });
    this.langLinks.forEach((a) => { a.style.backgroundColor = 'rgba(255,255,255,0)'; });
  }

  introReveal() {
    this.go(this.navbar, { width: this.introNaturalW, duration: 700, ease: 'outQuint' });
    setTimeout(() => { this.navbar.style.width = ''; this.introReady = true; }, 760);
    setTimeout(() => { this.bar.style.gridTemplateColumns = ''; }, 450);
    this.go(this.menuBtn, { opacity: 1, duration: 350, ease: 'linear', delay: 450 });
    this.go(this.auditBtn, { opacity: 1, duration: 350, ease: 'linear', delay: 500 });
    this.go(this.langWrap, { opacity: 1, duration: 350, ease: 'linear', delay: 475 });
  }

  open() {
    this.stopAll();
    this.isOpen = true;
    this.onBeforeOpen?.();
    if (this.echo) this.echo.style.visibility = 'visible';
    this.navbar.classList.add('nl-open');
    this.menuBtn.setAttribute('aria-expanded', 'true');
    this.dropdown.setAttribute('aria-hidden', 'false');
    const portrait = isPortrait();
    const dh = this.dropdown.scrollHeight;
    const full = this.barH + dh;
    const lead = ECHO_LEAD + 250;
    if (portrait) {
      this.go(this.navbar, { backgroundColor: this.BROWNBG, duration: 420, ease: 'linear', delay: ECHO_LEAD });
      if (this.echo) this.go(this.echo, { height: full, duration: 1820, ease: EASE_H_OPEN, delay: lead });
      this.go(this.dropdown, { height: dh, duration: 1820, ease: EASE_H_OPEN, delay: lead + ECHO_LEAD });
    } else {
      if (this.echo) {
        this.go(this.echo, { width: this.openW, duration: 800, ease: EASE_W, delay: 0 });
        this.go(this.echo, { height: full, duration: 1300, ease: EASE_H_OPEN, delay: 750 - ECHO_LEAD });
      }
      this.go(this.navbar, { width: this.openW, backgroundColor: this.BROWNBG, duration: 800, ease: EASE_W, delay: ECHO_LEAD });
      this.go(this.dropdown, { height: dh, duration: 1300, ease: EASE_H_OPEN, delay: ECHO_LEAD + 750 });
    }
    this.go(this.menuBtn, { backgroundColor: this.WHITE, color: this.BROWN, duration: 350, ease: 'linear', delay: ECHO_LEAD });
    this.go(this.menuLabel, { color: this.BROWN, duration: 350, ease: 'linear', delay: ECHO_LEAD });
    this.go(this.auditBtn, { backgroundColor: this.WHITE, color: this.BROWN, duration: 350, ease: 'linear', delay: ECHO_LEAD });
    this.go(this.langLinks, { backgroundColor: this.WHITE, duration: 350, ease: 'linear', delay: ECHO_LEAD });
    this.go(this.langBorders, { borderColor: this.WHITE, duration: 350, ease: 'linear', delay: ECHO_LEAD });
    this.go(this.logo, { color: this.WHITE, duration: 500, ease: 'linear', delay: ECHO_LEAD });
    this.go(this.items, { opacity: 1, translateY: 0, duration: portrait ? 980 : 700, ease: EASE_ITEMS, delay: stagger(10, { start: portrait ? lead + ECHO_LEAD : ECHO_LEAD + 750 }) });
    if (this.fader) { this.fader.style.display = 'block'; this.go(this.fader, { opacity: [0, 0.56], duration: 900, ease: 'outQuad' }); }
  }

  close() {
    this.stopAll();
    this.isOpen = false;
    this.navbar.classList.remove('nl-open');
    this.menuBtn.setAttribute('aria-expanded', 'false');
    if (this.dropdown.contains(document.activeElement)) document.activeElement.blur();
    this.dropdown.setAttribute('aria-hidden', 'true');
    const portrait = isPortrait();
    const d = portrait ? 600 : 450;
    this.go(this.items, { opacity: 0, translateY: -this.travel(), duration: 180, ease: 'inQuart' });
    this.go(this.dropdown, { height: 0, duration: portrait ? 600 : 500, ease: EASE_H_CLOSE });
    if (this.echo) this.go(this.echo, { height: this.barH, duration: portrait ? 600 : 500, ease: EASE_H_CLOSE });
    if (portrait) {
      this.go(this.navbar, { backgroundColor: this.WHITE, duration: 300, ease: 'linear', delay: d });
      if (this.echo) setTimeout(() => { if (!this.isOpen) this.echo.style.visibility = 'hidden'; }, 650);
    } else {
      this.go(this.navbar, { width: this.closedW, backgroundColor: this.WHITE, duration: 600, ease: EASE_W, delay: d });
      if (this.echo) this.go(this.echo, { width: this.closedW, duration: 600, ease: EASE_W, delay: d });
      setTimeout(() => {
        if (this.isOpen) return;
        this.navbar.style.width = '';
        if (this.echo) { this.echo.style.width = ''; this.echo.style.visibility = 'hidden'; }
      }, d + 650);
    }
    this.go(this.menuBtn, { backgroundColor: this.BROWNBG, color: this.PASTEL, duration: 350, ease: 'linear', delay: d });
    this.go(this.menuLabel, { color: this.WHITE, duration: 350, ease: 'linear', delay: d });
    this.go(this.auditBtn, { backgroundColor: this.BROWNBG, color: this.WHITE, duration: 350, ease: 'linear', delay: d });
    this.go(this.langLinks, { backgroundColor: 'rgba(255,255,255,0)', duration: 350, ease: 'linear', delay: d });
    this.go(this.langBorders, { borderColor: this.BROWN, duration: 350, ease: 'linear', delay: d });
    this.go(this.logo, { color: this.BROWN, duration: 300, ease: 'linear', delay: d });
    if (this.fader) {
      const f = this.fader;
      this.go(f, { opacity: 0, duration: 900, ease: 'outQuad', onComplete: () => { f.style.display = 'none'; f.style.opacity = ''; } });
    }
  }
}
