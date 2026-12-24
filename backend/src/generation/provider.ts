/**
 * What the generation service needs of whatever writes the draft. A provider takes a prompt and answers with text, which the
 * service then parses and checks, so its answer is treated as data.
 */
import type { GenerateUnitRequest } from '@beesafe/shared';

/** A vendor rejection for which another immediate call cannot help. Carries no vendor response text. */
export class ProviderRejected extends Error {
  readonly status: number;

  constructor(status: number) {
    super('The generation provider rejected the request');
    this.status = status;
  }
}

/** The provider hit its output cap before completing its answer. */
export class ProviderTruncated extends Error {
  constructor() {
    super('No complete draft');
  }
}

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
