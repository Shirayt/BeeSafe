// The server's folders and files, found from this file's place, so they do not depend on where it is started from.
import { fileURLToPath } from 'node:url';

const fromServer = (path: string): string => fileURLToPath(new URL(`../../${path}`, import.meta.url));

/** Where the development data is saved, unless DATA_FILE says otherwise. git-ignored */
export const DEFAULT_DATA_FILE = fromServer('data/dev-data.json');

/** The ready-made content: one folder per language */
export const CONTENT_DIR = fromServer('content');
