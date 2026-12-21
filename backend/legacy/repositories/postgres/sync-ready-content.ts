/**
 * Writes the content that comes with the app into the database: the ready-made units and the sample posts of the
 * educator feed. The server runs it when it starts, so the files in backend/content/ stay the place to change
 * them, and a change shows without touching the database. It only adds and updates: a ready-made unit that left
 * the files stays in the database, so the progress saved in it is not deleted. A unit the content withholds (a
 * unit still being built, left out in production) is not deleted either: its row is set to `draft`, which the units
 * repository does not show, so it cannot be listed, opened or assigned. Synced as shown again, it is `approved`.
 *
 * Each unit and its content are written in one statement. A unit's translations are more rows of
 * unit_translations, written after every unit, and they never change the unit's row: its original language and
 * place stay as the original's file says. The sample posts get their date again each time, from their age in the
 * file (daysAgo), so they keep their age. Their translations are not written: the feed service lays them over the
 * posts when it answers (ReadyContent.postTranslations).
 */
import type { ReadyContent } from '../../content/ready-content.ts';
import { json, type Db } from '../../../src/repositories/postgres/db.ts';

export async function syncReadyContent(
  db: Db,
  { units, unitTranslations, feedPosts, withheldUnitIds }: ReadyContent,
): Promise<void> {
  for (const [position, { unit }] of units.entries()) {
    await db.query(
      `with unit as (
         insert into units (id, source, status, original_lang, position) values ($1, 'ready', 'approved', $2, $3)
         on conflict (id) do update
           set original_lang = excluded.original_lang, position = excluded.position, status = 'approved'
         returning id
       )
       insert into unit_translations (unit_id, lang, template_version, content, status)
       select id, $2, $4, $5::text::jsonb, 'approved' from unit
       on conflict (unit_id, lang) do update
         set template_version = excluded.template_version, content = excluded.content, updated_at = now()
         where unit_translations.content is distinct from excluded.content`,
      [unit.id, unit.lang, position, unit.templateVersion, json(unit)],
    );
  }
  if (withheldUnitIds.length)
    await db.query(
      `update units set status = 'draft' where source = 'ready' and status <> 'draft' and id = any($1::text[])`,
      [withheldUnitIds],
    );
  for (const { unit } of unitTranslations) {
    await db.query(
      `insert into unit_translations (unit_id, lang, template_version, content, status)
       values ($1, $2, $3, $4::text::jsonb, 'approved')
       on conflict (unit_id, lang) do update
         set template_version = excluded.template_version, content = excluded.content, updated_at = now()
         where unit_translations.content is distinct from excluded.content`,
      [unit.id, unit.lang, unit.templateVersion, json(unit)],
    );
  }
  for (const [position, post] of feedPosts.entries()) {
    await db.query(
      `insert into feed_posts (id, kind, unit_id, title, summary, author_name, author_role, color, grade, tags,
                               classes, demo_thanks, say, peek, gain, parts, position, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
       on conflict (id) do update set
         kind = excluded.kind, unit_id = excluded.unit_id, title = excluded.title, summary = excluded.summary,
         author_name = excluded.author_name, author_role = excluded.author_role, color = excluded.color,
         grade = excluded.grade, tags = excluded.tags, classes = excluded.classes,
         demo_thanks = excluded.demo_thanks, say = excluded.say, peek = excluded.peek, gain = excluded.gain,
         parts = excluded.parts, position = excluded.position, created_at = excluded.created_at`,
      [
        post.id,
        post.kind,
        post.unitId,
        post.title,
        post.summary,
        post.authorName,
        post.authorRole,
        post.color,
        post.grade,
        post.tags,
        post.classes,
        post.demoThanks,
        post.say ?? null,
        post.peek ?? null,
        post.gain ?? null,
        post.parts ?? null,
        position,
        post.createdAt,
      ],
    );
  }
}
