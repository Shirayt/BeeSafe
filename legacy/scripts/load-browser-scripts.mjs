// Runs the site's classic browser scripts in Node, in a small fake window, for the tests here and for the parity tests in
// shared/test, which compare the new code with the old.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/** @param {string[]} files paths from the project folder, in the order the pages load them */
export function loadBrowserScripts(files, globals = {}) {
  const window = { console, structuredClone, ...globals };
  window.window = window;
  vm.createContext(window);
  for (const file of files)
    vm.runInContext(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), window, { filename: file });
  return window;
}

/* A value made inside the fake window has the window's own Object and Array, so it is copied into Node's */
export const plain = (value) => JSON.parse(JSON.stringify(value));

/* The scripts every page loads first: the language (js/shared/i18n.js) and the content per language (js/shared/content.js) */
export const I18N_SCRIPTS = [
  'assets/vendor/i18next.min.js',
  'locales/he.js',
  'js/shared/i18n.js',
  'js/shared/content.js',
];

/**
 * The parts of a browser that i18n.js reads, for the fake window.
 * @param {{ search?: string, languages?: string[], saved?: Record<string, string> }} [options]
 */
export function browserGlobals({ search = '', languages = ['he-IL'], saved = {} } = {}) {
  const store = { ...saved };
  return {
    URLSearchParams,
    location: { search },
    navigator: { languages },
    document: { documentElement: {}, addEventListener() {} },
    localStorage: {
      getItem: (key) => store[key] ?? null,
      setItem: (key, value) => (store[key] = String(value)),
      removeItem: (key) => delete store[key],
    },
    store,
  };
}
