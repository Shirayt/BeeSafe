/* The game of stage 2 moves in steps of 1/60 s whatever the screen's frame rate, as the loop of stage-2.js did:
   each frame adds its time, and as many steps are played as fit */

/** One step of the game, in ms */
export const STEP_MS = 16.67;
/** A longer frame (a hidden tab, a slow machine) counts as this much, so the game does not jump ahead */
export const MAX_FRAME_MS = 100;

export class FixedStep {
  private last: number | null = null;
  private stored = 0;

  /** The steps to play for a frame at `now` (ms). The first frame only starts the count */
  advance(now: number): number {
    const frame = this.last === null ? 0 : Math.min(MAX_FRAME_MS, now - this.last);
    this.last = now;
    this.stored += frame;
    let steps = 0;
    while (this.stored >= STEP_MS) {
      steps++;
      this.stored -= STEP_MS;
    }
    return steps;
  }
}
