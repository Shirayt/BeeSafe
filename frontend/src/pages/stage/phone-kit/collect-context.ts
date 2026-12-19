import { createContext, use, type DragEvent } from 'react';
import type { AppKind } from './app-icons.tsx';
import type { CaseItem } from './case-item.ts';

/** What the phone shows: the home screen or an app */
export interface PhoneScreen<A extends string = AppKind> {
  app: 'home' | A;
  /** In an app's list: the thread, the profile, the photo (its place) or the note open */
  arg?: string | undefined;
}

/** The type of a dragged item's data: its ID, which the board reads when it is dropped */
export const DRAG_TYPE = 'application/x-safequest';

/** Lets an item be dragged to the board: what is dragged is its ID */
export function dragItem(id: string) {
  return (event: DragEvent) => {
    event.dataTransfer.setData(DRAG_TYPE, id);
    event.dataTransfer.effectAllowed = 'copy';
  };
}

export interface CollectValue {
  items: ReadonlyMap<string, CaseItem>;
  /** The IDs of the items on the board */
  onBoard: ReadonlySet<string>;
  collect: (id: string) => void;
}

/** How an item in the phone is put on the board */
export const CollectContext = createContext<CollectValue | null>(null);

export function useCollect(): CollectValue {
  const value = use(CollectContext);
  if (!value) throw new Error('useCollect is used outside the stage 1 page');
  return value;
}
