// Scroll-driven animation engine, port of the live site's `.prlx` system (functions ut/gt/bt/wt/St in common.js).
// Each `.prlx` element gets a progress r (0..1) between data-begin and data-end, measured on itself or on
// another element (data-someonesborders / data-parentborders). See the case study, section 5.4.
import { PathPaint } from './pathPaint.js';
import { isMobile, setViewportVars } from './device.js';

let items = [];
let sections = [];
let vh = window.innerHeight;
let vw = window.innerWidth;
let unit = { vw: 1, vh: 1 };
let orientation = 'landscape';
let getDirection = () => 'none';
const hooks = { enter: [], leave: [] };

// "20%" -> [20,'%'], "15px" -> [15,'px'] ... like xt() on the live site
const parseUnit = (s) => {
  s = `${s}`;
  for (const u of ['%', 'px', 'vh', 'vw', 'em']) if (s.split(u).length > 1) return [parseFloat(s), u];
  return [parseFloat(s), '%'];
};
const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;

// Sections register extra behaviour for when an element enters/leaves its range (tables, prefooter video...)
export const onEnter = (fn) => hooks.enter.push(fn);
export const onLeave = (fn) => hooks.leave.push(fn);

export function measure() {
  setViewportVars(); // before measuring: --aspect-ratio changes section heights
  vh = window.innerHeight;
  vw = window.innerWidth;
  orientation = vw > vh ? 'landscape' : 'portrait';
  const m = document.querySelector('.measure-elem-xyz').getBoundingClientRect();
  unit = { vw: m.width, vh: m.height };

  sections = [...document.getElementsByClassName('section-prlx')].map((el) => {
    el.style.transform = '';
    return { el, top: pageTop(el), h: el.offsetHeight };
  });

  const old = new Map(items.map((it) => [it.el, it]));
  items = [...document.getElementsByClassName('prlx')].map((el) => {
    const d = el.dataset;
    const prev = old.get(el);
    if (d.translate || d.rotate || d.scale) el.style.transform = '';
    const ref = d.parentborders ? el.closest(d.parentborders) : d.someonesborders ? document.getElementById('siteContent').querySelector(d.someonesborders) : el;
    const it = prev || { el, comein: el.classList.contains('come-in'), active: false };
    Object.assign(it, {
      top: pageTop(ref), h: ref.offsetHeight,
      begin: d.begin ? parseUnit(d.begin) : [0, '%'],
      end: d.end ? parseUnit(d.end) : [100, '%'],
      reverse: d.reverse === 'true',
      endUpToTop: d.enduptotop === 'true',
      beginFromBottom: d.beginfrombottom === 'true',
      mobile: d.mobile !== 'false',
      portrait: d.portrait !== 'false',
      landscape: d.landscape !== 'false',
      minwidth: d.minwidth ? parseInt(d.minwidth, 10) : 0,
      translate: d.translate ? d.translate.split(',').map(parseUnit) : null,
      rotate: d.rotate ? d.rotate.split(',').map(Number) : null,
      scale: d.scale ? d.scale.split(',').map(Number) : null,
      opacity: d.opacity ? parseFloat(d.opacity) : null,
      opacityStart: d.opacitystart ? parseFloat(d.opacitystart) : 1,
      radius: d.borderradius ? parseUnit(d.borderradius) : null,
      radiusFrom: d.borderradiusfrom ? parseUnit(d.borderradiusfrom) : null,
      tracker: d.tracker === 'true' ? { from: parseFloat(d.trackerfrom ?? 0), to: parseFloat(d.trackerto ?? 1), precision: parseInt(d.trackeprecisionlevel ?? 2, 10) } : null,
      video: el.tagName === 'VIDEO' && el.id !== 'prefooter-guy',
      recovery: d.recoveryComein,
    });
    if (d.pathPaint !== undefined && !it.paint) {
      it.paint = new PathPaint({
        desktopSvg: el.querySelector('svg.desktopSvg'),
        portraitSvg: el.querySelector('svg.portraitSvg'),
        minStroke: d.minStroke !== undefined ? parseInt(d.minStroke, 10) : 40,
        maxStroke: d.maxStroke !== undefined ? parseInt(d.maxStroke, 10) : 120,
      });
      if (d.trackerfrom !== undefined) it.paint.setProgress(parseFloat(d.trackerfrom));
    }
    return it;
  });
}

const toPx = ([v, u]) => (u === '%' ? vh * (v / 100) : u === 'vw' || u === 'vh' ? v * unit[u] : v);
const start = (it) => (it.beginFromBottom ? it.top + it.h : it.top) - (vh - toPx(it.begin));
const stop = (it) => (it.endUpToTop ? it.top : it.top + it.h) - (vh - toPx(it.end));
const enabled = (it) => vw >= it.minwidth && it[orientation] && (!isMobile || it.mobile);

function apply(it, y, s, e) {
  if (!enabled(it)) return;
  const r = it.reverse ? (y - e) / (s - e) : (y - s) / (e - s);
  const st = it.el.style;
  const t = [];
  if (it.translate) t.push(`translate3d(${r * it.translate[0][0]}${it.translate[0][1]}, ${r * it.translate[1][0]}${it.translate[1][1]}, ${r * it.translate[2][0]}px)`);
  if (it.scale) t.push(`scale3d(${(it.scale[0] - 1) * r + 1},${(it.scale[1] - 1) * r + 1},${(it.scale[2] - 1) * r + 1})`);
  if (it.rotate) t.push(`rotate3d(${it.rotate[0]}, ${it.rotate[1]}, ${it.rotate[2]}, ${it.rotate[3] * r}deg)`);
  if (t.length) {
    const v = t.join(' ');
    if (it._t !== v) st.transform = it._t = v;
  }
  if (it.opacity !== null) {
    const v = it.opacity - (it.opacity - it.opacityStart) * (1 - r);
    if (it._o !== v) st.opacity = it._o = v;
  }
  if (it.radius) {
    const v = r * (it.radius[0] - it.radiusFrom[0]) + it.radiusFrom[0] + it.radius[1];
    if (it._r !== v) st.borderRadius = it._r = v;
  }
  if (it.tracker && it.paint) {
    const v = +((it.tracker.to - it.tracker.from) * r + it.tracker.from).toFixed(it.tracker.precision);
    if (!Number.isNaN(v) && it._p !== v) it.paint.setProgress((it._p = v));
  }
  if (it.video && it.el.paused) it.el.play().catch(() => {});
}

export function update(y) {
  // Hide whole sections while fully off-screen (saves paint)
  for (const s of sections) {
    const vis = y > s.top - vh && y < s.top + s.h;
    if (s.el._vis !== vis) { s.el._vis = vis; s.el.style.opacity = vis ? '1' : '0'; s.el.style.pointerEvents = vis ? 'auto' : 'none'; }
  }
  for (const it of items) {
    const s = start(it), e = stop(it);
    if (y > s && y < e) {
      if (!it.active) { it.active = true; if (enabled(it)) hooks.enter.forEach((fn) => fn(it, getDirection())); }
      if (!it.comein) { it.el.classList.add('come-in'); it.comein = true; }
      apply(it, y, s, e);
    } else {
      if (it.active) {
        apply(it, y >= e ? e : s, s, e); // snap to the end state on fast scrolls
        it.active = false;
        // data-recovery-comein="up": replay the come-in next time when leaving while scrolling up
        const dir = getDirection();
        if (it.recovery !== undefined && it.comein && (it.recovery === dir || it.recovery === 'all')) { it.el.classList.remove('come-in'); it.comein = false; }
        if (enabled(it)) hooks.leave.forEach((fn) => fn(it, dir));
      } else if (y >= e && !it._settled) {
        apply(it, e, s, e); // below the range on load: show the finished state
      }
      it._settled = y >= e;
      if (it.video && !it.el.paused) it.el.pause();
    }
  }
}

export function initPrlx(directionGetter) {
  getDirection = directionGetter;
  measure();
  update(window.scrollY);
  window.addEventListener('resize', () => { measure(); update(window.scrollY); });
}
