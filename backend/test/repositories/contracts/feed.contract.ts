import type { NewFeedPost } from '@beesafe/shared';
import { setTimeout as delay } from 'node:timers/promises';
import { describe, expect, test } from 'vitest';
import { content } from '../../fixtures/content.ts';
import { ISO_DATE_TIME, PLAYER_1, PLAYER_2, type SetUp } from './setup.ts';

const newPost = (title: string): NewFeedPost => ({
  kind: 'unit',
  unitId: 'bully',
  title,
  summary: 'תיאור',
  authorName: 'נועה',
  authorRole: 'מורה',
  color: '#FFD95A',
  grade: "ו'",
  tags: ['שלי'],
  classes: 1,
  say: 'ציטוט',
  createdBy: PLAYER_1,
});

const thanks = { playerId: PLAYER_1, postId: 'p1', kind: 'thanks' } as const;

export function feedRepositoryContract(setUp: SetUp): void {
  describe('FeedRepository: posts', () => {
    test('lists the sample posts, in their content order, when no one has published', async () => {
      const { feed } = await setUp();
      expect(await feed.listPosts()).toEqual(content.feedPosts);
    });

    test('createPost saves the post with a new ID, no demo thanks and the time, and lists the newest first', async () => {
      const { feed } = await setUp();
      const first = await feed.createPost(newPost('ראשון'));
      expect(first).toEqual({
        ...newPost('ראשון'),
        id: expect.any(String) as unknown,
        demoThanks: 0,
        createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
      // Posts created in the same millisecond can tie on created_at, which has no tie-breaker.
      await delay(5);
      const second = await feed.createPost(newPost('שני'));
      expect(second.id).not.toBe(first.id);
      expect(await feed.listPosts()).toEqual([second, first, ...content.feedPosts]);
    });

    test('finds a post by its ID, sample or published, and gives null for one that does not exist', async () => {
      const { feed } = await setUp();
      const published = await feed.createPost(newPost('ראשון'));
      expect(await feed.hasSharedUnit('bully')).toBe(true);
      expect(await feed.hasSharedUnit('no-such-unit')).toBe(false);
      expect(await feed.findPost(published.id)).toEqual(published);
      expect(await feed.findPost(content.feedPosts[0]?.id ?? '')).toEqual(content.feedPosts[0]);
      expect(await feed.findPost('no-such-post')).toBeNull();
    });
  });

  describe('FeedRepository: reactions', () => {
    test('a player reacts to a post once: adding again gives the same reaction', async () => {
      const { feed } = await setUp();
      const added = await feed.addReaction(thanks);
      expect(added).toEqual({ ...thanks, createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown });
      expect(await feed.addReaction(thanks)).toEqual(added);
      expect(await feed.listReactions(PLAYER_1)).toEqual([added]);
    });

    test('lists only the reactions of the player it is asked about', async () => {
      const { feed } = await setUp();
      const thanked = await feed.addReaction(thanks);
      const saved = await feed.addReaction({ ...thanks, kind: 'save' });
      await feed.addReaction({ ...thanks, playerId: PLAYER_2 });
      expect(await feed.listReactions(PLAYER_1)).toEqual(expect.arrayContaining([thanked, saved]));
      expect(await feed.listReactions(PLAYER_1)).toHaveLength(2);
    });

    test('counts the reactions of one kind on each post, from every player', async () => {
      const { feed } = await setUp();
      await feed.addReaction(thanks);
      await feed.addReaction({ ...thanks, playerId: PLAYER_2 });
      await feed.addReaction({ ...thanks, postId: 'p2' });
      await feed.addReaction({ ...thanks, kind: 'save' });
      expect(await feed.countReactions('thanks')).toEqual(
        new Map([
          ['p1', 2],
          ['p2', 1],
        ]),
      );
      expect(await feed.countReactions('save')).toEqual(new Map([['p1', 1]]));
    });

    test('removeReaction removes only that reaction, and says whether there was one', async () => {
      const { feed } = await setUp();
      await feed.addReaction(thanks);
      const saved = await feed.addReaction({ ...thanks, kind: 'save' });
      expect(await feed.removeReaction(thanks)).toBe(true);
      expect(await feed.removeReaction(thanks)).toBe(false);
      expect(await feed.listReactions(PLAYER_1)).toEqual([saved]);
    });
  });
}
