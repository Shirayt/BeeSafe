/** Whether the player asked for less motion. Read on every frame, so a change counts at once */
export const prefersReducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
