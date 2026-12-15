/* Confetti, as Utils.throwConfetti on the old site. The pieces are styled by .confetti in styles/effects.css, which
   the page must load. They are added to <body> directly: they fall over the whole page, whatever is shown */

const COLORS = ['#8A6EE8', '#26A396', '#3FC0B2', '#FFD95A', '#fff'];
const LIFE_MS = 4500;

export interface ConfettiOptions {
  count?: number;
  /** The longest a piece waits before it falls, in seconds */
  maxDelay?: number;
  /** Some pieces round, as most stages have them */
  rounded?: boolean;
}

/** Throws confetti over the page; none when the player asked for less motion */
export function throwConfetti({ count = 70, maxDelay = 0.6, rounded = true }: ConfettiOptions = {}): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.left = `${String(Math.random() * 100)}vw`;
    piece.style.background = COLORS[i % COLORS.length] ?? '';
    piece.style.animationDuration = `${String(1.8 + Math.random() * 1.8)}s`;
    piece.style.animationDelay = `${String(Math.random() * maxDelay)}s`;
    if (rounded) piece.style.borderRadius = i % 3 ? '3px' : '50%';
    document.body.append(piece);
    setTimeout(() => {
      piece.remove();
    }, LIFE_MS);
  }
}
