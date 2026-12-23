import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { FileStore } from '../../src/repositories/local/file-store.ts';
import { emptyData } from '../../src/repositories/local/local-data.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

test('a data file saved before the class lessons opens, with none', async () => {
  const { classLessons: _new, ...old } = emptyData();
  const file = join(await temporaryFolder(), 'data.json');
  await writeFile(file, JSON.stringify(old));
  const store = await FileStore.open(file);
  expect(await store.read((data) => data)).toEqual(emptyData());
});
