/* The truth lens of stage 2, as LENS, lensStart() and lensRender() in stage-2.js moved it: a circle on the
   screen that shows the world as a hologram and a message's warning signs. When a world starts it sweeps across
   the screen once; then it stays where the pointer or the finger put it. Sizes are in CSS pixels */

/** Frames the opening sweep takes */
const SWEEP_FRAMES = 110;
/** Radius under which the lens is not drawn */
export const LENS_MIN_RADIUS = 3;
/** Radius under which it reads nothing */
const READ_MIN_RADIUS = 10;

export interface Point {
  x: number;
  y: number;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export class TruthLens {
  on = true;
  x = 0;
  y = 0;
  r = 0;
  /** 0, or the frame of the opening sweep */
  private sweep = 0;
  /** The player moved it: after the sweep it stays where they put it */
  private touched = false;

  /** A world starts: the lens opens at the left and sweeps across (its first frame puts it there) */
  start() {
    this.sweep = 1;
    this.r = 0;
    this.on = true;
    this.touched = false;
  }

  toggle() {
    this.on = !this.on;
  }

  /** The pointer or the finger moved it */
  pointAt({ x, y }: Point) {
    this.x = x;
    this.y = y;
    this.touched = true;
    this.sweep = 0;
  }

  /** Closed, out of play */
  close() {
    this.r = 0;
  }

  /**
   * One frame in play, in a `width` × `height` screen. At night, until the player moves it, it follows QueenB
   * (`bee`, where she is on the screen) and is larger
   */
  frame(width: number, height: number, night: boolean, bee: Point | null) {
    const full = Math.min(width, height) * (width < 700 ? 0.24 : 0.2);
    if (this.sweep) {
      this.sweep++;
      const k = Math.min(1, this.sweep / SWEEP_FRAMES);
      const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.x = width * (0.1 + 0.8 * eased);
      this.y = height * 0.55;
      if (k >= 1) {
        this.sweep = 0;
        if (!this.touched) {
          this.x = width * 0.62;
          this.y = height * 0.5;
        }
      }
    }
    if (night && !this.touched && !this.sweep && bee) {
      this.x += (bee.x - this.x) * 0.15;
      this.y += (bee.y - 30 - this.y) * 0.15;
    }
    this.r += ((this.on ? full * (night ? 1.15 : 1) : 0) - this.r) * 0.15;
  }

  get shown() {
    return this.r > LENS_MIN_RADIUS;
  }

  /** Whether it reads `box` (in the same pixels as the lens): its circle, a little smaller, touches the box */
  reads(box: Box) {
    if (this.r <= READ_MIN_RADIUS) return false;
    const nx = Math.max(box.left, Math.min(this.x, box.right));
    const ny = Math.max(box.top, Math.min(this.y, box.bottom));
    return Math.hypot(nx - this.x, ny - this.y) < this.r * 0.9;
  }
}
