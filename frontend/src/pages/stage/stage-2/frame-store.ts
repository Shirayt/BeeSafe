/* What the arena works out on every frame for the HTML over the 3D (the HUD, the message bubble), kept outside
   React: a component that reads it renders again only when it changes, not on every frame */
import { useSyncExternalStore } from 'react';

export class FrameStore<T> {
  private value: T;
  private key: string;
  private readonly listeners = new Set<() => void>();

  constructor(initial: T) {
    this.value = initial;
    this.key = JSON.stringify(initial);
  }

  readonly get = (): T => this.value;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Keeps `next` and tells the readers, unless it is the same as the value kept (compared as JSON) */
  set(next: T) {
    const key = JSON.stringify(next);
    if (key === this.key) return;
    this.value = next;
    this.key = key;
    for (const listener of this.listeners) listener();
  }
}

/** The store's value, rendering again when it changes */
export function useFrameStore<T>(store: FrameStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
