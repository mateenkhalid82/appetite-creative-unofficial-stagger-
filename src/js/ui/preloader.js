// Loader + the brown/orange/white swoosh. Port of $(), U() and Q() from common.js, same timings.
// The live site swaps pages by AJAX behind the swoosh; here each page is a real page load (WordPress-friendly):
// clicking an internal link plays the cover swoosh, then the next page opens covered and plays the reveal.
// First page of a visit shows the running man; later pages show only the small % counter (live: `I` flag).
import { animate } from 'animejs';
import { BlobMorph, SHAPES, mina } from './blobMorph.js';

const $ = (id) => document.getElementById(id);
const layout = $('loaderLayout');
const VISITED = 'ordix-visited';
const P = 1400; // live: minimum transition time

export const firstVisit = !document.documentElement.classList.contains(VISITED);

// Brown is on top (pbg-1), then orange, then white underneath
export const blobs = ['preloaderBackground', 'preloaderBackground2', 'preloaderBackground3'].map((id) => {
  const b = new BlobMorph($(id), SHAPES);
  b.setProgress(1);
  return b;
});

// Counts every .magic-preload image/video; resolves when all have loaded, updating the counter as they do
export function loadAssets() {
  const els = [...document.querySelectorAll('.magic-preload')];
  const total = els.length;
  let left = total;
  if (!total) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { left--; progress(total, left); if (left === 0) resolve(); };
    els.forEach((el) => {
      if (el.tagName === 'IMG') {
        if (el.complete && el.naturalWidth) return done();
        el.addEventListener('load', done, { once: true });
        el.addEventListener('error', done, { once: true });
      } else if (el.readyState >= 2) done();
      else {
        el.addEventListener('loadeddata', done, { once: true });
        el.addEventListener('error', done, { once: true });
      }
    });
  });
}

// First visit: bar moves -110% -> -45% while assets load and the counter shows 0-55%. At 100% the rest runs
// on a timer: +330 ms counter 55->100% and bar -> 0% over 1 s, then the runner exits right and hides.
function progress(total, left) {
  const n = Math.round(100 - (100 * left) / total);
  $('loading_progress').innerText = `${n}%`;
  if (!firstVisit) return;
  const bar = $('lmProgressBar'), counter = $('loading_progress2'), video = $('lm-video');
  counter.innerText = `${Math.round((55 * n) / 100)}%`;
  const shift = 110 - n / (100 / 65);
  bar.style.transform = `translateX(-${shift}%)`;
  if (n !== 100) return; // shift is 45 here
  setTimeout(() => { bar.style.transition = 'none'; }, 300);
  const v = { val: 55 };
  animate(v, { val: 100, ease: 'linear', delay: 330, duration: 1000, onUpdate: () => { counter.innerText = `${Math.round(v.val)}%`; } });
  animate(bar, {
    translateX: [`-${shift}%`, '0%'], ease: 'linear', delay: 330, duration: 1000,
    onComplete: () => {
      bar.querySelector('.lmProgressBar-bar-body').style.opacity = '0';
      animate(video, { translateX: ['0', '75%'], ease: 'linear', duration: 400, onComplete: () => video.pause() });
      setTimeout(() => $('loaderFirstTimeLoad').classList.add('invisible'), 1800);
      animate(counter, { opacity: [1, 0], duration: 150 });
    },
  });
}

// Reveal: blobs slide off to the right (brown first, orange +100 ms, white +230 ms) while morphing back
export function reveal() {
  try { sessionStorage.setItem(VISITED, '1'); } catch {}
  if (!firstVisit) animate('.lm-loadin-text', { opacity: [1, 0], ease: 'linear', duration: 250 });
  const vh = window.innerHeight;
  const from = -0.501 * vh, to = window.innerWidth + 0.501 * vh;
  const dur = 1070, ease = 'inOutSine';
  [['.pbg-1', blobs[0], 0], ['.pbg-2', blobs[1], 100], ['.pbg-3', blobs[2], 230]].forEach(([sel, blob, delay]) => setTimeout(() => {
    blob.play('backward', dur, mina.easeinout);
    animate(sel, { translateX: [`${from}px`, `${to}px`], ease, duration: dur });
  }, delay));
  setTimeout(() => layout.classList.add('invisible'), P);
}

// Cover: blobs slide in from the right (white first, orange +90 ms, brown +180 ms) while morphing forward.
// Resolves after P ms, when the screen is fully covered.
export function cover() {
  document.getElementById('cursor_containter')?.classList.add('cursorPreloader');
  $('loaderFirstTimeLoad').classList.add('invisible');
  $('preloaderAllpages').classList.remove('invisible');
  $('loading_progress').innerText = '0%';
  document.querySelectorAll('.lm-loadin-text').forEach((t) => { t.style.opacity = '1'; });
  const vh = window.innerHeight;
  const from = window.innerWidth + 0.501 * vh, to = -0.511 * vh;
  document.querySelectorAll('.pbg').forEach((p) => { p.style.transform = `translateX(${from}px)`; });
  setTimeout(() => layout.classList.remove('invisible'), 20);
  [['.pbg-3', blobs[2], 0], ['.pbg-2', blobs[1], 90], ['.pbg-1', blobs[0], 180]].forEach(([sel, blob, delay]) => setTimeout(() => {
    blob.playing = false;
    blob.play('forward', 1170, mina.easeout);
    animate(sel, { translateX: [`${from}px`, `${to}px`], ease: 'outSine', duration: 1070 });
  }, delay));
  return new Promise((r) => setTimeout(r, P));
}

// Internal links: cover, then load the page. Same-page anchors and new-tab/mail/phone links are left alone.
export function interceptLinks(scroller) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || /^(mailto|tel):/.test(a.getAttribute('href'))) return;
    const samePage = url.pathname === location.pathname;
    if (samePage && url.hash) { e.preventDefault(); scroller?.scrollToAnchor(url.hash.slice(1)); return; }
    if (samePage) return;
    e.preventDefault();
    scroller?.disable();
    cover().then(() => { location.href = url.href; });
  });
  // Back/forward cache: a page restored from history would still be covered
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
}
