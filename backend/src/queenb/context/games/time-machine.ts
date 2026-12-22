/**
 * Stage 3, the time machine: the chat's and the group's names, QueenB's plea, and the texts of the messages to
 * stop (warnings) mixed with those that only sound alarming (tricky). Which list a text is in is the answer, so
 * only the texts are given, mixed: not their sender, app or screen, which a unit may write on one list only. The
 * sign, why and what QueenB replies are the answer, and the end of the story is told only after the stage
 */
import { LIMITS_V5, type TimeMachine } from '@beesafe/shared';
import type { GameAdapter } from './game-adapter.ts';
import { mixed, present } from './texts.ts';

function visibleMessages(part: TimeMachine): string[] {
  if (part.script?.length) {
    const warnings = new Map(part.warnings.map(({ id, text }) => [id, text]));
    const tricky = new Map(part.tricky?.map(({ id, text }) => [id, text]));
    const messages = part.script.flatMap(({ messages }) => messages);
    const ordinary = messages.flatMap(({ kind, ref, text }) =>
      kind === 'plain' ? (text ? [text] : []) : kind === 'tricky' && ref ? (tricky.get(ref) ?? []) : [],
    );
    if (!ordinary.length) return [];
    const alerts = messages.flatMap(({ kind, ref }) =>
      kind === 'warning' && ref ? (warnings.get(ref) ?? []) : [],
    );
    return mixed(ordinary, alerts);
  }

  const tricky = (part.tricky ?? []).slice(0, LIMITS_V5.tricky.use).map(({ text }) => text);
  if (!tricky.length) return [];
  return mixed(
    tricky,
    part.warnings.slice(0, LIMITS_V5.warnings.use).map(({ text }) => text),
  );
}

export const timeMachine: GameAdapter<'time-machine'> = {
  gameId: 'time-machine',
  page: 'time-machine',
  fields: [
    'chatName',
    'groupName',
    'story.plea',
    'warnings[].text',
    'tricky[].text',
    'script[].messages[].kind',
    'script[].messages[].ref',
    'script[].messages[].text',
    'lesson',
    'hints',
  ],
  instructions: ({ games }) => [games['time-machine'].brief.text],
  visible: (part) => {
    const chatName = present(part.chatName);
    const groupName = present(part.groupName);
    const plea = present(part.story?.plea);
    return {
      gameId: 'time-machine',
      ...(chatName && { chatName }),
      ...(groupName && { groupName }),
      ...(plea && { plea }),
      texts: visibleMessages(part),
    };
  },
  hints: (part) => part.hints,
  lesson: (part) => present(part.lesson),
};
