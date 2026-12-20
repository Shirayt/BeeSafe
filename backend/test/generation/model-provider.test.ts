import { it, expect, vi } from 'vitest';
import { ModelProvider, type ModelTransport } from '../../src/generation/model-provider.ts';
import { UnitGenerationService } from '../../src/services/unit-generation.service.ts';
import type { GenerationInput } from '../../src/generation/provider.ts';
const input: GenerationInput = {
  system: 'format',
  messages: [{ role: 'user', text: 'draft' }],
  attempt: 1,
  request: { topic: 'private', lang: 'he', ageGroup: '10-12' },
};
const options = { signal: new AbortController().signal, maxOutputTokens: 128 };
it('passes the prompt and limits without the raw request, and reports usage', async () => {
  const usage = { inputTokens: 10, outputTokens: 20 };
  const send = vi.fn<ModelTransport>().mockResolvedValue({ finish: 'complete', text: '{}', usage });
  const provider = new ModelProvider('candidate', send);
  const onUsage = vi.fn();
  expect(await provider.complete(input, { ...options, onUsage })).toBe('{}');
  expect(onUsage).toHaveBeenCalledWith(usage);
  expect(send).toHaveBeenCalledWith({
    ...options,
    model: 'candidate',
    format: 'json',
    messages: [
      { role: 'system', content: 'format' },
      { role: 'user', content: 'draft' },
    ],
  });
  expect(() => new UnitGenerationService({ provider })).toThrow(/moderator/);
});
it.each(['refused', 'truncated'] as const)('rejects %s answers', async (finish) => {
  const provider = new ModelProvider('candidate', () => Promise.resolve({ finish, text: '{}' }));
  await expect(provider.complete(input, options)).rejects.toThrow('No complete draft');
});
it('does not start a cancelled request', async () => {
  const send = vi.fn<ModelTransport>();
  await expect(
    new ModelProvider('candidate', send).complete(input, { ...options, signal: AbortSignal.abort() }),
  ).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
});
