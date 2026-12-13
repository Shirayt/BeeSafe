// Reads the site's source for the language checks: tests/i18n-guard.test.mjs.
import { readFileSync, readdirSync } from 'node:fs';

export const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

/** The files under a folder, with the extension, as paths from the project folder */
export const list = (folder, extension) =>
  readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true })
    .map((file) => `${folder}/${file.replaceAll('\\', '/')}`)
    .filter((file) => file.endsWith(extension))
    .sort();

export const HTML_FILES = ['index.html', ...list('pages', '.html')];
export const CODE_FILES = [...list('js/pages', '.js'), ...list('js/shared', '.js'), ...HTML_FILES];
export const LOCALE_FILES = list('locales', '.js');

/** The source without HTML comments and JavaScript comments (also in inline scripts) */
export const withoutComments = (file) =>
  read(file)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');

/** The lines of a file that have Hebrew, outside comments */
export const hebrewLinesIn = (file) =>
  withoutComments(file)
    .split('\n')
    .filter((line) => /[\u0590-\u05FF]/.test(line));
