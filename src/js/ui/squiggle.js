// Hand-drawn underline: random variant (never the same twice in a row), draws in, then exits off the far end.
const VARIANTS = [
  'M1.01,4.15c13.3,1.39,21.16-1.33,36.26-1.87C58.22,1.53,62.69,5.73,77.2,5.22c15.79-0.55,29.38-2.94,36.66-3.08c11.4-0.23,18.96,2.69,34.68,1.97',
  'M2.98,6.69C5.46,5.59,8.42,3.3,13.37,3.11s2.81,3.53,9.88,3.57s9.09-3.48,13.69-3.45s5.41,2.67,12.83,2.71S56.16,2.65,65,2.48c8.84-0.18,8.82,3.57,15.54,3.6c6.72,0.03,5.79-2.84,13.22-3.24c7.43-0.4,7.29,3.34,11.89,3.58s7.44-2.61,15.22-3.45s6,3.11,11.3,3.36c5.3,0.25,10.27-3.92,14.52-4.34',
  'M1.73,7.96c-0.04,0.1,38.35-5.28,53.3-5.78c17.49-0.58,52.2,1.08,44.28,4.54S79.5,8.56,76.86,7.11C74.22,5.67,85,4.04,99.52,2.31s48.84,1.73,48.84,1.73',
  'M2.56,8.29c0,0,16.63-3.2,23.93-4.29c11.06-1.65,24.7-2.37,25.96-2.41c0.04,0,0.04,0.05,0.01,0.06L38.61,7.88c-0.05,0.03-0.03,0.11,0.03,0.1c3.54-0.8,21.08-4.02,37.91-4.35c12.21-0.24,19.4,1.29,30.2,0.66c12.46-0.72,36.65-2.76,36.65-2.76',
];

export function initSquiggles(root = document) {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  root.querySelectorAll('.squiggle').forEach((svg) => {
    const link = svg.closest('a');
    const path = svg.querySelector('path');
    let last = null, len = 0;
    link.addEventListener('mouseenter', () => {
      let d;
      do d = VARIANTS[Math.floor(Math.random() * VARIANTS.length)]; while (d === last);
      last = d;
      path.setAttribute('d', d);
      len = path.getTotalLength();
      path.style.transition = 'none';
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      path.getBoundingClientRect(); // commit the start state before transitioning
      path.style.transition = 'stroke-dashoffset .5s cubic-bezier(.65,0,.35,1)';
      path.style.strokeDashoffset = 0;
    });
    link.addEventListener('mouseleave', () => {
      path.style.transition = 'stroke-dashoffset .35s ease-in';
      path.style.strokeDashoffset = -len;
    });
  });
}
