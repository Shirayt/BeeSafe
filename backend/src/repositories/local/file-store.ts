import { mkdir, open, readFile, rename, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { assertValidData, emptyData, InvalidDataError, upgradeData, type LocalData } from './local-data.ts';
import type { Store } from './store.ts';

/** The data file exists but cannot be read as the store's data. The server stops rather than lose it */
export class DataFileError extends Error {
  override name = 'DataFileError';
}

/**
 * A store that keeps the data in memory and saves it to a JSON file after each write. For development.
 *
 * - The file is read once, when the store opens. Open it with `FileStore.open`.
 * - Each save writes a temporary file next to it, flushes it to the disk, then renames it over the old one. A
 *   rename is atomic, so a crash or a power cut leaves the old file or the new one, never half of one.
 * - One process uses the file at a time: two servers on the same file would each overwrite the other.
 */
export class FileStore implements Store {
  readonly #file: string;
  #data: LocalData;
  /* The writes waiting their turn: each one starts when the one before it has ended, failed or not */
  #queue: Promise<unknown> = Promise.resolve();

  private constructor(file: string, data: LocalData) {
    this.#file = file;
    this.#data = data;
  }

  /** Opens the store on `file`. A file that does not exist yet is empty data; it is written on the first write */
  static async open(file: string): Promise<FileStore> {
    return new FileStore(file, await readData(file));
  }

  read<T>(read: (data: Readonly<LocalData>) => T): Promise<T> {
    return Promise.resolve().then(() => read(this.#data));
  }

  write<T>(change: (data: LocalData) => T): Promise<T> {
    const run = this.#queue.then(async () => {
      const draft = structuredClone(this.#data);
      const result = change(draft);
      assertValidData(draft);
      await writeAtomically(this.#file, `${JSON.stringify(draft, null, 2)}\n`);
      this.#data = draft;
      return result;
    });
    this.#queue = run.catch(() => undefined);
    return run;
  }
}

async function readData(file: string): Promise<LocalData> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (isErrorCode(error, 'ENOENT')) return emptyData();
    throw error;
  }
  let json: unknown;
  try {
    /* An editor on Windows may save the file with a byte order mark, which JSON.parse does not accept */
    json = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new DataFileError(`${file} is not valid JSON. Fix it, or delete it with npm run data:reset`, {
      cause: error,
    });
  }
  /* A file in an older format is read as the current one; it is saved in the current one at the next write */
  try {
    json = upgradeData(json);
    assertValidData(json, file);
  } catch (error) {
    if (!(error instanceof InvalidDataError)) throw error;
    throw new DataFileError(`${error.message}\nFix it, or delete it with npm run data:reset`, {
      cause: error,
    });
  }
  return json;
}

/* On Windows a rename fails for a moment when another program has the file open, such as an antivirus or
   OneDrive. Trying again a little later is enough, as npm's graceful-fs does */
export const RENAME_TRIES = 10;
const RENAME_WAIT_MS = 50;

async function writeAtomically(file: string, text: string): Promise<void> {
  const temporary = `${file}.${String(process.pid)}.tmp`;
  await mkdir(dirname(file), { recursive: true });
  try {
    const handle = await open(temporary, 'w');
    try {
      await handle.writeFile(text, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    await renameWithRetries(temporary, file);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

async function renameWithRetries(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      if (attempt >= RENAME_TRIES || !isErrorCode(error, 'EPERM', 'EACCES', 'EBUSY')) throw error;
      await new Promise((resolve) => setTimeout(resolve, RENAME_WAIT_MS * attempt));
    }
  }
}

const isErrorCode = (error: unknown, ...codes: string[]): boolean =>
  error instanceof Error && 'code' in error && typeof error.code === 'string' && codes.includes(error.code);
