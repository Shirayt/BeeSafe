// Runs the site's classic browser scripts in Node, in a small fake window, for the tests and for npm run docs.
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
