import { createApp } from './app.ts';
import { memoryProgress } from './services/progress.ts';
import { fileUnits } from './services/units.ts';

const PORT = Number(process.env.PORT ?? 8787);
const units = fileUnits(new URL('../../content/he/units/', import.meta.url));
await units.list(); // fails at start, not at the first request, when a unit does not fit its contract

createApp({ units, progress: memoryProgress() }).listen(PORT, () =>
  console.log(`BeeSafe API on http://localhost:${PORT}/api`),
);
