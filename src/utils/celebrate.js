const COLORS = ['#16a34a', '#84cc16', '#facc15', '#f97316', '#38bdf8', '#f472b6'];

/** A short burst of confetti. Does nothing if the user prefers reduced motion. */
export default function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'myday-confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 60; i += 1) {
    const piece = document.createElement('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = COLORS[i % COLORS.length];
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    piece.style.setProperty('--drift', `${Math.random() * 160 - 80}px`);
    layer.appendChild(piece);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 2800);
}
