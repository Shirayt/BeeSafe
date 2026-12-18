/**
 * Which language to show: ?lang= in the address (kept for
 * the next visits), then the kept choice, then the browser's languages, then Hebrew.
 *
 * Not i18next-browser-languagedetector: i18next matches a language to any supported one that starts with it, so
 * an English browser (en-US) would get the test language en-XA. Here a tag matches a language exactly, or by its
 * language part (he-IL → he), and the test language only when it is asked for by its full name.
 */
import { DEFAULT_LANG, LANG_STORAGE_KEY, PSEUDO_LANG, SUPPORTED_LANGS } from './languages.ts';

/** A language tag (BCP 47) → a language the site has, or null */
export function matchLang(tag: unknown): string | null {
  if (typeof tag !== 'string' || !tag) return null;
  const lower = tag.toLowerCase();
  return (
    SUPPORTED_LANGS.find((lang) => lang.toLowerCase() === lower) ??
    SUPPORTED_LANGS.find((lang) => lang !== PSEUDO_LANG && lang === lower.split('-')[0]) ??
    null
  );
}

/* Storage can be blocked (private browsing, settings): then the choice is just not kept */
function readStored(): string | null {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Keeps `lang` for the next visits: the language the page was asked in, or one chosen on the page */
export function keepLang(lang: string): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* Not kept: the choice lasts as long as the page */
  }
}

export function chooseLang(): string {
  const fromUrl = matchLang(new URLSearchParams(window.location.search).get('lang'));
  if (fromUrl) {
    keepLang(fromUrl);
    return fromUrl;
  }
  return matchLang(readStored()) ?? navigator.languages.map(matchLang).find(Boolean) ?? DEFAULT_LANG;
}
