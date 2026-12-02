// Hero video (24 fps): at frame 60 the man points, and OPTIMIZATION tightens its letter-spacing.
// Portrait: pause at frame 41 and show the still. When the video ends, the still image takes over.
export function playHero() {
  const video = document.getElementById('hero-video');
  const img = document.querySelector('.mp-hero-img');
  const word = document.querySelector('.hero-optimization-word');
  if (!video) return;
  const fps = 24;
  let fired60 = false, fired42 = false;
  const showImg = () => img && (img.style.opacity = '1');
  video.addEventListener('timeupdate', () => {
    const f = Math.floor(video.currentTime * fps);
    if (window.matchMedia('(orientation: portrait)').matches && !fired42 && f >= 41) {
      fired42 = true;
      video.pause();
      showImg();
      word.classList.add('hero-optimization-word-ready');
      return;
    }
    if (!fired60 && f >= 60) { fired60 = true; word.classList.add('hero-optimization-word-ready'); }
  });
  video.addEventListener('ended', showImg);
  video.currentTime = 0;
  video.play().catch(showImg);
}
