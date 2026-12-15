import { useTranslation } from 'react-i18next';
import type { Screen } from './screen.ts';

export interface AppBarProps {
  title: string;
  subtitle?: string | undefined;
  /** A picture of the contact: their initial, on their colour */
  avatar?: { initial: string; color: string };
  /** Where "back" goes: home, or the app's list */
  back?: Screen;
  go: (screen: Screen) => void;
}

const HOME: Screen = { app: 'home' };

/** The bar at the top of an app (bar() on the old page) */
export function AppBar({ title, subtitle, avatar, back = HOME, go }: AppBarProps) {
  const { t } = useTranslation();
  return (
    <div className="bar">
      <button
        type="button"
        className="back"
        data-go={back.app}
        aria-label={t('common.back')}
        onClick={() => {
          go(back);
        }}
      >
        ›
      </button>
      {avatar && (
        <span className="ava" style={{ background: avatar.color }}>
          {avatar.initial}
        </span>
      )}
      <span>
        <b>{title}</b>
        {subtitle && <small>{subtitle}</small>}
      </span>
    </div>
  );
}
