import type { FeedResponse, PostResponse, ReactionKind } from '@beesafe/shared';
import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { playerIdOf } from '../middleware/session.ts';
import { langQuery, postParams, publishPostBody } from '../schemas/requests.ts';
import type { FeedService } from '../services/feed.service.ts';

export class FeedController {
  readonly #feed: FeedService;

  constructor(feed: FeedService) {
    this.#feed = feed;
  }

  /** GET /api/feed?lang= */
  list: RequestHandler = async (req, res) => {
    const { query } = parseRequest(req, { query: langQuery });
    res.json({ posts: await this.#feed.list(playerIdOf(res), query.lang) } satisfies FeedResponse);
  };

  /** POST /api/feed/posts → 201 */
  publish: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: publishPostBody });
    res.status(201).json({ post: await this.#feed.publish(playerIdOf(res), body) } satisfies PostResponse);
  };

  /** PUT (on) and DELETE (off) /api/feed/posts/:postId/thanks or /save → 204 */
  react =
    (kind: ReactionKind, on: boolean): RequestHandler =>
    async (req, res) => {
      const { params } = parseRequest(req, { params: postParams });
      await this.#feed.react(playerIdOf(res), params.postId, kind, on);
      res.status(204).end();
    };
}
