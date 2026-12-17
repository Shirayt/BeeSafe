import type { FeedPost, FeedReaction, NewFeedPost, ReactionKind } from '@beesafe/shared';
import type { FeedRepository, ReactionId } from '../feed.repository.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

const isReaction =
  ({ playerId, postId, kind }: ReactionId) =>
  (reaction: FeedReaction): boolean =>
    reaction.playerId === playerId && reaction.postId === postId && reaction.kind === kind;

export class LocalFeedRepository implements FeedRepository {
  readonly #store: Store;
  readonly #samples: readonly FeedPost[];
  readonly #options: LocalOptions;

  constructor(store: Store, samples: readonly FeedPost[], options: LocalOptions) {
    this.#store = store;
    this.#samples = samples;
    this.#options = options;
  }

  async listPosts(): Promise<FeedPost[]> {
    /* The saved posts are in the order they were published, so the newest is last */
    const published = await this.#store.read((data) => [...data.feedPosts].reverse());
    return structuredClone([...published, ...this.#samples]);
  }

  async findPost(id: string): Promise<FeedPost | null> {
    const post =
      (await this.#store.read((data) => data.feedPosts.find((saved) => saved.id === id))) ??
      this.#samples.find((sample) => sample.id === id);
    return post ? structuredClone(post) : null;
  }

  async createPost(input: NewFeedPost): Promise<FeedPost> {
    const post: FeedPost = {
      ...structuredClone(input),
      id: this.#options.newId(),
      demoThanks: 0,
      createdAt: timestamp(this.#options),
    };
    await this.#store.write((data) => data.feedPosts.push(post));
    return structuredClone(post);
  }

  async hasSharedUnit(unitId: string): Promise<boolean> {
    return (
      this.#samples.some((post) => post.unitId === unitId) ||
      (await this.#store.read((data) => data.feedPosts.some((post) => post.unitId === unitId)))
    );
  }

  async listReactions(playerId: string): Promise<FeedReaction[]> {
    const reactions = await this.#store.read((data) =>
      data.feedReactions.filter((reaction) => reaction.playerId === playerId),
    );
    return structuredClone(reactions);
  }

  async countReactions(kind: ReactionKind): Promise<ReadonlyMap<string, number>> {
    return this.#store.read((data) => {
      const counts = new Map<string, number>();
      for (const reaction of data.feedReactions)
        if (reaction.kind === kind) counts.set(reaction.postId, (counts.get(reaction.postId) ?? 0) + 1);
      return counts;
    });
  }

  async addReaction(key: ReactionId): Promise<FeedReaction> {
    const reaction = await this.#store.write((data) => {
      const saved = data.feedReactions.find(isReaction(key));
      if (saved) return saved;
      const created: FeedReaction = { ...key, createdAt: timestamp(this.#options) };
      data.feedReactions.push(created);
      return created;
    });
    return structuredClone(reaction);
  }

  async removeReaction(key: ReactionId): Promise<boolean> {
    return this.#store.write((data) => {
      const before = data.feedReactions.length;
      data.feedReactions = data.feedReactions.filter((reaction) => !isReaction(key)(reaction));
      return data.feedReactions.length < before;
    });
  }
}
