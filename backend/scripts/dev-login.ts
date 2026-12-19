import { startLocalLogin } from './local-login.ts';

/* --v5 starts the version 5 demo (UNITS_V5_DEMO): whole version 5 units, in memory only */
const env = process.argv.includes('--v5') ? { ...process.env, UNITS_V5_DEMO: 'true' } : process.env;

await startLocalLogin(env, { emptyAssignments: process.argv.includes('--empty-assignments') });
