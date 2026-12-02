// Same UA checks as the live site; the classes switch CSS (e.g. Safari video filters, no cursor on mobile).
const ua = navigator.userAgent;
const android = /Android/i.test(ua);
const ios = /iPhone|iPad|iPod/i.test(ua);
export const isMobile = android || ios || /BlackBerry|Opera Mini|IEMobile/i.test(ua);
export const isIOSWebKit = /iPad|iPhone/i.test(ua);
export const isSamsung = /SamsungBrowser\/[\d.]+/.test(ua);
const safari = /Safari/i.test(ua) && !/Chrome|Chromium|Android/i.test(ua);
const ipad = /iPad/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
const firefox = /Firefox/i.test(ua) && !/Seamonkey/i.test(ua);

export function applyDeviceClasses() {
  const c = [];
  if (isMobile) c.push('mobile');
  if (android) c.push('android');
  if (ios) c.push('ios');
  if (ua.includes('Windows')) c.push('windows');
  if (safari) c.push('safari');
  if (ipad) c.push('ipad');
  if (firefox) c.push('firefox');
  if (c.length) document.body.classList.add(...c);

  const el = document.getElementById('scroll_width_catcher_element');
  document.documentElement.style.setProperty('--scrollbar-width', `${el.offsetWidth - el.clientWidth}px`);
  el.remove(); // on the live site the AJAX page body replaces it; it must not take up space

}

// CSS needs these from JS (live site sets them on every resize): screen aspect ratio and, on Samsung, 100vh
export function setViewportVars() {
  const g = document.querySelector('.grid-grid');
  const root = document.documentElement.style;
  root.setProperty('--viewport-height-js', isSamsung ? '100vh' : `${g.clientHeight}px`);
  root.setProperty('--aspect-ratio', g.clientWidth / g.clientHeight);
}

export const isPortrait =() => window.matchMedia('(orientation: portrait)').matches;
