/* תבנית היחידה: המקום היחיד שבו היא כתובה. כל השאר קוראים מכאן:
   הבדיקה (SQU.problems ב־js/shared/units.js), הבקשה מ־Claude (js/pages/create-unit.js),
   המספרים שהמשחקים משתמשים בהם (SQU.LIMITS), והתיעוד (docs/unit-template.md, נוצר ב־npm run generate).

   התבנית כתובה ב־JSON Schema (draft 2020-12), התקן לתיאור של JSON. מה שהתקן לא מתאר, במילות מפתח משלנו:
   x-maxUsed = כמה פריטים מהרשימה המשחק משתמש בהם (מעבר לזה מותר, והמשחק לוקח את הראשונים)
   x-recommended = כמה לבקש מ־Claude ולכתוב ביחידה חדשה
   x-askClaude: false = לא מבקשים מ־Claude: בלי השדה מופיע טקסט כללי מקובץ השלב (otherUnits)
   x-substringOf = טקסט שצריך להופיע בתוך שדה אחר
   readOnly = שדה שהאתר ממלא, לא מי שכותבת את היחידה

   לכל משחק חלק משלו ב־games. רשימת השלבים (Content.stages ב־js/content/he/units.js) קובעת איזה משחק
   נמצא באיזה מקום ביחידה (s1, s2...), ולכן הקובץ הזה נטען אחרי js/content/he/units.js.

   כשמשנים את התבנית: מעלים את VERSION, מוסיפים ל־migrations צעד שממיר יחידה מהגרסה הקודמת,
   עושים את אותו שינוי ב־shared/src/unit (התבנית של הקוד החדש), ומריצים npm run generate ו־npm run check.
   עד שהאתר הישן יוסר, התבנית כתובה בשני המקומות, ו־shared/test/legacy-parity.test.ts נכשל כשהם שונים.

   התיאורים (description) הם התיעוד של התבנית, למפתחות ול־Claude, ולכן הם כתובים כאן ולא ב־locales.
   הכותרות של contains מופיעות למורה בהודעות הבדיקה, ולכן הן מ־locales. */
/* eslint-disable beesafe/no-hardcoded-text -- התיאורים הם תיעוד ולא טקסט שמוצג באתר (ראו למעלה) */
window.UnitTemplate = (() => {
  'use strict';

  const VERSION = 3;

  /* ===== אבני הבניין ===== */
  /* טקסט: מחרוזת שיש בה לפחות תו אחד שאינו רווח */
  const text = (description, more = {}) => ({ type: 'string', pattern: '\\S', description, ...more });
  const notAsked = { 'x-askClaude': false };
  const list = (items, { min, maxUsed, recommended }, description, more = {}) => ({
    type: 'array',
    items,
    ...(min !== undefined && { minItems: min }),
    ...(maxUsed !== undefined && { 'x-maxUsed': maxUsed }),
    ...(recommended !== undefined && { 'x-recommended': recommended }),
    description,
    ...more,
  });
  const object = (properties, required, description, more = {}) => ({
    type: 'object',
    properties,
    required,
    additionalProperties: false,
    description,
    ...more,
  });
  const SCREENS = ['chat', 'group', 'alerts'];
  const screen = {
    enum: SCREENS,
    description: "איפה ההודעה מופיעה: 'chat' צ'אט פרטי, 'group' קבוצה, 'alerts' התראות",
    ...notAsked,
  };
  const lesson = text('המשפט בסוף השלב', notAsked);
  const hints = list(text('רמז'), {}, 'רמזים של QueenB בשלב', notAsked);
  /* פעולה בשלב 4. המשחק חותך את הבועה אחרי 40 תווים (נמדד בטלפון ברוחב 360px) */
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
  /* צד של קלף בשלב 5. הקלף מחזיק בערך 44 תווים בטלפון ברוחב 360px */
  const pairSide = (description) => text(`${description}. מומלץ עד 6 מילים`, { maxLength: 40 });

  /* ===== המשחקים =====
     החלק של כל משחק ביחידה, לפי gameId ברשימת השלבים (Content.stages). description = מה המשחק, בלי מספר השלב */
  const games = {
    evidence: object(
      {
        case: text('כותרת תיק החקירה'),
        intro: text('הסיפור: 1–2 משפטים על דמות שנקלעה לבעיה'),
        clues: list(
          object(
            {
              title: text('שם הראיה'),
              text: text('מה רואים בטלפון'),
              why: text('למה זו ראיה'),
              screen,
              step: text('מילה או שתיים שמתארות את הראיה כשלב בדפוס, לשרשרת בסוף השלב'),
            },
            ['title', 'text', 'why'],
            'ראיה',
          ),
          { min: 4, maxUsed: 6, recommended: 6 },
          'הראיות שמתגלות בטלפון של הדמות',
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
                  title: I18n.t('unitProblems.matching.redFlags'),
                  type: 'object',
                  required: ['flag'],
                  properties: { flag: { const: true } },
                },
                minContains: 3,
              },
              {
                contains: {
                  title: I18n.t('unitProblems.matching.safeMessages'),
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
    memory: object(
      {
        pairs: list(
          object(
            {
              situation: pairSide('מצב'),
              response: pairSide('התגובה הנכונה'),
              lesson: text('משפט קצר שמסכם. מופיע ברשימה כשמוצאים את הזוג'),
              stage: { enum: [1, 2, 3, 4], description: 'מספר השלב שבו למדו את זה' },
            },
            ['situation', 'response'],
            'זוג',
          ),
          { min: 4, maxUsed: 8, recommended: 6 },
          'זוגות של מצב ותגובה. הזוגות 7–8 מופיעים רק במצב אתגר',
        ),
        skills: {
          type: 'array',
          /* תיבה בתעודה מחזיקה בערך 21 תווים */
          items: text('כישור', { maxLength: 20 }),
          minItems: 4,
          maxItems: 4,
          'x-recommended': 4,
          description: 'כישורים לתעודה, בלשון נקבה (מזהה, יודעת...)',
        },
        hints,
      },
      ['pairs'],
      'משחק הזיכרון והתעודה',
    ),
  };

  /* ===== השלבים: המשחק של כל שלב, במקום שלו ביחידה ===== */
  const stageParts = Object.fromEntries(
    Content.stages.map(({ key, gameId }, i) => {
      const game = games[gameId];
      if (!game) throw new Error(`unit-template.js: no game "${gameId}" for stage ${key} (Content.stages)`);
      return [key, { ...game, description: `שלב ${i + 1}, ${game.description}` }];
    }),
  );

  /* ===== היחידה ===== */
  const schema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'יחידת לימוד',
    ...object(
      {
        templateVersion: {
          type: 'integer',
          const: VERSION,
          readOnly: true,
          description: 'גרסת התבנית. SQU.upgrade ממלא אותה כשקוראים את היחידה',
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
          description: 'התוכן המלא כתוב בקובצי השלבים (stage-1.js עד stage-5.js), ובתבנית יש רק s4',
        },
        demo: { type: 'boolean', readOnly: true, description: 'יחידה לדוגמה' },
        mine: { readOnly: true, description: 'יחידה שהמורה יצרה. האתר מוסיף את זה כשהוא קורא אותה' },
        title: text('שם היחידה'),
        summary: text('משפט אחד על היחידה'),
        ...stageParts,
      },
      ['templateVersion', 'lang', 'title', 'summary', ...Object.keys(stageParts)],
      'כל התוכן של יחידה אחת',
    ),
  };

  /* ===== המרה מגרסה קודמת =====
     migrations[n] ממיר יחידה מגרסה n-1 לגרסה n. מקבל עותק ומחזיר אותו. לא זורק שגיאה גם על יחידה שבורה:
     פריט שבור נשאר כמו שהוא, ו־problems מדווח עליו */
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const withoutEmpty = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const eachObject = (items, change) => items.map((item) => (isObject(item) ? change(item) : item));
  /* שם הסימן ביחידה מגרסה 1, שבה לא היה השדה sign. תוכן: כל היחידות מגרסה 1 בעברית */
  const DEFAULT_SIGN = 'סימן אזהרה';

  const migrations = {
    /* 1 → 2 (2026-12-12): שמות שדות אחידים בכל השלבים, squad עבר לתוך s4, ושדות שלא הופיעו במשחק נמחקו.
       יחידה בלי גרסה נחשבת לגרסה 1. יחידות שנשמרו אחרי שהתבנית השתנתה ולפני שהיו גרסאות כבר בצורה החדשה,
       ולכן הצעד הזה משנה רק שדות ישנים שקיימים, ויחידה בצורה החדשה עוברת בו בלי שינוי */
    2(u) {
      if (Array.isArray(u.s1?.clues))
        u.s1.clues = eachObject(u.s1.clues, ({ evidence, where, ...clue }) =>
          withoutEmpty({
            ...clue,
            text: clue.text ?? evidence,
            screen: clue.screen ?? (where === 'notif' ? 'alerts' : where),
          }),
        );
      /* בגרסה 1 לא היה sign, ולכן רק שם דגל אדום מקבל את שם הסימן הכללי.
         ביחידה בצורה החדשה sign חסר נשאר חסר, כדי ש־problems ידווח עליו */
      if (isObject(u.s2) && Array.isArray(u.s2.items)) {
        u.s2.messages ??= eachObject(u.s2.items, (message) =>
          withoutEmpty({ ...message, sign: message.sign ?? (message.flag ? DEFAULT_SIGN : undefined) }),
        );
        delete u.s2.items;
      }
      if (Array.isArray(u.s2?.messages))
        u.s2.messages = eachObject(u.s2.messages, ({ realSender, ...message }) =>
          withoutEmpty({ ...message, realFrom: message.realFrom ?? realSender }),
        );
      if (isObject(u.s3)) {
        if (!u.s3.warnings && Array.isArray(u.s3.rounds))
          u.s3.warnings = eachObject(u.s3.rounds, (round) =>
            withoutEmpty({
              from: round.from,
              app: round.where,
              screen: round.screen,
              text: round.them,
              sign: round.sign ?? DEFAULT_SIGN,
              why: round.why,
              reply: round.good,
            }),
          );
        /* opener ו־bad לא הופיעו במשחק */
        ['rounds', 'opener'].forEach((key) => delete u.s3[key]);
      }
      if (isObject(u.squad) || isObject(u.s4)) {
        const squad = isObject(u.squad) ? u.squad : {},
          s4 = isObject(u.s4) ? { ...u.s4 } : {};
        /* signs, best ו־avoid לא הופיעו במשחק */
        ['signs', 'best', 'avoid'].forEach((key) => delete s4[key]);
        u.s4 = withoutEmpty({
          ...s4,
          friend: s4.friend ?? squad.friendName,
          scenario: s4.scenario ?? squad.scenario,
          helpful: s4.helpful ?? squad.helpful,
          harmful: s4.harmful ?? squad.harmful,
        });
        delete u.squad;
      }
      return u;
    },
    /* 2 → 3 (2026-12-13): כל יחידה כתובה בשפה אחת, בשדה lang. עד גרסה 3 כל היחידות היו בעברית */
    3(u) {
      u.lang ??= 'he';
      return u;
    },
  };

  return { VERSION, schema, games, migrations };
})();
