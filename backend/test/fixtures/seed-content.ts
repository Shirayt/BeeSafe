import { loadReadyContentV5, type ReadyContentV5 } from '../../src/content/ready-content-v5.ts';
import { json, type Db } from '../../src/repositories/postgres/db.ts';

/** Populate a fresh disposable PostgreSQL database with the reviewed catalog. */
export async function seedContent(db: Db, ready?: ReadyContentV5): Promise<void> {
  const { units, translations, feedPosts } = ready ?? (await loadReadyContentV5());
  for (const [position, unit] of units.entries()) {
    await db.query(
      "insert into units (id, source, status, original_lang, position) values ($1, 'ready', 'approved', $2, $3)",
      [unit.id, unit.lang, position],
    );
  }
  for (const unit of [...units, ...translations]) {
    await db.query(
      "insert into unit_translations (unit_id, lang, template_version, content, status) values ($1, $2, $3, $4::text::jsonb, 'approved')",
      [unit.id, unit.lang, unit.templateVersion, json(unit)],
    );
  }
  for (const [position, post] of feedPosts.entries()) {
    await db.query(
      `insert into feed_posts (id, kind, unit_id, title, summary, author_name, author_role, color, grade, tags,
                               classes, demo_thanks, say, peek, gain, parts, position, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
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
