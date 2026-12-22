/**
 * Makes the demo accounts and their class in Supabase: `npm run db:seed:demo`. Safe to run again. It runs only on the
 * project DEMO_PROJECT_REF names, so it cannot reach another one by mistake, and never with NODE_ENV=production.
 * The ID numbers and passwords go to backend/data/demo-credentials.json (not in git), and are not printed.
 */
import { fileURLToPath } from 'node:url';
import { demoCredentials, seedDemo } from './demo-data.ts';
import { explainSeedError, seedSupabase } from './supabase-seed.ts';

const file = fileURLToPath(new URL('../data/demo-credentials.json', import.meta.url));

try {
  await seedSupabase((project) => demoCredentials(file, project), seedDemo);
  console.log('Demo ready. Credentials are in backend/data/demo-credentials.json.');
} catch (error) {
  console.error(
    `The demo was not written: ${explainSeedError(error)}\nKeep the credentials file, and run again after the fix.`,
  );
  process.exitCode = 1;
}
