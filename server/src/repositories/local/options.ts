import { randomUUID } from 'node:crypto';

/** What the local repositories take from outside, so tests can give fixed values */
export interface LocalOptions {
  /** The time now, for createdAt and updatedAt */
  now: () => Date;
  /** A new unique ID, for units and posts */
  newId: () => string;
  /** Reports a problem with saved data that does not stop the request, such as a saved unit that is broken */
  warn: (message: string) => void;
}

export const defaultOptions: LocalOptions = {
  now: () => new Date(),
  newId: randomUUID,
  warn: (message) => {
    console.warn(message);
  },
};

export const timestamp = (options: LocalOptions): string => options.now().toISOString();
