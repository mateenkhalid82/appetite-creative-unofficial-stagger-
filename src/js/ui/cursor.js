// Orange dot that trails the mouse by 1/4 of the distance per frame; shrinks over .cursor-pointer.
export function initCursor() {
  const box = document.getElementById('cursor_containter');
  if (!box) return;
  let tx = 0, ty = 0, x = 0, y = 0, running = false;

  const frame = () => {
    const dx = tx - x, dy = ty - y;
    x += dx / 4;
    y += dy / 4;
    if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) { running = false; return; }
    box.style.transform = `translate3d(${tx - dx}px, ${ty - dy}px, 0px)`;
    requestAnimationFrame(frame);
  };
  document.addEventListener('mousemove', (e) => {
    tx = e.clientX - 47;
    ty = e.clientY - 46;
    if (!running) { running = true; requestAnimationFrame(frame); }
  });
  window.addEventListener('mousedown', () => box.classList.add('mouse-down'));
  window.addEventListener('mouseup', () => box.classList.remove('mouse-down'));

  // Delegated, so sections added later work without re-binding
  document.addEventListener('mouseover', (e) => {
    const on = e.target.closest?.('.cursor-pointer:not(.act)');
    box.classList.toggle('cursor-accent', !!on);
  });
}

export const cursorLoading = (on) => document.getElementById('cursor_containter')?.classList.toggle('cursorPreloader', on);
