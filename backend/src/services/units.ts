/* The units: read from content/he/units/*.json and checked against the contract in shared/unit.ts.
   Later the same JSON is loaded into Supabase (Adi), and only this file changes. */
import { readdir, readFile } from 'node:fs/promises';
import { unitProblems, type Unit } from '../../../shared/unit.ts';

export interface UnitsService {
  list(): Promise<Pick<Unit, 'id' | 'title' | 'demo'>[]>;
  get(id: string): Promise<Unit | null>;
}

export function fileUnits(dir: URL): UnitsService {
  let cache: Promise<Map<string, Unit>> | null = null;

  async function load() {
    const units = new Map<string, Unit>();
    for (const name of (await readdir(dir)).filter((n) => n.endsWith('.json'))) {
      const unit: unknown = JSON.parse(await readFile(new URL(name, dir), 'utf8'));
      const problems = unitProblems(unit);
      if (problems.length) throw new Error(`${name}: ${problems.join('; ')}`);
      units.set((unit as Unit).id, unit as Unit);
    }
    return units;
  }

  const all = () => (cache ??= load());
  return {
    async list() {
      return [...(await all()).values()].map(({ id, title, demo }) => ({ id, title, demo }));
    },
    async get(id) {
      return (await all()).get(id) ?? null;
    },
  };
}
