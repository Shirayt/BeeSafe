/**
 * The vendors and moderators the server can use. The mock remains the default.
 */
import { openAITransport } from './openai.ts';
import type { GenerationPlugins } from './setup.ts';

export const GENERATION_PLUGINS: GenerationPlugins = {
  transports: { openai: openAITransport },
  moderators: { 'openai-omni': ({ transport }) => transport.moderator },
};
