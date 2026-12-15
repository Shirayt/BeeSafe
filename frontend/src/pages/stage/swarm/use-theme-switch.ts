import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void) {
  const query = matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}
const systemIsDark = () => matchMedia(DARK_QUERY).matches;

export interface ThemeSwitch {
  /** The look the page has now */
  dark: boolean;
  toggle: () => void;
}

/**
 * Stage 4's light and dark look, as its old page had it: the system's until the switch is pressed, then the one
 * chosen, as data-theme on <html> (base.css). Not saved: it is taken away when the page closes
 */
export function useThemeSwitch(): ThemeSwitch {
  const [chosen, setChosen] = useState<'light' | 'dark' | null>(null);
  const systemDark = useSyncExternalStore(subscribe, systemIsDark);
  const dark = chosen ? chosen === 'dark' : systemDark;

  useEffect(() => {
    if (!chosen) return;
    const root = document.documentElement;
    root.dataset.theme = chosen;
    return () => {
      delete root.dataset.theme;
    };
  }, [chosen]);

  const toggle = useCallback(() => {
    setChosen(dark ? 'light' : 'dark');
  }, [dark]);
  return { dark, toggle };
}
