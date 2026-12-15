/* locales/he.js and js/content/he/*.js are classic scripts that register themselves on window:
   Locales.he = {...} and Content.add('he', 'stage3', {...}). This module gives them the minimal window.Content
   they need. It must be imported before them (see legacy.ts), so the texts and the content keep one source. */

type Section = Record<string, unknown>;

declare global {
  interface Window {
    Locales: Record<string, Section>;
    Content: {
      add: (lang: string, section: string, data: Section) => void;
      get: (section: string) => Section;
    };
  }
}

const sections = new Map<string, Section>();

globalThis.window ??= globalThis as Window & typeof globalThis;
window.Locales ??= {};
window.Content = {
  /* Hebrew only for now. Other languages come with the i18n of the React version */
  add(lang, section, data) {
    if (lang === 'he') sections.set(section, data);
  },
  get(section) {
    const data = sections.get(section);
    if (!data) throw new Error(`No content registered for "${section}"`);
    return data;
  },
};

export {};
