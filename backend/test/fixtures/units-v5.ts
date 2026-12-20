// Version 5 drafts for the tests of Step 9c: a production document as a teacher or the AI would send it.
import { readFileSync } from 'node:fs';
import type { UnitV5 } from '@beesafe/shared';

/** A production unit without what the site sets (`id`, `n`, `demo`), in `lang` */
export function draftV5(id = 'bully', lang: 'he' | 'ar' = 'he', title?: string): UnitV5 {
  const {
    id: _id,
    n: _n,
    demo: _demo,
    mine: _mine,
    ...rest
  } = JSON.parse(
    readFileSync(new URL(`../../content/${lang}/v5-units/${id}.json`, import.meta.url), 'utf8'),
  ) as UnitV5;
  return { ...rest, ...(title && { title }) };
}
