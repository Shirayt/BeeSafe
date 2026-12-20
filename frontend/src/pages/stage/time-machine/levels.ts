import {
  PICTURES,
  type PictureId,
  type TimeMachine,
  LIMITS_V5,
  SCREENS,
  type StoredUnit,
} from '@beesafe/shared';
import type {
  CaseVisual,
  TimeMachineLevel,
  TimeMachineMessage,
  TimeMachineStory,
  TimeMachineText,
} from '../../../content/types.ts';

export interface TimeMachinePlan {
  levels: readonly TimeMachineLevel[];
  story: TimeMachineStory;
  captions: readonly string[];
  /** The sentence at the end of the game */
  lesson: string;
}

type Screen = (typeof SCREENS)[number];

function visual(id: PictureId): CaseVisual {
  return PICTURES[id].source;
}

function scriptedLevels(own: TimeMachine, content: TimeMachineText): TimeMachineLevel[] {
  return (own.script ?? []).map((screen) => {
    const base = content.levels[SCREENS.indexOf(screen.screen)];
    if (!base) throw new Error('Unknown Time Machine screen');
    const { type, title, min, dwell, sub } = base;
    const fallback =
      screen.screen === 'chat'
        ? (own.chatName ?? content.otherUnits.chatName)
        : screen.screen === 'group'
          ? (own.groupName ?? content.otherUnits.groupName)
          : base.name;
    const msgs = screen.messages.map((line): TimeMachineMessage => {
      const warning = line.kind === 'warning' ? own.warnings.find((w) => w.id === line.ref) : undefined;
      const tricky = line.kind === 'tricky' ? own.tricky?.find((w) => w.id === line.ref) : undefined;
      const entry = warning ?? tricky;
      const from = line.from ?? entry?.from;
      const app = line.app ?? entry?.app;
      const t = entry?.text ?? line.text;
      if (!t) throw new Error('Unresolved Time Machine message');
      const common = {
        t,
        ...(from && { from }),
        ...(app && { app }),
        ...(line.picture && { img: visual(line.picture) }),
      };
      if (warning)
        return { ...common, f: warning.id, label: warning.sign, why: warning.why, me: warning.reply };
      if (tricky) return { ...common, d: 1, dwhy: tricky.why };
      return common;
    });
    return {
      type,
      title,
      min,
      dwell,
      day: screen.day,
      name: screen.name ?? fallback,
      sub: screen.sub ?? sub,
      ...(screen.picture && { avatar: visual(screen.picture) }),
      msgs,
    };
  });
}

export function planFor(unit: StoredUnit, content: TimeMachineText, sidecar?: TimeMachine): TimeMachinePlan {
  const own = sidecar ?? ('s3' in unit ? unit.s3 : undefined);
  if (!own) throw new Error('Missing Time Machine stage');
  return buildTimeMachinePlan(own, content);
}

export function buildTimeMachinePlan(
  own: TimeMachine | Extract<StoredUnit, { s3: unknown }>['s3'],
  content: TimeMachineText,
): TimeMachinePlan {
  const other = content.otherUnits;
  const story = {
    alerts: (own.story && 'alerts' in own.story ? own.story.alerts : undefined) ?? other.story.alerts,
    plea: own.story?.plea ?? content.plea,
    thanks: own.story?.thanks ?? content.thanks,
    afterReplay: own.story?.afterReplay ?? other.story.afterReplay,
  };
  const ending = {
    story,
    captions: own.story?.captions ?? other.story.captions,
    lesson: own.lesson ?? other.lesson,
  };
  if ('script' in own && own.script.length) return { levels: scriptedLevels(own, content), ...ending };
  const { from, app } = other.defaults;
  const screenOf = (screen: Screen | undefined, fallback: number): number =>
    SCREENS.indexOf(screen ?? SCREENS[Math.min(fallback, SCREENS.length - 1)] ?? 'alerts');

  /* The unit's warning signs, with the screen each is on. Without one: the first in the chat, the second in the
     group, and the rest in the notifications */
  const signs = own.warnings.slice(0, LIMITS_V5.warnings.use).map((warning, i) => ({
    at: screenOf(warning.screen, i),
    message: {
      t: warning.text,
      from: warning.from ?? from,
      app: warning.app ?? app,
      f: 'id' in warning && typeof warning.id === 'string' ? warning.id : `f${String(i)}`,
      label: warning.sign,
      why: warning.why,
      me: warning.reply,
    } satisfies TimeMachineMessage,
  }));
  /* The tricky messages: without a screen, one after the other on each screen in turn */
  const tricky = (own.tricky ?? []).slice(0, LIMITS_V5.tricky.use).map((message, i) => ({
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
  return { levels, ...ending };
}
