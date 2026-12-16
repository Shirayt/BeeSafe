/* What the Pixi screen shows. The page builds it from the game's state; draw.ts turns it into Pixi objects */
import type { TimeMachineMessage, TimeMachineScreen } from '../../../../content/types.ts';

/** live = on the screen now · flag = a sign that went by · caught = a sign that was stopped · nope = a stop on a normal message */
export type BubbleState = 'plain' | 'live' | 'flag' | 'caught' | 'nope';

export interface FeedItem {
  id: number;
  msg: TimeMachineMessage;
  /** A message QueenB writes (in the new past) */
  mine?: boolean;
  state: BubbleState;
}

export type ScreenMode = 'room' | TimeMachineScreen;

export interface ScreenView {
  mode: ScreenMode;
  /** The top bar of the phone */
  title: string;
  sub: string;
  /** The clock in the corner: "יום ראשון · 22:10" */
  clock: string;
  feed: readonly FeedItem[];
  /** The notifications in the room (mode 'room') */
  alerts: readonly string[];
  /** A big stamp over the screen for a moment: "🚩 נתפס!" */
  stamp: { text: string; id: number } | null;
  /** The card between days: time and day name */
  dayCard: { clock: string; day: string; id: number } | null;
  /** Rewinding to the past: the screen turns blue and the stripes run */
  rewinding: boolean;
}

export const emptyView: ScreenView = {
  mode: 'room',
  title: '',
  sub: '',
  clock: '',
  feed: [],
  alerts: [],
  stamp: null,
  dayCard: null,
  rewinding: false,
};
