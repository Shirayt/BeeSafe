/**
 * What the generation service needs of whatever writes the draft. A provider takes a prompt and answers with text, which the
 * service then parses and checks, so a provider is never trusted: its answer is data. The mock provider (mock-provider.ts)
 * is the only one for now; a real one (step 10b) is one more class with this shape and changes nothing else.
 */
import type { GenerateUnitRequest } from '@beesafe/shared';

export interface ProviderMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface GenerationInput {
  /** The instructions that do not change between requests: the format, the catalog, the rules */
  system: string;
  /** The request, and after a failed attempt the previous answer and what was wrong with it */
  messages: ProviderMessage[];
  /** Which attempt this is, from 1 */
  attempt: number;
  /** The request as data. A real provider reads the prompt and ignores this; the deterministic mock has no model, so it reads it */
  request: GenerateUnitRequest;
}

export interface GenerationCallOptions {
  signal: AbortSignal;
  /** The most the answer may have, in tokens: a real provider passes it as its own limit, so one attempt cannot cost without bound */
  maxOutputTokens: number;
  /** A real provider reports what the call used. Without it the service estimates from the characters */
  onUsage?: (usage: { inputTokens: number; outputTokens: number }) => void;
}

export interface GenerationProvider {
  /** A short name for the answer and the logs, such as `mock` */
  readonly name: string;
  /** The model's whole answer as text. Rejects with the signal's reason when the signal aborts */
  complete(input: GenerationInput, options: GenerationCallOptions): Promise<string>;
}
