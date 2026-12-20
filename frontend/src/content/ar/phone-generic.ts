import { GAME_GUIDES } from '@beesafe/shared';
import type { PhoneGenericText } from '../types.ts';

/* The stage names, goals, instructions and hints are shared with the server (@beesafe/shared GAME_GUIDES) */
const guides = GAME_GUIDES.ar;

/* The texts of stage 1 for a unit in the template, in Arabic. The clues come from the unit's s1 */
export const phoneGeneric: PhoneGenericText = {
  brief: { tag: 'ملف تحقيق 01' },
  otherUnits: {
    instructions: guides.games.evidence.template.instructions,
    mission: guides.games.evidence.template.mission,
    endingTitle: 'هذا هو النمط',
    endingText: 'كل دليل وحده يبدو صغيرًا. عندما نربط بينها، نرى الصورة كاملة:',
  },
};
