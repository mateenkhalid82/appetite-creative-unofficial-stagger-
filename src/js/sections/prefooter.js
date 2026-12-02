// Who We Are word split, testimonials slider + photo masks, prefooter guy video. Port of Pt() + wt()/St() parts.
import Swiper from 'swiper/bundle';
import { splitWords } from '../core/splitWords.js';
import { onEnter, onLeave } from '../core/prlx.js';
import { MaskReveal } from '../ui/maskReveal.js';

// Before the scroll engine measures: splitting changes the heading's DOM
export function prepareWhoWeAre() {
  splitWords(document.querySelector('.section-we-are h3'));
}

export function initTestimonials() {
  const el = document.querySelector('.testimonials-container');
  if (!el) return;
  const all = () => el.querySelectorAll('.testimonials-card');
  // While dragging, the container gets swiper-left/right and every card leans (CSS)
  new Swiper(el, {
    slidesPerView: 'auto',
    freeMode: true,
    grabCursor: true,
    watchOverflow: false,
    on: {
      touchStart() { all().forEach((c) => c.classList.add('swipe-active')); },
      touchMove() {
        el.classList.toggle('swiper-left', this.swipeDirection === 'next');
        el.classList.toggle('swiper-right', this.swipeDirection === 'prev');
      },
      touchEnd() { all().forEach((c) => c.classList.remove('swipe-active')); el.classList.remove('swiper-left', 'swiper-right'); },
    },
  });
  // Each photo is revealed through its own brush path (data-mask, from home.json)
  el.querySelectorAll('.testimonials-card__photo[data-mask]').forEach((photo) => {
    const m = JSON.parse(photo.dataset.mask);
    new MaskReveal({ container: photo, pathD: m.path, viewBox: m.viewBox, minStroke: m.minStroke, maxStroke: m.maxStroke, duration: m.duration });
  });
}

// The guy plays when you scroll into him going down, and rewinds when you scroll back up past the section
export function initPrefooterGuy() {
  onEnter((it, dir) => { if (it.el.dataset.prefooter !== undefined && dir === 'down') it.el.play().catch(() => {}); });
  onLeave((it, dir) => {
    if (it.el.dataset.prefooterReset === undefined || dir !== 'up') return;
    const v = document.getElementById('prefooter-guy');
    v.pause();
    v.currentTime = 0;
  });
}
