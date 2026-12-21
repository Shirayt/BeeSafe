/**
 * How each stage's game really works, for QueenB's context: what it is about, what the student sees and can do,
 * and why, as the game's pages in the client implement it (frontend/src/pages/stage/). The guides (GAME_GUIDES)
 * say what the student is told; these say what the model needs to explain the game without inventing it.
 *
 * Written in English for the model, never shown to a student. The words the student sees (the names in the story,
 * the apps, the buttons, the worlds) are quoted in the student's language, as the client's content has them; a test
 * (test/queenb/context/game-facts.test.ts) checks them against it. They hold no answer: not which item, message or
 * bubble is the right one, not a link or its explanation, not the lock code.
 */
import type { GameGuides } from '@beesafe/shared';

/** The page that plays a stage, as the client chooses it (stage-pages.ts) */
export type GamePage = 'phone-rich' | 'phone-feed' | 'phone-template' | 'kingdom' | 'time-machine' | 'swarm';

/** The words of the game in one language: those the student sees on the screen */
interface Terms {
  rich: {
    owner: string;
    requester: string;
    apps: readonly string[];
    board: string;
    add: string;
    guidingQuestion: string;
    cardHint: string;
    check: string;
    imageSearch: string;
    pixo: string;
  };
  feed: {
    owner: string;
    friend: string;
    apps: readonly string[];
    behindTheScenes: string;
    fix: string;
  };
  template: { apps: readonly string[]; board: string };
  kingdom: { worlds: readonly string[]; lens: string; land: string; touch: string; cloud: string };
  timeMachine: { stop: string; send: string; shout: string };
  swarm: { honey: string };
}

const TERMS: Readonly<Record<'he' | 'ar', Terms>> = {
  he: {
    rich: {
      owner: 'נועה',
      requester: 'טליה',
      apps: [
        'הודעות',
        'פיקסו',
        'גלריה',
        'חיפוש תמונה',
        'פתקים',
        'דפדפן',
        'זמן מסך',
        'הגדרות',
        'אינסטגרם',
        'דואר',
        'שיחות',
        'לוח שנה',
      ],
      board: 'לוח החקירה',
      add: 'הוספה ללוח החקירה',
      guidingQuestion: 'שאלה מנחה',
      cardHint: 'רמז: איפה לחפש ראיה קשורה',
      check: 'בדיקת הקשר',
      imageSearch: 'חיפוש תמונה',
      pixo: 'פיקסו',
    },
    feed: {
      owner: 'נוי',
      friend: 'עדי',
      apps: ['פיקסו', 'הודעות', 'גלריה', 'פתקים', 'דפדפן', 'זמן מסך', 'התראות', 'הגדרות'],
      behindTheScenes: 'מאחורי הקלעים',
      fix: 'לתקן את הפיד של נוי',
    },
    template: { apps: ["צ'אט", 'קבוצה', 'התראות'], board: 'לוח ראיות' },
    kingdom: {
      worlds: ['גן הפרחים', 'העיר', 'הכוורת בלילה', 'ענן הבוס'],
      lens: 'עדשת האמת',
      land: 'לנחות מלמעלה',
      touch: 'לגעת מהצד',
      cloud: 'ענן ההודעות',
    },
    timeMachine: { stop: '✋ עצור!', send: '◀◀ לשלוח לעבר', shout: 'עצור!' },
    swarm: { honey: 'דבש' },
  },
  ar: {
    rich: {
      owner: 'ليان',
      requester: 'سارة',
      apps: [
        'الرسائل',
        'Pixo',
        'المعرض',
        'البحث بالصورة',
        'الملاحظات',
        'المتصفح',
        'وقت الشاشة',
        'الإعدادات',
        'Instagram',
        'البريد',
        'المكالمات',
        'التقويم',
      ],
      board: 'لوحة التحقيق',
      add: 'إضافة إلى لوحة التحقيق',
      guidingQuestion: 'سؤال موجِّه',
      cardHint: 'تلميح: أين تبحثين عن دليل مرتبط',
      check: 'فحص الرابط',
      imageSearch: 'البحث بالصورة',
      pixo: 'Pixo',
    },
    feed: {
      owner: 'نور',
      friend: 'ريم',
      apps: ['Pixo', 'الرسائل', 'المعرض', 'الملاحظات', 'المتصفح', 'وقت الشاشة', 'الإشعارات', 'الإعدادات'],
      behindTheScenes: 'خلف الكواليس',
      fix: 'إصلاح موجز نور',
    },
    template: { apps: ['دردشة', 'مجموعة', 'الإشعارات'], board: 'لوحة الأدلة' },
    kingdom: {
      worlds: ['حديقة الزهور', 'المدينة', 'الخلية في الليل', 'سحابة الزعيم'],
      lens: 'عدسة الحقيقة',
      land: 'الهبوط من الأعلى',
      touch: 'اللمس من الجانب',
      cloud: 'سحابة الرسائل',
    },
    timeMachine: { stop: '✋ توقّف!', send: '◀◀ إرسال إلى الماضي', shout: 'توقّف!' },
    swarm: { honey: 'عسل' },
  },
};

export const termsIn = (lang: string): Terms => (lang === 'ar' ? TERMS.ar : TERMS.he);

const quoted = (words: readonly string[]): string => words.map((word) => `"${word}"`).join(', ');

/** One sentence on what each stage's game is, for the map and for the next stage */
export function gameSummary(page: GamePage, guides: GameGuides): string {
  const name = (n: number) => guides.stages[n - 1]?.name ?? '';
  switch (page) {
    case 'phone-rich':
    case 'phone-feed':
    case 'phone-template':
      return `"${name(1)}": investigate the phone of a character in the story (a game phone, not the student's own) and collect evidence of what is wrong`;
    case 'kingdom':
      return `"${name(2)}": a platform game; the bee meets characters with messages and decides which are red flags`;
    case 'time-machine':
      return `"${name(3)}": the week's messages pass on a screen; stop in time on each warning sign and send them to QueenB in the past`;
    case 'swarm':
      return `"${name(4)}": fly with a swarm, collect the actions that help a friend in trouble and avoid those that do not`;
  }
}

/** The facts of a stage's game, in `lang`'s words, `friend` for the swarm */
export function gameFacts(
  page: GamePage,
  lang: string,
  { friend }: { friend?: string | undefined } = {},
): string[] {
  const t = termsIn(lang);
  switch (page) {
    case 'phone-rich': {
      const { owner, requester } = t.rich;
      return [
        `It is a detective game in the phone of ${owner}, a girl in the story. ${requester}, her friend, asks for help: ${owner} met someone online and lately seems troubled, and she agreed that we check her phone.`,
        `The phone and everything in it belong to the story: it is not the student's phone, and nothing on the student's own phone or settings is checked or changed.`,
        `Its apps, opened from the home screen: ${quoted(t.rich.apps)}. They hold ${owner}'s chats, profiles and posts, photos with their details, notes, searches, mail, calls, screen time and settings. "${t.rich.imageSearch}" checks whether a photo appears somewhere else on the internet. In "${t.rich.pixo}", the notifications are behind the bell.`,
        `Why: to understand what the person who wrote to ${owner} learned about her, how he got it, and how he pressures her. That is what the stage teaches: understanding the problem.`,
        `What the student does: opens apps and reads; puts an item that may help on "${t.rich.board}" with its ＋ button ("${t.rich.add}") or by dragging it. Not every item is evidence: some are ordinary life, and some can go on the board but link to nothing.`,
        `On the board: pick two cards; if they are linked, choose the right explanation of four and press "${t.rich.check}". A pair that is not linked, or a wrong explanation, is simply tried again.`,
        `Any 3 links solve the case (there are more to find); each link gives XP, and links found after solving still add XP. The board is saved for the next visit.`,
        `Help in the game: the "${t.rich.guidingQuestion}" button on the board asks a guiding question, and a card's "${t.rich.cardHint}" shows in which app a related item is.`,
      ];
    }
    case 'phone-feed': {
      const { owner, friend: helper, behindTheScenes, fix } = t.feed;
      return [
        `It is a detective game in the phone of ${owner}, a 14-year-old girl in the story. After every scroll she feels bad about herself; ${helper}, her friend, asks for help to understand why. The phone belongs to the story, not to the student.`,
        `Its apps: ${quoted(t.feed.apps)}. In the feed, a post's "${behindTheScenes}" button shows what the picture does not, and a post can say why it is shown.`,
        `What the student does: taps what seems to explain how ${owner} feels; a clue goes up on the board, an ordinary item says why it is ordinary. In the easy level the phone is open and there is a hint button; in the hard level the phone is locked first (the code is a detail in the case file) and there are no hints.`,
        `With enough clues (6 in the easy level, 8 in the hard one), "${fix}" opens: choose actions and watch her feed change; not every idea really helps. The end gives stars.`,
        `Why: to see that a feed can make someone feel bad, and that it can be changed.`,
      ];
    }
    case 'phone-template':
      return [
        `It is a detective game in the phone of a character in the story (the STORY lines say whose and what happened). The phone belongs to the story, not to the student.`,
        `It has three apps: ${quoted(t.template.apps)}. Clues hide among ordinary messages.`,
        `What the student does: taps a message that seems suspicious. A clue goes up on "${t.template.board}" with why it is suspicious; an ordinary message says why it looks fine.`,
        `Easy level: a hint button lights up where the next clue is, and a wrong tap costs nothing. Hard level: no hints, and a wrong tap costs 5 XP.`,
        `When every clue is found, the end shows the pattern they make together. Why: to understand the problem from small signs.`,
      ];
    case 'kingdom': {
      const { worlds, lens, land, touch, cloud } = t.kingdom;
      return [
        `A platform game: the student moves QueenB's bee through 4 worlds in order: ${quoted(worlds)}. On the way, characters bring messages.`,
        `For each message: "${land}" (land on the character from above) to block a red flag, or "${touch}" (touch it from the side) to accept a safe message. A wrong decision costs a heart; a honey jar gives one back.`,
        `"${lens}": a circle on the screen that sweeps across once when a world starts, then stays where the mouse or a finger puts it. When it touches the message bubble of the nearest character, it marks the words that are warning signs and names the signs it found; if it finds none it says so, and that does not prove the message is safe. For some messages it also shows, under the sender, who is really behind the account, with the name shown crossed out when the account pretends to be someone else. A button (or the L key) turns it on and off.`,
        `In "${worlds[1] ?? ''}" some accounts pretend to be someone known, so a familiar name is not enough. In "${worlds[2] ?? ''}" it is dark: a message is read only under the lens, which is bigger and follows the bee until moved, and glowing mushrooms bounce high.`,
        `A world's hive opens after 7 decisions. In "${worlds[3] ?? ''}", "${cloud}" rains messages from all the worlds: a right decision weakens it, a mistake makes it stronger, and later it also strikes lightning, marked by a yellow circle on the ground.`,
        `Controls: arrows or A/D to move, space or the up arrow to jump, hold the jump to glide; on a phone, buttons under the screen. Easy level: 3 hearts, characters stop to talk. Hard level: 2 hearts, they keep moving, and some cases are grey.`,
        `Why: only the message decides, not how the sender looks. That is what the stage teaches: ways of identifying.`,
      ];
    }
    case 'time-machine': {
      const { stop, send, shout } = t.timeMachine;
      return [
        `In the story, QueenB (you) from a month in the future asks for help: this week she got many messages, and warning signs hid among the ordinary ones.`,
        `A screen shows the week's messages one after another, day by day: a private chat, a group, then notifications from several apps.`,
        `What the student does: presses "${stop}" in time when a warning sign appears, or shouts "${shout}" if the microphone is on (optional). Stopping on an ordinary message only lowers the stars a little; a missed sign is shown again, slower, at the end of the day.`,
        `At the end, turn the time dial back ("${send}"): the signs reach QueenB of the past, and the new past shows her noticing them and answering differently.`,
        `Why: to notice a sign in time, even among many messages, and act. That is what the stage teaches: coping.`,
      ];
    }
    case 'swarm': {
      const who = friend ? `${friend}, a friend in trouble` : 'a friend in trouble';
      return [
        `QueenB flies with a swarm to help ${who}. Speech bubbles float by, each with an action; all look alike, so the student reads first.`,
        `Touching a bubble that helps brings more bees to the swarm. A bubble that does not help: get close and shoot honey at it ("${t.swarm.honey}" button or space); touching it makes bees leave. A frame marks the nearest bubble.`,
        `Controls: mouse or finger steer QueenB, keyboard arrows or WASD, P to pause. Easy level: slow bubbles, fewer unhelpful ones, 80 seconds. Hard level: fast bubbles, more unhelpful ones, 60 seconds.`,
        `When the time is over, QueenB flies to the friend with the swarm: the bigger it is, the stronger the circle around them. The end rates it with honey jars.`,
        `Why: helping is teamwork, and those around someone in trouble can help. That is what the stage teaches: the role of the people around.`,
      ];
    }
  }
}
