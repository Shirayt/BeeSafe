import { existsSync, readFileSync } from 'node:fs';
import { generationSettingsOf, readChatEnv, startLocalLogin } from './local-login.ts';

const chat = process.argv.includes('--chat');

/* From backend/.env only its GENERATION_ settings, and with --chat the chat's provider settings too; what is set in
   the shell comes first */
const file = new URL('../.env', import.meta.url);
const generation = existsSync(file) ? generationSettingsOf(readFileSync(file, 'utf8')) : {};
await startLocalLogin(
  { ...generation, ...(chat ? readChatEnv() : {}), ...process.env },
  {
    emptyAssignments: process.argv.includes('--empty-assignments'),
    chat,
    alerts: process.argv.includes('--alerts'),
  },
);
