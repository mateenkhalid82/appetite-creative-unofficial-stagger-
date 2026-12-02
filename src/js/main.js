// Boot order and timings mirror the live site (z/U/Q/Pt in common.js):
// loader counts .magic-preload media -> reveal (first visit +1100 ms, later pages at once): body.dataLoaded makes
// the page's lines spring in -> +200 ms navbar visible, +240 ms cursor stops blinking
// -> intro (first visit +1900 ms, later +800 ms): navbar widens, hero video plays, scroll unlocks.
import { applyDeviceClasses, isMobile } from './core/device.js';
import { SmoothScroll } from './core/smoothScroll.js';
import { initPrlx, update, measure } from './core/prlx.js';
import { initCursor, cursorLoading } from './ui/cursor.js';
import { initSquiggles } from './ui/squiggle.js';
import { Navbar } from './ui/navbar.js';
import { LogoVideo } from './ui/logoVideo.js';
import { loadAssets, reveal, blobs, firstVisit, interceptLinks } from './ui/preloader.js';
import { CookieBanner } from './ui/cookieBanner.js';
import { AuditForm } from './ui/auditForm.js';
import { playHero } from './sections/hero.js';
import { prepareWhoWeAre, initTestimonials, initPrefooterGuy } from './sections/prefooter.js';

applyDeviceClasses();
prepareWhoWeAre();
initPrefooterGuy();
const scroller = new SmoothScroll((y) => update(y));
scroller.disable();
initPrlx(() => scroller.direction);
initCursor();
initSquiggles();
const logoVideo = new LogoVideo({});
const navbar = new Navbar({ scroller, onBeforeOpen: () => logoVideo.forceReset() });
logoVideo.navbar = navbar;
interceptLinks(scroller);
const form = document.getElementById('formaAudit');
if (form) new AuditForm(form, document.getElementById('submitForm'), '/ajax_contact_form.php');
window.ordix = { scroller, navbar, update, measure, blobs }; // console/debug handle (e.g. ordix.update(400))

(async () => {
  await loadAssets();
  window.scrollTo({ top: 0, behavior: 'instant' });
  measure();
  update(0);
  setTimeout(() => {
    document.body.classList.add('dataLoaded');
    reveal();
    setTimeout(() => document.body.classList.add('animFirstStartOnly'), 200);
    setTimeout(() => cursorLoading(false), 240);
  }, firstVisit ? 1100 : 0);
  setTimeout(() => {
    scroller.enable();
    navbar.introReveal();
    playHero();
    initTestimonials();
    document.querySelectorAll('video[autoplay]').forEach((v) => v.play().catch(() => {}));
    if (location.hash) scroller.scrollToAnchor(location.hash.slice(1)); // arriving from another page's menu
    // Footer "Cookie settings" reopens the banner on its settings panel
    document.querySelector('.gdpr_settings')?.addEventListener('click', () => window.cookieConsent?.showSettings());
  }, firstVisit ? 1900 : 800);
  // First visit: banner after 5.9 s (7 s on phones). Later pages: it is already "there", so show it with the intro.
  setTimeout(() => { window.cookieConsent = new CookieBanner(); }, firstVisit ? (isMobile ? 7000 : 5900) : 800);
})();
