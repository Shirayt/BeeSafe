/**
 * For developers only, under the chat in `npm run dev`: how QueenB's last reply was made. Her own safety reply or
 * ready-made answer, or the server's (its safety reply, its direct answer from the game context, or the provider's), with what the server chose to send when it was asked (only with
 * `npm run dev:chat`, whose server adds it). 'estimated' is the server's own count of what it chose to send, made
 * before the call; 'actual' is what the AI service counted for it, when it says (OpenAI and Gemini do, the fake does not).
 * Not translated, and not in a built app. Kept for the last reply only,
 * in memory; it holds none of the child's words.
 */
import type { ChatTrace } from './server-chat.ts';

const percent = (share: number) => `${String(Math.round(share * 100))}%`;

export function ChatTracePanel({ trace }: { trace: ChatTrace }) {
  const { source, error, debug } = trace;
  const tokens = debug?.tokens;
  /* What the provider counted for the call, apart from the server's estimate in `tokens` */
  const usage = debug?.usage;
  return (
    <details className="bdp-dev" dir="ltr" lang="en" data-testid="chat-trace">
      <summary>
        dev · {source}
        {error && ` · ${error}`}
      </summary>
      <dl>
        {debug?.provider && (
          <>
            <dt>provider</dt>
            <dd>
              {debug.provider}
              {debug.model && ` · ${debug.model}`}
            </dd>
          </>
        )}
        {debug?.strategy && (
          <>
            <dt>context</dt>
            <dd>
              {debug.strategy === 'whole' ? 'whole (the model decides relevance)' : 'classified'}
              {!debug.mode && debug.addressForm && ` · address: ${debug.addressForm}`}
            </dd>
          </>
        )}
        {debug?.intent && (
          <>
            <dt>intent</dt>
            <dd>
              {debug.intent}
              {debug.followUp && ' (follow-up)'}
            </dd>
          </>
        )}
        {debug?.mode && (
          <>
            <dt>mode</dt>
            <dd>
              {debug.mode}
              {debug.addressForm && ` · address: ${debug.addressForm}`}
            </dd>
          </>
        )}
        {tokens && (
          <>
            <dt>{debug.source === 'direct' ? 'tokens' : 'estimated'}</dt>
            <dd>
              {debug.source === 'direct'
                ? `0 AI tokens (no AI call) · the whole context would be ${String(tokens.baseline)}`
                : `${String(tokens.sent)} sent of ${String(tokens.baseline)} · saved ${percent(tokens.savings)}`}
              {tokens.instructions !== undefined &&
                ` · + ${String(tokens.instructions)} instructions = ${String(tokens.sent + tokens.instructions)}`}
              {debug.dropped ? ` · ${String(debug.dropped)} dropped by the budget` : ''}
            </dd>
          </>
        )}
        {usage && (
          <>
            <dt>actual</dt>
            <dd data-testid="chat-trace-usage">
              {`${String(usage.inputTokens)} in`}
              {usage.cachedInputTokens ? ` (${String(usage.cachedInputTokens)} cached)` : ''}
              {` · ${String(usage.outputTokens)} out`}
              {usage.thinkingTokens ? ` · ${String(usage.thinkingTokens)} thinking` : ''}
              {usage.totalTokens !== undefined && ` · ${String(usage.totalTokens)} total`}
              {` (counted by ${debug.provider ?? 'the provider'})`}
            </dd>
          </>
        )}
        {debug?.historyReceived !== undefined && (
          <>
            <dt>history</dt>
            <dd>
              {debug.historySent ?? 0} of {debug.historyReceived} turns sent
            </dd>
          </>
        )}
      </dl>
      {debug?.context && <pre dir="auto">{debug.context}</pre>}
    </details>
  );
}
