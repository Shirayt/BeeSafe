import { useCallback, useSyncExternalStore } from 'react';

const DARK_QUERY = '(prefers-color-scheme: dark)';

type Look = 'light' | 'dark';

/* The look chosen in a header (components/HeaderTools.tsx) or in the account settings. It lasts while the site is open, on every page: the
   pages are one document, so data-theme stays on <html> when the player moves between them */
let chosen: Look | null = null;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  const query = matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  listeners.add(onChange);
  return () => {
    query.removeEventListener('change', onChange);
    listeners.delete(onChange);
  };
}

const isDark = () => (chosen ? chosen === 'dark' : matchMedia(DARK_QUERY).matches);

function choose(look: Look) {
  chosen = look;
  document.documentElement.dataset.theme = look;
  for (const listener of listeners) listener();
}

export interface ThemeSwitch {
  /** The look the page has now */
  dark: boolean;
  toggle: () => void;
  /** Chooses the dark look (true) or the light one (false) */
  setDark: (dark: boolean) => void;
}

/**
 * The light and the dark look of the student pages: the system's until the switch is pressed, then the one chosen,
 * as data-theme on <html> (base.css). Not saved on the device: a new visit starts with the system's look again
 */
export function useThemeSwitch(): ThemeSwitch {
  const dark = useSyncExternalStore(subscribe, isDark);
  const toggle = useCallback(() => {
    choose(isDark() ? 'light' : 'dark');
  }, []);
  const setDark = useCallback((next: boolean) => {
    choose(next ? 'dark' : 'light');
  }, []);
  return { dark, toggle, setDark };
}
