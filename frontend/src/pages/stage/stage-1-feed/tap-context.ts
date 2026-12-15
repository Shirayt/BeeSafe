import { createContext, use } from 'react';

export interface TapValue {
  /** The keys of the clues found */
  found: ReadonlySet<string>;
  /** A clue was tapped; `element` is where its flight starts */
  tapClue: (key: string, element: HTMLElement) => void;
  /** An ordinary item was tapped; `explanation` says why it is fine */
  tapOrdinary: (explanation: string, element: HTMLElement) => void;
}

export const TapContext = createContext<TapValue | null>(null);

/** Inside the phone of stage 1 for the unit "feed" */
export function useTapContext(): TapValue {
  const value = use(TapContext);
  if (!value) throw new Error('<Tap> must be inside <TapContext>');
  return value;
}
