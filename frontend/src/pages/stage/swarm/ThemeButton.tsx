import { useTranslation } from 'react-i18next';

export interface ThemeButtonProps {
  dark: boolean;
  onToggle: () => void;
}

/** The header's switch between the light and the dark look: it says the look it moves to */
export function ThemeButton({ dark, onToggle }: ThemeButtonProps) {
  const { t } = useTranslation();
  return (
    <button
      className="theme-btn"
      id="themeBtn"
      type="button"
      aria-label={dark ? t('swarm.theme.toLight') : t('swarm.theme.toDark')}
      onClick={onToggle}
    >
      {dark ? t('swarm.theme.light') : t('swarm.theme.dark')}
    </button>
  );
}
