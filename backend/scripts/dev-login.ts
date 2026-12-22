import { existsSync, readFileSync } from 'node:fs';
import { generationSettingsOf, startLocalLogin } from './local-login.ts';

/* The GENERATION_ settings of backend/.env, under any set in the terminal */
const file = new URL('../.env', import.meta.url);
const fromFile = existsSync(file) ? generationSettingsOf(readFileSync(file, 'utf8')) : {};
await startLocalLogin(
  { ...fromFile, ...process.env },
  { emptyAssignments: process.argv.includes('--empty-assignments') },
);
