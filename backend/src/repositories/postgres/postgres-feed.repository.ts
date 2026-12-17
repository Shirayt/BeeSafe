import { randomUUID } from 'node:crypto';
import type { FeedPost, FeedReaction, NewFeedPost, ReactionKind } from '@beesafe/shared';
import type { FeedRepository, ReactionId } from '../feed.repository.ts';
import { iso, type Db } from './db.ts';

const POST = `
  id, kind, unit_id as "unitId", title, summary, author_name as "authorName", author_role as "authorRole",
  color, grade, tags, classes, demo_thanks as "demoThanks", say, peek, gain, parts,
  created_by::text as "createdBy", ${iso('created_at')} as "createdAt"`;

const REACTION = `player_id::text as "playerId", post_id as "postId", kind, ${iso('created_at')} as "createdAt"`;

/* The fields a post may leave out are null in a row; in a FeedPost they are not there */
type PostRow = Omit<FeedPost, 'say' | 'peek' | 'gain' | 'parts'> & {
  say: string | null;
  peek: string | null;
  gain: [number, number] | null;
  parts: string[] | null;
};

function toPost({ say, peek, gain, parts, ...post }: PostRow): FeedPost {
  return {
    ...post,
    ...(say !== null && { say }),
    ...(peek !== null && { peek }),
    ...(gain !== null && { gain }),
    ...(parts !== null && { parts }),
  };
}

export class PostgresFeedRepository implements FeedRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  async listPosts(): Promise<FeedPost[]> {
    const rows = await this.#db.query<PostRow>(
      `select ${POST} from feed_posts
       order by created_by is null, case when created_by is null then position end, created_at desc`,
    );
    return rows.map(toPost);
  }

  async findPost(id: string): Promise<FeedPost | null> {
    const [row] = await this.#db.query<PostRow>(`select ${POST} from feed_posts where id = $1`, [id]);
    return row ? toPost(row) : null;
  }

  async hasSharedUnit(unitId: string): Promise<boolean> {
    const [row] = await this.#db.query<{ shared: boolean }>(
      'select exists (select from feed_posts where unit_id = $1) as shared',
      [unitId],
    );
    return row?.shared ?? false;
  }

  async createPost(input: NewFeedPost): Promise<FeedPost> {
    const [row] = await this.#db.query<PostRow>(
      `insert into feed_posts (id, kind, unit_id, title, summary, author_name, author_role, color, grade, tags,
                               classes, say, peek, gain, parts, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       returning ${POST}`,
      [
        randomUUID(),
        input.kind,
        input.unitId,
        input.title,
        input.summary,
        input.authorName,
        input.authorRole,
        input.color,
        input.grade,
        input.tags,
        input.classes,
        input.say ?? null,
        input.peek ?? null,
        input.gain ?? null,
        input.parts ?? null,
        input.createdBy,
      ],
    );
    if (!row) throw new Error(`The post "${input.title}" was not saved`);
    return toPost(row);
  }

  listReactions(playerId: string): Promise<FeedReaction[]> {
    return this.#db.query<FeedReaction>(`select ${REACTION} from feed_reactions where player_id = $1`, [
      playerId,
    ]);
  }

  async countReactions(kind: ReactionKind): Promise<ReadonlyMap<string, number>> {
    const rows = await this.#db.query<{ postId: string; count: number }>(
      `select post_id as "postId", count(*)::int as count from feed_reactions where kind = $1 group by post_id`,
      [kind],
    );
    return new Map(rows.map(({ postId, count }) => [postId, count]));
  }

  async addReaction({ playerId, postId, kind }: ReactionId): Promise<FeedReaction> {
    await this.#db.query(
      `insert into feed_reactions (player_id, post_id, kind) values ($1, $2, $3) on conflict do nothing`,
      [playerId, postId, kind],
    );
    const [row] = await this.#db.query<FeedReaction>(
      `select ${REACTION} from feed_reactions where player_id = $1 and post_id = $2 and kind = $3`,
      [playerId, postId, kind],
    );
    if (!row) throw new Error(`The ${kind} of "${playerId}" on "${postId}" was not saved`);
    return row;
  }

  async removeReaction({ playerId, postId, kind }: ReactionId): Promise<boolean> {
    const rows = await this.#db.query(
      `delete from feed_reactions where player_id = $1 and post_id = $2 and kind = $3 returning 1`,
      [playerId, postId, kind],
    );
    return rows.length > 0;
  }
}
