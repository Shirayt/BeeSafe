/**
 * What a provider is sent for a chat request: the optimized prompt only (optimizer/prompt.ts), within the token
 * budget. Neither the whole game context nor the history as the client sent it reaches a provider.
 */
import type { QueenbChatRequest } from '@beesafe/shared';
import type { ChatInput } from './chat-provider.ts';
import type { GameContext } from './context/game-context.ts';
import { optimizePrompt, TOKEN_BUDGET, type TokenBudget } from './optimizer/prompt.ts';

export function buildChatInput(
  { message, history = [], lang }: QueenbChatRequest,
  context: GameContext,
  budget: TokenBudget = TOKEN_BUDGET,
): ChatInput {
  const prompt = optimizePrompt({ message, history, context }, budget.context);
  return { lang, prompt, maxOutputTokens: budget.output };
}
