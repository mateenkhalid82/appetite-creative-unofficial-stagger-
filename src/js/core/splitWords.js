// Wraps each word in .word > .word-content (spaces kept as text nodes). Port of class `E` (words mode).
export function splitWords(el) {
  if (!el) return;
  const parts = el.textContent.split(/(\s+)/);
  el.innerHTML = '';
  parts.forEach((p) => {
    if (!p.trim()) return el.append(document.createTextNode(p));
    const word = document.createElement('div');
    const content = document.createElement('div');
    word.className = 'word';
    content.className = 'word-content';
    content.textContent = p;
    word.appendChild(content);
    el.append(word);
  });
}
