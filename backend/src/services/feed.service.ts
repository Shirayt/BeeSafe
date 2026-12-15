import type { FeedPost, FeedPostView, PublishPostRequest, ReactionKind } from '@beesafe/shared';
import { ForbiddenError, NotFoundError } from '../errors/app-error.ts';
import type { FeedRepository } from '../repositories/feed.repository.ts';
import type { PlayersRepository } from '../repositories/players.repository.ts';
import type { UnitsService } from './units.service.ts';

/** The colour of a published post's circle, as on the old site */
export const PUBLISHED_POST_COLOR = '#FFD95A';

interface PlayerReactions {
  thanked: ReadonlySet<string>;
  saved: ReadonlySet<string>;
}

function toPostView(
  { createdBy, demoThanks, ...post }: FeedPost,
  playerId: string,
  thanks: ReadonlyMap<string, number>,
  mine: PlayerReactions,
): FeedPostView {
  return {
    ...post,
    thanks: demoThanks + (thanks.get(post.id) ?? 0),
    thankedByMe: mine.thanked.has(post.id),
    savedByMe: mine.saved.has(post.id),
    mine: createdBy === playerId,
  };
}

export class FeedService {
  readonly #feed: FeedRepository;
  readonly #players: PlayersRepository;
  readonly #units: UnitsService;

  constructor({
    feed,
    players,
    units,
  }: {
    feed: FeedRepository;
    players: PlayersRepository;
    units: UnitsService;
  }) {
    this.#feed = feed;
    this.#players = players;
    this.#units = units;
  }

  /** Every post, as the player sees it: everyone's thanks, and the player's own thanks and saves */
  async list(playerId: string): Promise<FeedPostView[]> {
    const [posts, thanks, mine] = await Promise.all([
      this.#feed.listPosts(),
      this.#feed.countReactions('thanks'),
      this.#reactionsOf(playerId),
    ]);
    return posts.map((post) => toPostView(post, playerId, thanks, mine));
  }

  /**
   * Publishes one of the player's own units. The title and summary come from the unit, so the post always says
   * what the unit is; a ready-made unit, or one another player made, cannot be published
   */
  async publish(playerId: string, request: PublishPostRequest): Promise<FeedPostView> {
    const { unit, createdBy } = await this.#units.require(request.unitId);
    if (createdBy !== playerId)
      throw new ForbiddenError('not_your_unit', 'Only a unit you made can be published');
    await this.#players.findOrCreate(playerId);
    const say = request.say?.trim();
    const post = await this.#feed.createPost({
      kind: 'unit',
      unitId: unit.id,
      title: unit.title,
      summary: unit.summary,
      authorName: request.authorName,
      authorRole: request.authorRole,
      color: PUBLISHED_POST_COLOR,
      grade: request.grade,
      tags: [],
      classes: request.classes ?? 1,
      ...(say && { say }),
      createdBy: playerId,
    });
    return toPostView(post, playerId, new Map(), { thanked: new Set(), saved: new Set() });
  }

  /** The player thanks or saves a post (`on`), or takes it back. Doing it twice is the same as once */
  async react(playerId: string, postId: string, kind: ReactionKind, on: boolean): Promise<void> {
    if (!(await this.#feed.findPost(postId)))
      throw new NotFoundError('post_not_found', `There is no post "${postId}"`);
    if (on) {
      await this.#players.findOrCreate(playerId);
      await this.#feed.addReaction({ playerId, postId, kind });
    } else await this.#feed.removeReaction({ playerId, postId, kind });
  }

  async #reactionsOf(playerId: string): Promise<PlayerReactions> {
    const reactions = await this.#feed.listReactions(playerId);
    const of = (kind: ReactionKind) =>
      new Set(reactions.filter((reaction) => reaction.kind === kind).map(({ postId }) => postId));
    return { thanked: of('thanks'), saved: of('save') };
  }
}
