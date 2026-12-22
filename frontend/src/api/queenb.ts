import type { QueenbChatRequest, QueenbChatResponse } from '@beesafe/shared';
import { request } from './http.ts';

/** POST /api/queenb/chat: QueenB's reply from the server. Nothing of it is saved, here or there */
export const askQueenB = (body: QueenbChatRequest, signal?: AbortSignal): Promise<QueenbChatResponse> =>
  request<QueenbChatResponse>('POST', '/queenb/chat', { body, signal });
