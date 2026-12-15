// Deletes the development data (DATA_FILE, by default backend/data/dev-data.json), so the server starts again with
// only the ready-made content. Run: npm run data:reset. Stop the server first: a running server keeps its data in
// memory and would write it back on its next change.
import { rm } from 'node:fs/promises';
import { loadConfig } from '../src/config/env.ts';

const { DATA_STORE, DATA_FILE } = loadConfig();
await rm(DATA_FILE, { force: true });
console.log(
  `Deleted ${DATA_FILE}${DATA_STORE === 'memory' ? ' (DATA_STORE is memory, so the server does not use it)' : ''}`,
);
