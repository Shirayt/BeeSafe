import { GAME_GUIDES } from '@beesafe/shared';
import type { StageText } from '../types.ts';

/* The stage names, goals, instructions and hints are shared with the server (@beesafe/shared GAME_GUIDES) */
const guides = GAME_GUIDES.ar;

/* The stages, in order, as people see them (in Arabic) */
export const stages: readonly StageText[] = guides.stages;
