import { startLocalLogin } from './local-login.ts';

await startLocalLogin(process.env, { emptyAssignments: process.argv.includes('--empty-assignments') });
