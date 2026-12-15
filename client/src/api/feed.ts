import type {
  FeedPostView,
  FeedResponse,
  PostResponse,
  PublishPostRequest,
  ReactionKind,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

export const listFeed = async (signal?: AbortSignal): Promise<FeedPostView[]> =>
  (await request<FeedResponse>('GET', '/feed', { signal })).posts;

/** Publishes one of the player's own units */
export const publishPost = async (post: PublishPostRequest): Promise<FeedPostView> =>
  (await request<PostResponse>('POST', '/feed/posts', { body: post })).post;

/* The path of each reaction: thanks → /thanks, save → /save */
const REACTION_PATHS: Record<ReactionKind, string> = { thanks: 'thanks', save: 'save' };

/** The player thanks or saves a post (`on`), or takes it back. Doing it twice is the same as once */
export const react = ({
  postId,
  kind,
  on,
}: {
  postId: string;
  kind: ReactionKind;
  on: boolean;
}): Promise<void> =>
  request<undefined>(on ? 'PUT' : 'DELETE', `/feed/posts/${segment(postId)}/${REACTION_PATHS[kind]}`);

export const feedQuery = () =>
  queryOptions({ queryKey: queryKeys.feed.all, queryFn: ({ signal }) => listFeed(signal) });

export function usePublishPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: publishPost,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.feed.all }),
  });
}

export function useReaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: react,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.feed.all }),
  });
}
