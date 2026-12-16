import { useSyncExternalStore } from 'react';

const QUERY = '(max-width: 700px)';

const subscribe = (onChange: () => void): (() => void) => {
  if (typeof matchMedia !== 'function') return () => undefined;
  const query = matchMedia(QUERY);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
};
const isPhone = (): boolean => typeof matchMedia === 'function' && matchMedia(QUERY).matches;

/** The screen is a phone's (the same 700 px as the chat's CSS) */
export const usePhone = (): boolean => useSyncExternalStore(subscribe, isPhone);
