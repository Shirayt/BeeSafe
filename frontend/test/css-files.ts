// The app's own stylesheets, for the tests that read them as text.
import { readdirSync, readFileSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);

export interface CssFile {
  /** From src/, with forward slashes: styles/theme.css */
  name: string;
  url: URL;
  text: string;
}

export const cssFiles: CssFile[] = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((name) => name.endsWith('.css'))
  .map((path) => {
    const name = path.replaceAll('\\', '/');
    const url = new URL(name, SRC);
    return { name, url, text: readFileSync(url, 'utf8') };
  });
