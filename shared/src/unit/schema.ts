/**
 * The unit template: the one place it is written. Everything else reads it: the check (problems.ts), the
 * numbers the games use (limits.ts), the unit types (unit.generated.ts) and the docs (docs/unit-template.md),
 * both written by `npm run generate`.
 *
 * It is a JSON Schema (draft 2020-12); the keywords of its own are explained in json-schema/schema-node.ts.
 * Each game has its part in `games`, and STAGES (stages.ts) says where in a unit each game's part sits.
 *
 * To change the template: raise VERSION, add a step to migrations.ts that converts a unit from the previous
 * version, then run `npm run generate` and `npm run check`.
 *
 * The descriptions are the template's documentation, for the people who write units, so they are in Hebrew.
 */
import type { SchemaNode } from '../json-schema/schema-node.ts';
import { deepFreeze } from '../records.ts';
import { STAGES, type GameId } from '../stages.ts';
import { PHONE_PICTURES } from './pictures.ts';

export const VERSION = 5;

/** The groups of messages that stage 2 needs at least some of. The client names them for people */
export const MATCHING_GROUPS = ['redFlags', 'safeMessages'] as const;
export type MatchingGroup = (typeof MATCHING_GROUPS)[number];

/* ===== Building blocks ===== */

interface ListLimits {
  min?: number;
  maxUsed?: number;
  recommended?: number;
}

/** A text: a string with at least one character that is not a space */
const text = (description: string, more: SchemaNode = {}): SchemaNode => ({
  type: 'string',
  pattern: '\\S',
  description,
  ...more,
});
const notAsked = { 'x-askClaude': false } as const;
const list = (
  items: SchemaNode,
  { min, maxUsed, recommended }: ListLimits,
  description: string,
  more: SchemaNode = {},
): SchemaNode => ({
  type: 'array',
  items,
  ...(min !== undefined && { minItems: min }),
  ...(maxUsed !== undefined && { 'x-maxUsed': maxUsed }),
  ...(recommended !== undefined && { 'x-recommended': recommended }),
  description,
  ...more,
});
const object = (
  properties: Record<string, SchemaNode>,
  required: string[],
  description: string,
  more: SchemaNode = {},
): SchemaNode => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
  description,
  ...more,
});

export const SCREENS = ['chat', 'group', 'alerts'] as const;
const screen: SchemaNode = {
  enum: SCREENS,
  description: "איפה ההודעה מופיעה: 'chat' צ'אט פרטי, 'group' קבוצה, 'alerts' התראות",
  ...notAsked,
};
const lesson = text('המשפט בסוף השלב', notAsked);
const hints = list(text('רמז'), {}, 'רמזים של QueenB בשלב', notAsked);
/* An action in stage 4. The game cuts its bubble after 40 characters (measured on a 360px phone) */
const action = object(
  {
    text: text('הפעולה, בשם פועל (לשאול, להקשיב). מומלץ עד 25 תווים, כדי שתיכנס בשורה אחת', {
      maxLength: 40,
    }),
    why: text('הסבר קצר'),
  },
  ['text', 'why'],
  'פעולה',
);

/* ===== Stage 1 (s1) =====
   Every unit plays stage 1 in the same phone as the unit "stranger": an everyday phone the game brings, with its
   apps and its ordinary life, and the unit's clues and decoys put in its apps. The player collects items to the
   board, joins two, and picks what links them. How many links win, and the XP, belong to the game, not to the
   content: any LINKS_TO_WIN distinct true links solve the case */

/** Links that solve the investigation: fixed by the game, the same in every unit */
export const LINKS_TO_WIN = 3;
/** Where in the phone a clue or a decoy of stage 1 is. The first three are the screens of stage 3 too */
export const PHONE_SCREENS = [...SCREENS, 'social', 'notes'] as const;
export type PhoneScreen = (typeof PHONE_SCREENS)[number];
/** An ID in stage 1: lowercase English letters and digits, words joined by "-" (phone-problems.ts checks the shape) */
export const PHONE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const phoneId = (description: string): SchemaNode => ({
  type: 'string',
  pattern: '\\S',
  maxLength: 40,
  description: `${description}. אותיות אנגליות קטנות, ספרות ומקפים (street-sign). קבוע: לא משנים אותו בתרגום ולא אחרי שתלמידות התחילו, כי הלוח שנשמר מצביע עליו`,
});
const shortText = (description: string): SchemaNode => text(description, { maxLength: 20 });
/* Where an item of stage 1 is, who wrote it and when: the same for a clue and a decoy */
const inPhone = {
  screen: {
    enum: PHONE_SCREENS,
    description:
      "איפה בטלפון: 'chat' הודעה בצ'אט פרטי עם from, 'group' הודעה בקבוצה, 'alerts' התראה ברשת המשחקים, 'social' פוסט בחשבון האינסטגרם של בעל/ת הטלפון, 'notes' שורה ביומן. בלי screen: שתי הראיות הראשונות בצ'אט, שתיים בקבוצה והשאר בהתראות",
  },
  from: text("מי כתב: איש הקשר בצ'אט, הכותב בקבוצה, השולח בהתראה. בלעדיו בצ'אט: שם כללי"),
  time: shortText('השעה (18:40)'),
  day: shortText('היום או התאריך (שני, אתמול, 28.11). בלעדיו: לפי הסדר, מהשבוע האחרון'),
  picture: {
    enum: PHONE_PICTURES,
    description:
      'תמונה מתוך הרשימה הסגורה (unit/pictures.ts), לפוסט או להתראה: ציור לפי שמו, או תמונה מאושרת לפי הנתיב שלה',
    ...notAsked,
  },
} satisfies Record<string, SchemaNode>;

const decoy = object(
  {
    id: phoneId('המזהה של המסיח. בלעדיו: d0, d1… לפי הסדר'),
    text: text('מה רואים בטלפון'),
    why: text('למה זו לא ראיה, אף שזה נראה חשוד. למורה ולמי שבודקת את התוכן'),
    ...inPhone,
  },
  ['text', 'why'],
  'מסיח: פריט שנראה חשוד אבל אינו ראיה. אפשר לאסוף אותו ללוח, והוא לא מתחבר לשום ראיה',
);

const link = object(
  {
    a: phoneId('ראיה אחת: ה־id שלה ב־clues (או c0, c1… לפי הסדר)'),
    b: phoneId('הראיה השנייה'),
    answer: text(
      'ההסבר הנכון של הקשר. רק מה ששתי הראיות מראות יחד, בלי לקבוע סיבה או כוונה שלא רואים בהן ("ייתכן ש…")',
    ),
    wrong: list(text('הסבר שגוי, שנשמע סביר'), { min: 2 }, 'ההסברים השגויים, שמוצגים יחד עם הנכון', {
      maxItems: 3,
    }),
    hint: text('שאלה מנחה של QueenB כשרק אחת משתי הראיות על הלוח. בלי לגלות איפה השנייה. בלעדיה: שאלה כללית'),
  },
  ['a', 'b', 'answer', 'wrong'],
  'קשר אמיתי בין שתי ראיות',
);

/* ===== The games =====
   Each game's part of a unit, by gameId. description = what the game is, without the stage's number */
export const games = deepFreeze({
  evidence: object(
    {
      case: text('כותרת תיק החקירה'),
      intro: text('הסיפור: 1–2 משפטים על דמות שנקלעה לבעיה, ממי שמבקש/ת לבדוק את הטלפון'),
      owner: text('השם של בעל/ת הטלפון. בלעדיו: שם כללי'),
      groupName: text('שם הקבוצה בהודעות, כשיש ראיה או מסיח בקבוצה. בלעדיו: קבוצת הכיתה'),
      clues: list(
        object(
          {
            id: phoneId('המזהה של הראיה. בלעדיו: c0, c1… לפי הסדר'),
            title: text('שם הראיה'),
            text: text('מה רואים בטלפון'),
            why: text('למה זו ראיה'),
            ...inPhone,
            step: text('מילה או שתיים שמתארות את הראיה כשלב בדפוס, לשרשרת בסוף השלב'),
          },
          ['title', 'text', 'why'],
          'ראיה',
        ),
        { min: 4, maxUsed: 6, recommended: 6 },
        'הראיות שמתגלות בטלפון של הדמות',
      ),
      decoys: list(decoy, { min: 0, maxUsed: 4, recommended: 3 }, 'מסיחים: פריטים שנראים חשודים ואינם ראיות'),
      links: list(
        link,
        { min: LINKS_TO_WIN, maxUsed: 6, recommended: 4 },
        `הקשרים האמיתיים בין הראיות. כל ראיה בקשר אחד לפחות, וכל ${String(LINKS_TO_WIN)} קשרים שונים פותרים את התיק. בלעדיהם: הראיות מחוברות לפי הסדר, עם הסברים כלליים`,
      ),
      lesson: text('המשפט בסוף השלב. בלעדיו מופיע summary', notAsked),
      hints,
    },
    ['case', 'intro', 'clues'],
    'חקירה בטלפון: תיק חקירה על דמות שנקלעה לבעיה',
  ),
  sort: object(
    {
      messages: list(
        object(
          {
            from: text('השולח'),
            text: text('ההודעה, קצרה'),
            flag: { type: 'boolean', description: 'true = דגל אדום, false = הודעה בטוחה' },
            why: text('למה זה דגל אדום, או למה ההודעה בסדר'),
            sign: text('בדגל אדום: שם הסימן, עד 3 מילים. בהודעה בטוחה אין'),
            words: text('בדגל אדום: מילים מדויקות מתוך text שמראות את הסימן. העדשה מאירה אותן'),
            realFrom: text('מי באמת מאחורי החשבון', notAsked),
            hardOnly: {
              type: 'boolean',
              description: 'true = ההודעה מופיעה רק במצב אתגר',
              ...notAsked,
            },
          },
          ['from', 'text', 'flag', 'why'],
          'הודעה',
          {
            if: { required: ['flag'], properties: { flag: { const: true } } },
            then: { required: ['sign'] },
            'x-substringOf': { words: 'text' },
          },
        ),
        { min: 6, maxUsed: 20, recommended: 12 },
        'הודעות קצרות למיון: חצי דגלים אדומים וחצי בטוחות',
        {
          allOf: [
            {
              contains: {
                title: 'redFlags' satisfies MatchingGroup,
                type: 'object',
                required: ['flag'],
                properties: { flag: { const: true } },
              },
              minContains: 3,
            },
            {
              contains: {
                title: 'safeMessages' satisfies MatchingGroup,
                type: 'object',
                required: ['flag'],
                properties: { flag: { const: false } },
              },
              minContains: 3,
            },
          ],
        },
      ),
      lesson,
      hints,
    },
    ['messages'],
    'משחק הפלטפורמה: מיון הודעות לדגל אדום ולבטוחות',
  ),
  'time-machine': object(
    {
      chatName: text("השם בראש הצ'אט הפרטי"),
      groupName: text('שם הקבוצה'),
      warnings: list(
        object(
          {
            from: text('השולח'),
            app: text('באיזו אפליקציה'),
            screen,
            text: text('ההודעה'),
            sign: text('שם הסימן'),
            why: text('למה זה סימן אזהרה'),
            reply: text('מה QueenB עונה או עושה במקום, בגוף ראשון ובלשון נקבה'),
          },
          ['text', 'sign', 'why', 'reply'],
          'הודעה עם סימן אזהרה',
        ),
        { min: 2, maxUsed: 6, recommended: 4 },
        "הודעות עם סימן אזהרה בשבוע של הדמות בטלפון. בלי screen: הראשונה בצ'אט הפרטי, השנייה בקבוצה, השאר בהתראות",
      ),
      tricky: list(
        object(
          {
            from: text('השולח'),
            app: text('באיזו אפליקציה', notAsked),
            screen,
            text: text('ההודעה'),
            why: text('למה היא בסדר'),
          },
          ['text', 'why'],
          'הודעה מטעה',
        ),
        { min: 0, maxUsed: 4, recommended: 2 },
        'הודעות שנשמעות חשודות אבל הן בסדר',
      ),
      story: object(
        {
          plea: text('הבקשה של QueenB מהעתיד'),
          thanks: text('התודה בסוף'),
          afterReplay: text('המשפט אחרי ההרצה החוזרת'),
          captions: {
            type: 'array',
            items: text('כיתוב'),
            minItems: 5,
            maxItems: 5,
            description: 'הכיתובים לתמונה מהעתיד, מהגרוע לטוב',
          },
        },
        [],
        'הסיפור של QueenB',
        notAsked,
      ),
      lesson,
      hints,
    },
    ['warnings'],
    'מכונת הזמן: לעצור סימני אזהרה בזמן',
  ),
  swarm: object(
    {
      friend: text('שם החבר/ה'),
      scenario: text('1–2 משפטים על מה שקרה, ובסוף "מה יעזור לו?" או "מה יעזור לה?"'),
      helpful: list(action, { min: 6, maxUsed: 10, recommended: 7 }, 'פעולות שעוזרות'),
      harmful: list(
        action,
        { min: 4, maxUsed: 8, recommended: 5 },
        'פעולות שלא עוזרות. ה־why אומר מה עדיף לעשות במקום',
      ),
      lesson,
      hints,
    },
    ['friend', 'scenario', 'helpful', 'harmful'],
    'נחיל העזרה: לעזור לחבר/ה',
  ),
} as const satisfies Record<GameId, SchemaNode>);

/* ===== The stages: each stage's game, in its place in the unit ===== */
const stageParts: Record<string, SchemaNode> = Object.fromEntries(
  STAGES.map(({ n, key, gameId }) => {
    const game = games[gameId];
    return [key, { ...game, description: `שלב ${String(n)}, ${game.description ?? ''}` }];
  }),
);

/* ===== The unit ===== */
/* Frozen: validator.ts compiles each schema once, so a change made to it later would be ignored without a word */
export const unitSchema: SchemaNode = deepFreeze({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'יחידת לימוד',
  ...object(
    {
      templateVersion: {
        type: 'integer',
        const: VERSION,
        readOnly: true,
        description: 'גרסת התבנית. הפונקציה upgrade ממלאת אותה כשקוראים את היחידה',
      },
      id: {
        type: 'string',
        readOnly: true,
        description: 'שם קבוע באנגלית. לא משנים אחרי שתלמידות התחילו, כי ההתקדמות נשמרת לפיו',
      },
      n: { type: 'integer', readOnly: true, description: 'מספר היחידה' },
      lang: text(
        'השפה שהיחידה כתובה בה, כתג BCP 47 (למשל he). האתר ממלא אותה: היחידה המוכנה לפי הקובץ שלה, ויחידה חדשה לפי שפת הממשק של המורה',
        { readOnly: true },
      ),
      rich: {
        type: 'boolean',
        readOnly: true,
        description: 'התוכן המלא כתוב בקובצי המשחקים, ובתבנית יש רק s4',
      },
      demo: { type: 'boolean', readOnly: true, description: 'יחידה לדוגמה' },
      mine: { readOnly: true, description: 'יחידה שהמורה יצרה. האתר מוסיף את זה כשהוא קורא אותה' },
      title: text('שם היחידה'),
      summary: text('משפט אחד על היחידה'),
      skills: {
        type: 'array',
        /* A box on the certificate holds about 21 characters */
        items: text('כישור', { maxLength: 20 }),
        minItems: 4,
        maxItems: 4,
        'x-recommended': 4,
        description: 'כישורים לתעודה, בלשון נקבה (מזהה, יודעת...)',
      },
      ...stageParts,
    },
    ['templateVersion', 'lang', 'title', 'summary', ...Object.keys(stageParts)],
    'כל התוכן של יחידה אחת',
  ),
});
