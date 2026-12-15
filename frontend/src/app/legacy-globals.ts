/* locales/he.js is a classic script of the current site that registers itself on window: Locales.he = {...}.
   This module makes window.Locales before it runs (see legacy.ts), so the interface texts keep one source
   while both sites live side by side. When the current site is retired, he.js becomes JSON and this goes. */

declare global {
  interface Window {
    Locales: Record<string, Record<string, unknown>>;
  }
}

globalThis.window ??= globalThis as Window & typeof globalThis;
window.Locales ??= {};

export {};
