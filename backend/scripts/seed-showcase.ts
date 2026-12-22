/**
 * Makes the showcase in Supabase (showcase-data.ts): `npm run db:seed:showcase` prints what it would write and
 * touches nothing; with `-- --apply` it writes it. Safe to run again: on the day of a presentation it moves the
 * students' last visits to that day. The names of the guide and the group come from backend/data/showcase-team.json,
 * and the ID numbers and passwords go to backend/data/showcase-credentials.json. Neither is in git or printed
 */
import { fileURLToPath } from 'node:url';
import { describeShowcase, readTeam, seedShowcase, showcaseCredentials } from './showcase-data.ts';
import { explainSeedError, seedSupabase } from './supabase-seed.ts';

const dataFile = (name: string) => fileURLToPath(new URL(`../data/${name}`, import.meta.url));

try {
  const team = await readTeam(dataFile('showcase-team.json'));
  console.log(describeShowcase(team));
  if (process.argv.includes('--apply')) {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
    await seedSupabase(
      async (project) => ({
        team,
        saved: await showcaseCredentials(dataFile('showcase-credentials.json'), project, team),
      }),
      (db, input, key, ensureUser) => seedShowcase(db, input, key, ensureUser, today),
    );
    console.log('\nWritten. The logins are in backend/data/showcase-credentials.json.');
  } else console.log('\nNothing was written. To write it: npm run db:seed:showcase -- --apply');
} catch (error) {
  console.error(`The showcase was not written: ${explainSeedError(error)}`);
  process.exitCode = 1;
}
