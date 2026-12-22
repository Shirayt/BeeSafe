/**
 * How a page and QueenB's chat bee talk, with no React in it. A page says where it is (the map, the closet, a stage
 * with its unit) and what happened in it (a right or a wrong line, the end, a question to say), and the bee listens:
 * she never watches the page itself.
 */
import type { StageNumber } from '@beesafe/shared';
import type { StageLines } from '../../pages/stage/kit/stage-lines.ts';
import type { Expression } from '../drawing.ts';

export type BuddyPlace =
  | { kind: 'map' }
  | { kind: 'closet' }
  | {
      kind: 'stage';
      stage: StageNumber;
      unitId: string;
      /** The stage's own QueenB lines (its `opening` and `hints`), if its data has any */
      lines: StageLines | undefined;
      /** She gives a hint after a while without a touch (not in the time machine, which has its own pace) */
      idleHint: boolean;
    };

export type BuddyEvent =
  /** A line that says the player was right, or wrong: she changes her face, praises, and gives a hint after two wrong ones */
  | { type: 'right' }
  | { type: 'wrong' }
  /** The stage is over */
  | { type: 'finished' }
  /** Something for her to say now (stage 1's guiding question) */
  | { type: 'say'; text: string; expression?: Expression }
  /** The player pressed her bee or her bubble: a game pauses */
  | { type: 'engaged' };

type Listener = (event: BuddyEvent) => void;

export class BuddyBus {
  #place: BuddyPlace | null = null;
  #placeListeners = new Set<() => void>();
  #listeners = new Set<Listener>();
  #greetedAt: string | null = null;

  /** She greets once for each page of the visit: asks whether she already greeted at `key`, and takes note of it */
  greetedAt(key: string): boolean {
    const already = this.#greetedAt === key;
    this.#greetedAt = key;
    return already;
  }

  /** For useSyncExternalStore */
  readonly subscribe = (onChange: () => void): (() => void) => {
    this.#placeListeners.add(onChange);
    return () => {
      this.#placeListeners.delete(onChange);
    };
  };
  readonly getPlace = (): BuddyPlace | null => this.#place;

  setPlace(place: BuddyPlace): void {
    this.#place = place;
    for (const listener of this.#placeListeners) listener();
  }
  /** Only when it is still the page's own place: the next page may have set its own before this one's cleanup ran */
  clearPlace(place: BuddyPlace): void {
    if (this.#place !== place) return;
    this.#place = null;
    for (const listener of this.#placeListeners) listener();
  }

  emit(event: BuddyEvent): void {
    for (const listener of this.#listeners) listener(event);
  }
  on(listener: Listener): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }
}
