/* What the phone investigation plays for a unit: Noa's phone, written in full in the content, for a rich unit; for a
   unit in the template, the same phone filled with everyday life (`otherUnits.phone`), with the unit's own clues and
   decoys put in its apps and its links as the pairs to find */
import { isRichUnit, LIMITS, phoneIds, type PhoneScreen, type StoredUnit, type Unit } from '@beesafe/shared';
import type {
  CasePair,
  CasePixoNotification,
  CaseVisual,
  PhoneInvestigationText,
} from '../../../content/types.ts';

type Own = Unit['s1'];

/** A clue or a decoy of the unit, where it goes in the phone */
interface Placed {
  id: string;
  /** A clue's key in the pairs; none for a decoy, which goes on the board and links to nothing */
  key?: string;
  text: string;
  screen: PhoneScreen;
  from: string | undefined;
  time: string | undefined;
  day: string;
  picture: CaseVisual | undefined;
}

/* A clue or a decoy without a screen: the first two in the chat, two in the group and the rest in the alerts, as
   stage 1 has placed them since version 2 */
const BY_ORDER: readonly PhoneScreen[] = ['chat', 'chat', 'group', 'group'];
/* The group the unit's group messages go in, in the everyday phone */
const GROUP_THREAD = 'class';
/* The note the unit's lines go in */
const DIARY_NOTE = 'diary';
/* A post of the unit without a picture of its own */
const POST_PICTURE: CaseVisual = 'stars';

/** The pairs of a unit that writes no links: each clue with the next, with the general explanations */
function inOrder(ids: readonly string[], text: PhoneInvestigationText['otherUnits']['inOrder']): CasePair[] {
  return ids.slice(1).map((b, i) => ({ a: ids[i] ?? b, b, answer: text.answer, wrong: text.wrong }));
}

export function caseFor(unit: StoredUnit, content: PhoneInvestigationText): PhoneInvestigationText {
  const own: Own | undefined = isRichUnit(unit) ? undefined : unit.s1;
  if (!own) return content;
  const other = content.otherUnits;
  const { phone } = other;
  const owner = own.owner ?? other.owner;

  const dayOf = (day: string | undefined, i: number) =>
    day ?? other.days[Math.min(i, other.days.length - 1)] ?? '';
  const clues = own.clues.slice(0, LIMITS.clues[1]);
  const decoys = (own.decoys ?? []).slice(0, LIMITS.decoys[1]);
  const clueIds = phoneIds(clues, 'c');
  const placed: Placed[] = [
    ...clues.map((clue, i) => ({
      id: clueIds[i] ?? '',
      key: clueIds[i] ?? '',
      text: clue.text,
      screen: clue.screen ?? BY_ORDER[i] ?? 'alerts',
      from: clue.from,
      time: clue.time,
      day: dayOf(clue.day, i),
      picture: clue.picture,
    })),
    ...phoneIds(decoys, 'd').map((id, i) => {
      const decoy = decoys[i];
      return {
        id,
        text: decoy?.text ?? '',
        screen: decoy?.screen ?? BY_ORDER[i] ?? 'alerts',
        from: decoy?.from,
        time: decoy?.time,
        day: dayOf(decoy?.day, i),
        picture: decoy?.picture,
      };
    }),
  ];
  /* In time order: by day, as the days of `otherUnits` go, and on one of them by the hour. A date of its own (28.11)
     is before them, in the order written */
  const rank = ({ day }: Placed) => other.days.indexOf(day);
  placed.sort((a, b) => rank(a) - rank(b) || (rank(a) < 0 ? 0 : (a.time ?? '').localeCompare(b.time ?? '')));
  const on = (screen: PhoneScreen) => placed.filter((item) => item.screen === screen);
  const keyed = ({ key }: Placed) => (key ? { key } : { collectible: true });

  /* Messages: a private chat for each person who wrote one (the everyday chat of that name, or a new one, before
     the everyday chats), and the group. A message goes on its day in the chat, after the ones before it */
  const threads = new Map(phone.threads.map((thread) => [thread.id, thread]));
  const newChats: string[] = [];
  const touched = new Set<string>();
  const write = (id: string, item: Placed, text: string) => {
    const thread = threads.get(id);
    if (!thread) return;
    const message = { text, time: item.time ?? '', ...keyed(item) };
    const last = thread.days.at(-1);
    const days =
      last?.date === item.day
        ? [...thread.days.slice(0, -1), { ...last, messages: [...last.messages, message] }]
        : [...thread.days, { date: item.day, messages: [message] }];
    threads.set(id, {
      ...thread,
      days,
      preview: text,
      time: item.time ?? item.day,
      unread: (thread.unread ?? 0) + 1,
    });
    touched.add(id);
  };
  for (const item of on('chat')) {
    const from = item.from ?? other.from;
    let id = [...threads.values()].find(({ id, name }) => id !== GROUP_THREAD && name === from)?.id;
    if (id === undefined) {
      id = `chat-${item.id}`;
      threads.set(id, {
        id,
        name: from,
        initial: from.charAt(0),
        color: other.colors[newChats.length % other.colors.length] ?? 'var(--phone-avatar)',
        preview: '',
        time: '',
        days: [],
      });
      newChats.push(id);
    }
    write(id, item, item.text);
  }
  const group = threads.get(GROUP_THREAD);
  if (group && own.groupName) threads.set(GROUP_THREAD, { ...group, name: own.groupName });
  for (const item of on('group'))
    write(GROUP_THREAD, item, item.from ? `${item.from}: ${item.text}` : item.text);

  /* The alerts and the posts are newest first: the unit's, last written first, before the everyday ones */
  const alerts: CasePixoNotification[] = on('alerts')
    .reverse()
    .map((item) => ({
      initial: (item.from ?? item.text).charAt(0),
      ...(item.picture && { visual: item.picture }),
      text: item.text,
      ...(item.from && { detail: item.from }),
      time: item.time ? `${item.day} · ${item.time}` : item.day,
      ...keyed(item),
    }));
  const posts = [
    ...on('social')
      .reverse()
      .map((item, i) => ({
        title: item.text,
        detail: item.day,
        visual: item.picture ?? POST_PICTURE,
        likes: 18 + 7 * i,
        comments: [],
        ...keyed(item),
      })),
    ...phone.instagram.posts,
  ];
  const lines = on('notes').map((item) => ({ date: item.day, text: item.text, ...keyed(item) }));

  const links = own.links?.slice(0, LIMITS.links[1]);
  const pairs: CasePair[] = links
    ? links.map(({ a, b, answer, wrong, hint }) => ({ a, b, answer, wrong, ...(hint && { hint }) }))
    : inOrder(clueIds, other.inOrder);

  return {
    ...phone,
    apps: phone.apps.map((app) =>
      app.id === 'msgs' && touched.size > 0 ? { ...app, badge: (app.badge ?? 0) + touched.size } : app,
    ),
    threads: [...newChats, ...phone.threads.map(({ id }) => id)].flatMap((id) => threads.get(id) ?? []),
    myProfile: { ...phone.myProfile, name: owner, title: owner },
    pixoNotifications: [...alerts, ...phone.pixoNotifications],
    instagram: {
      ...phone.instagram,
      displayName: owner,
      posts,
      counts: { ...phone.instagram.counts, posts: posts.length },
    },
    notes: phone.notes.map((note) =>
      note.id === DIARY_NOTE ? { ...note, entries: [...note.entries, ...lines] } : note,
    ),
    images: content.images,
    pairs,
    hints: { byPair: {}, otherPair: content.hints.otherPair, noPair: content.hints.noPair },
    conclusion: [own.lesson ?? unit.summary],
    brief: {
      tag: other.brief.tag,
      title: own.case,
      messageFrom: other.brief.messageFrom,
      message: [own.intro],
      steps: content.brief.steps,
    },
    end: content.end,
    otherUnits: other,
  };
}
