import { z } from 'zod';
import type { ModelTransport } from './model-provider.ts';
import type { Moderator } from './policy.ts';
import { ProviderRejected } from './provider.ts';
import type { GenerationReasoningEffort } from './setup.ts';

const responseSchema = z.object({
  status: z.string(),
  incomplete_details: z.object({ reason: z.string() }).nullish(),
  output: z.array(
    z.object({
      type: z.string(),
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
  usage: z.object({ input_tokens: z.int().nonnegative(), output_tokens: z.int().nonnegative() }).nullish(),
});

const moderationSchema = z.object({ results: z.array(z.object({ flagged: z.boolean() })) });

export function openAITransport(apiKey: string, reasoningEffort?: GenerationReasoningEffort): ModelTransport {
  async function post(
    path: 'responses' | 'moderations',
    body: object,
    signal: AbortSignal,
  ): Promise<unknown> {
    const response = await fetch(`https://api.openai.com/v1/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
      signal,
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status >= 400 && response.status < 500 && response.status !== 408) {
        throw new ProviderRejected(response.status);
      }
      throw new Error(`OpenAI ${path} request failed with HTTP ${String(response.status)}`);
    }
    return response.json();
  }

  const send: ModelTransport = async ({ model, messages, signal, maxOutputTokens }) => {
    const effort = reasoningEffort ?? (model === 'gpt-6.1-terra' ? 'low' : undefined);
    const response = responseSchema.parse(
      await post(
        'responses',
        {
          model,
          input: messages,
          text: { format: { type: 'json_object' } },
          max_output_tokens: maxOutputTokens,
          store: false,
          ...(effort && { reasoning: { effort } }),
        },
        signal,
      ),
    );
    const usage = response.usage && {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    };
    const content = response.output.flatMap((item) => (item.type === 'message' ? (item.content ?? []) : []));
    if (response.status === 'incomplete' && response.incomplete_details?.reason === 'max_output_tokens')
      return { finish: 'truncated', ...(usage && { usage }) };
    if (response.status !== 'completed' || content.some(({ type }) => type === 'refusal'))
      return { finish: 'refused', ...(usage && { usage }) };
    return {
      finish: 'complete',
      text: content
        .filter(({ type }) => type === 'output_text')
        .map(({ text }) => text)
        .join(''),
      ...(usage && { usage }),
    };
  };

  const moderator: Moderator = {
    async check(texts, _lang, signal) {
      // Preserve the context of each game, including the explanation of why an example is harmful.
      const sections = new Map<string, string[]>();
      for (const { path, text } of texts) {
        if (!text.trim()) continue;
        const section = /^s[1-4]\./.exec(path)?.[0].slice(0, -1) ?? '';
        const lines = sections.get(section) ?? [];
        lines.push(text);
        sections.set(section, lines);
      }
      const paths = [...sections.keys()];
      const input = [...sections.values()].map((lines) => lines.join('\n'));
      if (!input.length) return [];
      const { results } = moderationSchema.parse(
        await post('moderations', { model: 'omni-moderation-latest', input }, signal),
      );
      if (results.length !== paths.length) throw new Error('OpenAI returned incomplete moderation results');
      return paths.filter((_path, index) => results[index]?.flagged);
    },
  };
  return Object.assign(send, { moderator });
}
