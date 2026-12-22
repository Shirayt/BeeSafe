import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useMatch } from 'react-router';
import { useThemeSwitch } from '../hooks/use-theme-switch.ts';
import { keepLang } from '../i18n/choose-lang.ts';
import { ARABIC, DEFAULT_LANG, PSEUDO_LANG, STUDENT_LANGS } from '../i18n/languages.ts';
import { GlobeIcon, HiveIcon, MapCombsIcon, MoonIcon, SunIcon } from './icons.tsx';

/** The language of the whole site, kept for the next visits as on the login page. The box over the globe is the
    browser's own list, so it works with a finger, a pointer or the keyboard. The login page has it too */
export function LanguageTool() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  const name = (option: string) =>
    option === DEFAULT_LANG || option === ARABIC ? t(`login.${option}`) : option;
  return (
    <span className="header-tool header-lang">
      <GlobeIcon />
      <span className="header-tool-text" aria-hidden="true">
        {name(lang)}
      </span>
      <select
        aria-label={t('common.language')}
        title={t('common.language')}
        value={lang}
        onChange={(event) => {
          const next = event.target.value;
          keepLang(next);
          void i18n.changeLanguage(next);
        }}
      >
        {STUDENT_LANGS.map((option) => (
          <option key={option} value={option} lang={option}>
            {name(option)}
          </option>
        ))}
        {/* The test language is chosen only by ?lang=, and shows here so the box says what is shown */}
        {lang === PSEUDO_LANG && <option value={PSEUDO_LANG}>{PSEUDO_LANG}</option>}
      </select>
    </span>
  );
}

/** The light and the dark look, for every page until the site is closed. It says the look it moves to */
export function ThemeTool() {
  const { t } = useTranslation();
  const { dark, toggle } = useThemeSwitch();
  const label = dark ? t('common.theme.toLight') : t('common.theme.toDark');
  return (
    <button
      type="button"
      className="header-tool header-theme"
      id="themeBtn"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

/**
 * The way back to the learning map, first in the header of every student page, the stages too. On the map itself it is
 * the page shown (aria-current), and says so
 */
export function MapTool() {
  const { t } = useTranslation();
  const onMap = useMatch({ path: '/', end: true }) !== null;
  const label = onMap ? t('common.map') : t('common.backToMap');
  return (
    <NavLink className="header-tool header-map" to="/" end aria-label={label} title={label}>
      <MapCombsIcon />
    </NavLink>
  );
}

/** The way to QueenB's closet, with a dot when items opened since she last looked there */
function ClosetTool({ fresh }: { fresh: boolean }) {
  const { t } = useTranslation();
  const name = t('common.closet');
  return (
    <NavLink
      className="header-tool header-closet"
      to="/closet"
      aria-label={fresh ? `${name} · ${t('common.closetNew')}` : name}
      title={name}
    >
      <HiveIcon />
      <span className="header-tool-text" aria-hidden="true">
        {name}
      </span>
      {fresh && <span className="header-new" aria-hidden="true" />}
    </NavLink>
  );
}

/**
 * The tools every student page has at the end of its header, the stages too: QueenB's closet, the language, the look,
 * and the page's own last tool (the account's settings, or a stage's sound), all of one size so they stay in the same
 * places from page to page. Their look is in theme.css, which every page loads; each page gives them its colours
 */
export function HeaderTools({ closetFresh = false, last }: { closetFresh?: boolean; last?: ReactNode }) {
  return (
    <div className="header-tools">
      <ClosetTool fresh={closetFresh} />
      <LanguageTool />
      <ThemeTool />
      {last}
    </div>
  );
}
