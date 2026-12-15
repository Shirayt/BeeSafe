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
      aria-label={dark ? t('stage4.theme.toLight') : t('stage4.theme.toDark')}
      onClick={onToggle}
    >
      {dark ? t('stage4.theme.light') : t('stage4.theme.dark')}
    </button>
  );
}
