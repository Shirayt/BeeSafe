/*
 * The movements of stage 1, in one place so they feel the same everywhere: short, soft, and without a big bounce.
 * Only opacity and transform move. The page plays them inside <MotionConfig reducedMotion="user">, so a player who
 * asked for less motion gets the fades without the movement
 */
import type { TargetAndTransition, Transition } from 'motion/react';

/** A quick spring that settles without wobbling */
export const SOFT: Transition = { type: 'spring', stiffness: 420, damping: 32 };

/** A short ease, for things that fade */
export const EASE: Transition = { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] };

/** Something appearing: a little from below, as if put down */
export const APPEAR = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: EASE,
} as const;

/** Something leaving: it shrinks a little and fades, as if taken away */
export const LEAVE: TargetAndTransition = { opacity: 0, scale: 0.9, transition: EASE };

/** A gentle "no": a small sideways shake, the same on both sides, so the reading direction does not matter */
export const SHAKE: TargetAndTransition = {
  x: [0, -6, 6, -4, 4, 0],
  transition: { duration: 0.38, ease: 'easeInOut' },
};

/** A small bump, when something is counted */
export const BUMP: TargetAndTransition = { scale: [1, 1.18, 1], transition: { duration: 0.3 } };
