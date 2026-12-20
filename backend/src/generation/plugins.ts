/**
 * The vendors and moderators the server knows (section 20 of docs/phone-catalog.md). Empty until a real provider is
 * chosen: with no entry, GENERATION_PROVIDER can only be `mock`, and any other name turns generation off.
 *
 * Connecting a vendor adds one transport here, which turns the vendor SDK's call into a `ModelTransport` and keeps the key
 * inside it, and one moderator. Nothing else in the server changes.
 */
import type { GenerationPlugins } from './setup.ts';

export const GENERATION_PLUGINS: GenerationPlugins = {
  transports: {},
  moderators: {},
};
