/**
 * The ready-made version 5 units, read from the database (docs/phone-catalog.md, section 20, B1). The same shape as
 * `loadReadyContentV5` gives from the files, so the catalog does not know where they came from.
 *
 * Only approved ready-made units whose translation is a version 5 document are read. A version 4 row is not an error:
 * until the conversion, every ready-made unit is still version 4, and the server reports how many it skipped.
 *
 * One broken row never stops the server, as in the other repositories: it is reported and left out. A unit is left out
 * when its original (the translation in `original_lang`) is missing or does not fit the template; a translation is left
 * out when it does not fit, is in another language than its row, or is not a faithful translation of the original.
 */
import { parseUnitV5, translationProblemsV5 } from '@beesafe/shared';
import type { ReadyUnitV5 } from '../../content/ready-content-v5.ts';
import type { Db } from './db.ts';

interface Row {
  id: string;
  originalLang: string;
  lang: string;
  templateVersion: number;
  content: unknown;
}

export interface ReadyUnitsV5 {
  /** The originals, in the order of their position */
  units: ReadyUnitV5[];
  /** The same units in their other languages */
  translations: ReadyUnitV5[];
}

export async function loadReadyUnitsV5(db: Db, warn: (message: string) => void): Promise<ReadyUnitsV5> {
  const rows = await db.query<Row>(
    `select u.id, u.original_lang as "originalLang", t.lang, t.template_version as "templateVersion", t.content
     from units u
     join unit_translations t on t.unit_id = u.id
     where u.source = 'ready' and u.status = 'approved' and t.status = 'approved'
     order by u.position, u.id, t.lang`,
  );
  const units: ReadyUnitV5[] = [];
  const translations: ReadyUnitV5[] = [];
  const skippedV4 = new Set<string>();
  const ids = [...new Set(rows.map(({ id }) => id))];
  for (const id of ids) {
    const ofUnit = rows.filter((row) => row.id === id);
    if (ofUnit.some(({ templateVersion }) => templateVersion !== 5)) {
      /* A unit is converted whole, in one transaction, so a unit with a version 4 row is not version 5 yet */
      if (ofUnit.every(({ templateVersion }) => templateVersion !== 5)) skippedV4.add(id);
      else warn(`The ready-made unit "${id}" has version 5 and older translations together: left out`);
      continue;
    }
    const originalRow = ofUnit.find(({ lang, originalLang }) => lang === originalLang);
    const original = originalRow && readDocument(originalRow, warn);
    if (!original) {
      if (!originalRow)
        warn(`The ready-made unit "${id}" has no translation in its original language: left out`);
      continue;
    }
    units.push(original);
    for (const row of ofUnit) {
      if (row === originalRow) continue;
      const translation = readDocument(row, warn);
      if (!translation) continue;
      const found = translationProblemsV5(original, translation);
      if (found.length) {
        warn(
          `The ready-made unit "${id}" in ${row.lang} is not a faithful translation: ${found.map(({ path, code }) => `${path || '(the unit)'} ${code}`).join(', ')}`,
        );
        continue;
      }
      translations.push(translation);
    }
  }
  if (skippedV4.size)
    warn(
      `${String(skippedV4.size)} ready-made units are not version 5 yet and are not served: ${[...skippedV4].join(', ')}`,
    );
  return { units, translations };
}

/** The document of one row, or `null` (reported) when it does not fit the template, its ID or its language */
function readDocument(row: Row, warn: (message: string) => void): ReadyUnitV5 | null {
  const parsed = parseUnitV5(row.content);
  if (!parsed.ok) {
    warn(
      `The ready-made unit "${row.id}" in ${row.lang} does not fit the version 5 template: ${parsed.problems.map((p) => `${p.path} ${p.code}`).join(', ')}`,
    );
    return null;
  }
  const { unit } = parsed;
  if (unit.id !== row.id) {
    warn(
      `The ready-made unit "${row.id}" in ${row.lang} holds the document of "${String(unit.id)}": left out`,
    );
    return null;
  }
  if (unit.lang !== row.lang) {
    warn(`The ready-made unit "${row.id}" in ${row.lang} holds a document in "${unit.lang}": left out`);
    return null;
  }
  if (unit.n === undefined) {
    warn(`The ready-made unit "${row.id}" in ${row.lang} has no unit number "n": left out`);
    return null;
  }
  return { ...unit, id: row.id };
}
