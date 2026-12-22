/**
 * Stage 1, the phone investigation. Only the opening story and instructions reach the chat. Which phone items
 * are clues, where they are and how they connect are deliberately left out.
 */
import type { GameAdapter } from './game-adapter.ts';
import { clip, present } from './texts.ts';

export const evidence: GameAdapter<'evidence'> = {
  gameId: 'evidence',
  fields: ['brief.title', 'brief.text', 'brief.steps', 'lesson', 'hints'],
  page: 'phone',
  instructions: ({ games: { evidence: guide } }, part) => [...(part.brief.steps ?? guide.steps)],
  visible: (part) => ({ gameId: 'evidence', case: clip(part.brief.title), intro: clip(part.brief.text) }),
  hints: (part) => part.hints,
  lesson: (part) => present(part.lesson),
};
