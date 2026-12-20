/**
 * Which provider writes the drafts, from the settings (docs/phone-catalog.md, section 20, B4). The mock unless the
 * settings name a model provider, and then only when everything it needs is there: a transport for the vendor, a key, a
 * model and a moderator. When anything is missing, generation is off: the server still starts and serves everything else,
 * and POST /api/units/generate answers 503 `generation_unavailable`. A half-configured model is never used.
 *
 * Vendors and moderators are registered in `plugins.ts`, so connecting a real one adds an entry there and changes nothing
 * here. The key goes to the vendor's transport only: it is never logged and never part of what this returns to log.
 */
import { AppError } from '../errors/app-error.ts';
import type { GenerateUnitResponse, GenerateUnitRequest } from '@beesafe/shared';
import { MockGenerationProvider } from './mock-provider.ts';
import { ModelProvider, type ModelTransport } from './model-provider.ts';
import type { Moderator } from './policy.ts';
import type { GenerationProvider } from './provider.ts';

/** The settings that choose the provider (config/env.ts) */
export interface GenerationSettings {
  /** `mock`, or the name of a registered vendor */
  GENERATION_PROVIDER: string;
  GENERATION_MODEL?: string | undefined;
  GENERATION_API_KEY?: string | undefined;
  /** The name of a registered moderator */
  GENERATION_MODERATOR?: string | undefined;
}

/** What a moderator may need: the same vendor, key and model, for a second model call */
export interface ModeratorContext {
  transport: ModelTransport;
  model: string;
}

export interface GenerationPlugins {
  /** A vendor's transport, by the name GENERATION_PROVIDER gives it. It gets the key, and keeps it */
  transports: Readonly<Record<string, (apiKey: string) => ModelTransport>>;
  /** A moderator, by the name GENERATION_MODERATOR gives it */
  moderators: Readonly<Record<string, (context: ModeratorContext) => Moderator>>;
}

/** Why generation is off: codes, for the log and for the answer's details */
export type GenerationOffReason =
  'unknown_provider' | 'missing_api_key' | 'missing_model' | 'missing_moderator' | 'unknown_moderator';

export type GenerationSetup =
  | { kind: 'mock'; provider: GenerationProvider }
  | {
      kind: 'model';
      provider: ModelProvider;
      moderator: Moderator;
      vendor: string;
      model: string;
      moderatorName: string;
    }
  | { kind: 'off'; reason: GenerationOffReason; vendor: string };

export function resolveGeneration(settings: GenerationSettings, plugins: GenerationPlugins): GenerationSetup {
  const vendor = settings.GENERATION_PROVIDER;
  if (vendor === 'mock') return { kind: 'mock', provider: new MockGenerationProvider() };
  const off = (reason: GenerationOffReason): GenerationSetup => ({ kind: 'off', reason, vendor });
  const transportOf = Object.hasOwn(plugins.transports, vendor) ? plugins.transports[vendor] : undefined;
  if (!transportOf) return off('unknown_provider');
  const apiKey = settings.GENERATION_API_KEY?.trim();
  if (!apiKey) return off('missing_api_key');
  const model = settings.GENERATION_MODEL?.trim();
  if (!model) return off('missing_model');
  const moderatorName = settings.GENERATION_MODERATOR?.trim();
  if (!moderatorName) return off('missing_moderator');
  const moderatorOf = Object.hasOwn(plugins.moderators, moderatorName)
    ? plugins.moderators[moderatorName]
    : undefined;
  if (!moderatorOf) return off('unknown_moderator');
  const transport = transportOf(apiKey);
  return {
    kind: 'model',
    provider: new ModelProvider(model, transport),
    moderator: moderatorOf({ transport, model }),
    vendor,
    model,
    moderatorName,
  };
}

/** What the log says about the setup: never the key */
export function describeGeneration(setup: GenerationSetup): string {
  switch (setup.kind) {
    case 'mock':
      return 'Generation: the mock provider (no model, no key)';
    case 'model':
      return `Generation: ${setup.vendor}, model ${setup.model}, moderator ${setup.moderatorName}`;
    case 'off':
      return `Generation is off (${setup.reason}) for GENERATION_PROVIDER=${setup.vendor}: POST /api/units/generate answers 503`;
  }
}

/** What the controller needs of a generation service */
export interface DraftWriter {
  generate(teacherId: string, request: GenerateUnitRequest): Promise<GenerateUnitResponse>;
}

/** Generation when it is off: every request is refused, and nothing is called */
export class UnavailableGeneration implements DraftWriter {
  readonly #reason: GenerationOffReason;
  constructor(reason: GenerationOffReason) {
    this.#reason = reason;
  }
  generate(): Promise<GenerateUnitResponse> {
    return Promise.reject(
      new AppError(503, 'generation_unavailable', 'Unit generation is not available on this server', {
        details: { reason: this.#reason },
      }),
    );
  }
}
