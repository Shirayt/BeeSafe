/**
 * What a provider is sent for a chat request: the optimized prompt only, within the token budget, guarded once more
 * (safety/safety.ts), with QueenB's system instructions. Neither the whole game context nor the history as the client
 * sent it reaches a provider. The request was screened before (safety.ts screenRequest).
 *
 * Two ways to choose the prompt (QUEENB_CHAT_CONTEXT):
 * - `whole`: the same concise game context for every message, and the model decides whether it is relevant
 *   (optimizer/whole-context.ts), with one set of instructions;
 * - `classified`: the message is classified by keywords, and the context and the instructions follow its mode
 *   (optimizer/prompt.ts).
 */
import type { QueenbChatRequest } from '@beesafe/shared';
import type { ChatInput } from './chat-provider.ts';
import type { GameContext } from './context/game-context.ts';
import { optimizePrompt, TOKEN_BUDGET, type TokenBudget } from './optimizer/prompt.ts';
import { wholeContextPrompt, WHOLE_BUDGET } from './optimizer/whole-context.ts';
import { systemInstructions } from './safety/instructions.ts';
import { guardPrompt } from './safety/safety.ts';
import { TOPIC_INSTRUCTIONS, TOPIC_LINE_TOKENS } from './topic-line.ts';

export const CONTEXT_STRATEGIES = ['whole', 'classified'] as const;
export type ContextStrategy = (typeof CONTEXT_STRATEGIES)[number];

export function buildChatInput(
  { message, history = [], lang }: QueenbChatRequest,
  context: GameContext,
  budget: TokenBudget = TOKEN_BUDGET,
  strategy: ContextStrategy = 'whole',
  /* Ask for the class's topics on a last line (topic-line.ts): a student's message, while the class topics are on */
  classifyTopics = false,
): ChatInput {
  const topics = classifyTopics
    ? {
        system: `\n${TOPIC_INSTRUCTIONS}`,
        tokens: TOPIC_LINE_TOKENS,
        input: { classifyTopics: true },
      }
    : { system: '', tokens: 0, input: {} };
  const maxOutputTokens = budget.output + topics.tokens;
  if (strategy === 'whole') {
    const prompt = guardPrompt(wholeContextPrompt({ message, history, context }, WHOLE_BUDGET));
    /* No mode: the instructions ask the model to decide what the message needs */
    const system = systemInstructions(lang, { addressForm: context.addressForm }) + topics.system;
    return { lang, system, prompt, maxOutputTokens, ...topics.input };
  }
  const prompt = guardPrompt(optimizePrompt({ message, history, context }, budget));
  /* Her instructions follow what the message needs (its mode) and how the student chose to be addressed */
  const system =
    systemInstructions(lang, { mode: prompt.mode, addressForm: context.addressForm }) + topics.system;
  return { lang, system, prompt, maxOutputTokens, ...topics.input };
}
