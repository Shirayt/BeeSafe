import { Router } from 'express';
import type { FeedController } from '../controllers/feed.controller.ts';

/** /api/feed */
export const feedRouter = (feed: FeedController): Router =>
  Router()
    .get('/', feed.list)
    .post('/posts', feed.publish)
    .put('/posts/:postId/thanks', feed.react('thanks', true))
    .delete('/posts/:postId/thanks', feed.react('thanks', false))
    .put('/posts/:postId/save', feed.react('save', true))
    .delete('/posts/:postId/save', feed.react('save', false));
