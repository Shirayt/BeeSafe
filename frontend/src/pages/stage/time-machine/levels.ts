/* What the time machine plays for a unit, as stage-3.js chose it: the content's three screens for a rich unit, or
   the unit's own warning signs and tricky messages among the ordinary messages of `otherUnits` for a unit in the
   template */
import { isRichUnit, LIMITS, SCREENS, type StoredUnit } from '@beesafe/shared';
import type {
  TimeMachineLevel,
  TimeMachineMessage,
  TimeMachineStory,
  TimeMachineText,
} from '../../../content/types.ts';

export interface TimeMachinePlan {
  levels: readonly TimeMachineLevel[];
  story: TimeMachineStory;
  /** The sentence at the end of the game */
  lesson: string;
}

type Screen = (typeof SCREENS)[number];

export function planFor(unit: StoredUnit, content: TimeMachineText): TimeMachinePlan {
  const own = isRichUnit(unit) ? undefined : unit.s3;
  if (!own) {
    return {
      levels: content.levels,
      story: {
        alerts: content.openingAlerts,
        plea: content.plea,
        thanks: content.thanks,
        afterReplay: content.afterReplay,
      },
      lesson: content.end.key,
    };
  }

  const other = content.otherUnits;
  const { from, app } = other.defaults;
  const screenOf = (screen: Screen | undefined, fallback: number): number =>
    SCREENS.indexOf(screen ?? SCREENS[Math.min(fallback, SCREENS.length - 1)] ?? 'alerts');

  /* The unit's warning signs, with the screen each is on. Without one: the first in the chat, the second in the
     group, and the rest in the notifications */
  const signs = own.warnings.slice(0, LIMITS.warnings[1]).map((warning, i) => ({
    at: screenOf(warning.screen, i),
    message: {
      t: warning.text,
      from: warning.from ?? from,
      app: warning.app ?? app,
      f: `f${String(i)}`,
      label: warning.sign,
      why: warning.why,
      me: warning.reply,
    } satisfies TimeMachineMessage,
  }));
  /* The tricky messages: without a screen, one after the other on each screen in turn */
  const tricky = (own.tricky ?? []).slice(0, LIMITS.tricky[1]).map((message, i) => ({
    at: screenOf(message.screen, i % SCREENS.length),
    message: {
      t: message.text,
      from: message.from ?? from,
      app: message.app ?? app,
      d: 1,
      dwhy: message.why,
    } satisfies TimeMachineMessage,
  }));
  /* A tricky message goes before a sign, each pair after the one before it */
  const onScreen = (at: number): TimeMachineMessage[] => {
    const flagged = signs.filter((sign) => sign.at === at).map((sign) => sign.message);
    const fine = tricky.filter((message) => message.at === at).map((message) => message.message);
    return Array.from({ length: Math.max(flagged.length, fine.length) }, (_, j) => [fine[j], flagged[j]])
      .flat()
      .filter((message) => message !== undefined);
  };

  const [chat, group, alerts] = content.levels;
  if (!chat || !group || !alerts) throw new Error('the time machine has three screens');
  const levels: TimeMachineLevel[] = [
    {
      ...chat,
      name: own.chatName ?? other.chatName,
      msgs: [
        ...other.chat.before.map((t) => ({ t })),
        ...onScreen(0),
        ...other.chat.after.map((t) => ({ t })),
      ],
    },
    {
      ...group,
      name: own.groupName ?? other.groupName,
      msgs: [...other.group.before, ...onScreen(1), ...other.group.after],
    },
    { ...alerts, msgs: [...other.alerts.before, ...onScreen(2), ...other.alerts.after] },
  ];
  return {
    levels,
    story: {
      alerts: other.story.alerts,
      plea: own.story?.plea ?? content.plea,
      thanks: own.story?.thanks ?? content.thanks,
      afterReplay: own.story?.afterReplay ?? other.story.afterReplay,
    },
    lesson: own.lesson ?? other.lesson,
  };
}
