/** Whether the player asked for less motion. Read on every frame, as the old page read it, so a change counts at once */
export const prefersReducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
