import type { GenerationProvider, GenerationInput, GenerationCallOptions } from './provider.ts';

/** Bind a vendor SDK on the server. Credentials belong to the SDK client alone. */
export type ModelTransport = (call: {
  model: string;
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  format: 'json';
  signal: AbortSignal;
  maxOutputTokens: number;
}) => Promise<{
  finish: 'complete' | 'truncated' | 'refused';
  text?: string;
  usage?: { inputTokens: number; outputTokens: number };
}>;

export class ModelProvider implements GenerationProvider {
  readonly name = 'model';
  readonly #model: string;
  readonly #send: ModelTransport;
  constructor(model: string, send: ModelTransport) {
    if (!model.trim()) throw new Error('Missing generation model');
    this.#model = model;
    this.#send = send;
  }
  async complete(
    { system, messages }: GenerationInput,
    { signal, maxOutputTokens, onUsage }: GenerationCallOptions,
  ): Promise<string> {
    signal.throwIfAborted();
    const result = await this.#send({
      model: this.#model,
      format: 'json',
      signal,
      maxOutputTokens,
      messages: [
        { role: 'system', content: system },
        ...messages.map(({ role, text }) => ({ role, content: text })),
      ],
    });
    signal.throwIfAborted();
    if (result.usage) {
      const { inputTokens, outputTokens } = result.usage;
      if (![inputTokens, outputTokens].every((n) => Number.isSafeInteger(n) && n >= 0))
        throw new Error('Invalid token counts');
      onUsage?.({ inputTokens, outputTokens });
    }
    if (result.finish !== 'complete' || !result.text?.trim()) throw new Error('No complete draft');
    return result.text;
  }
}
