import type {
  FeedPostView,
  FeedQuery,
  FeedResponse,
  PostResponse,
  PublishPostRequest,
  ReactionKind,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

/** The feed; the sample posts in `lang` when they have it */
export const listFeed = async (lang: string, signal?: AbortSignal): Promise<FeedPostView[]> =>
  (
    await request<FeedResponse>(
      'GET',
      `/feed?${new URLSearchParams({ lang } satisfies FeedQuery).toString()}`,
      {
        signal,
      },
    )
  ).posts;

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

export const feedQuery = (lang: string) =>
  queryOptions({ queryKey: queryKeys.feed.list(lang), queryFn: ({ signal }) => listFeed(lang, signal) });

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
