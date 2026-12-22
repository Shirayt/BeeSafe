import { readChatEnv, startLocalLogin } from './local-login.ts';

const chat = process.argv.includes('--chat');

/* --chat takes the chat's provider settings from backend/.env, and only them; what is set in the shell comes first */
await startLocalLogin(chat ? { ...readChatEnv(), ...process.env } : process.env, {
  emptyAssignments: process.argv.includes('--empty-assignments'),
  chat,
});
