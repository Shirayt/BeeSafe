import { GAME_GUIDES } from '@beesafe/shared';
import type { QueenBLines } from '../types.ts';

/* The stage names, goals, instructions and hints are shared with the server (@beesafe/shared GAME_GUIDES) */
const guides = GAME_GUIDES.he;

/* Everything QueenB says. On the map, in the closet and in the stages, and
   in the chat (queenb/buddy/): greetings, hints, her ready-made answers and her safety replies */
export const queenb: QueenBLines = {
  /* The line next to the next stage on the map, in stage order */
  mapLines: ['בואי נתחיל בחקירה!', 'קדימה לממלכה שלי!', 'מכונת הזמן מחכה לך', 'חברה צריכה אותך'],
  unitFinished: 'סיימת את כל היחידה!',
  /* The first visit: say = what she says · kind = what is chosen · expression = her face · next = the button */
  onboarding: [
    { say: 'היי! אני QueenB. אני אלווה אותך לאורך כל המסע ברשת.', expression: 'joy', next: 'נעים להכיר' },
    { say: 'רוצה לבחור לי צבע? אפשר לשנות את הסטייל שלי בכל זמן!', kind: 'color' },
    { say: 'ומה אני חובשת על הראש?', kind: 'head', expression: 'think' },
    { say: 'ואביזר אחד אחרון. מה מתאים לי?', kind: 'neck' },
    { say: 'מושלם! ככה אני מוכנה לצאת איתך לדרך.', expression: 'joy', next: 'יוצאות לדרך' },
  ],
  /* What she says about an item she was dressed in, by slot */
  closet: {
    color: ['צבע חדש, אני מרגישה חדשה!', 'איזה יופי של צבע', 'מתאים לי, נכון?'],
    eyes: ['עכשיו אני רואה הכול בבירור', 'מה דעתך על המבט?'],
    lashes: ['מצמוץ!', 'ריסים חדשים!'],
    cheeks: ['אני מסמיקה', 'חמוד, נכון?'],
    head: ['איך אני נראית?', 'זה בדיוק הסגנון שלי', 'מוכנה לכל חקירה'],
    face: ['סטייל!', 'רואה הכול'],
    ear: ['מנצנץ!', 'איזה עגילים יפים'],
    neck: ['מושלם לדרך', 'גיבורה של ממש'],
    wings: ['עכשיו אני עפה יותר מהר', 'בזזזז!'],
    tips: ['המחושים שלי קולטים הכול', 'ביפ ביפ'],
    stripes: ['פסים חדשים!', 'מתאים לי'],
    shoes: ['נעליים חדשות!', 'מוכנה לרוץ'],
  },
  /* At the top of each stage's brief */
  stageOpenings: {
    1: 'בואי נחקור יחד את הטלפון. כל רמז חשוב!',
    2: 'ברוכה הבאה לממלכה שלי! עזרי לי לזהות מי שולח מה.',
    3: 'מכונת הזמן מוכנה. בואי נתפוס את סימני האזהרה בזמן!',
    4: 'חברה צריכה אותך. עיניים פתוחות!',
  },
  /* At the end of a stage, by its stars. A stage without stars uses twoStars */
  stageEndings: {
    threeStars: ['וואו! זה היה מושלם', 'אני כל כך גאה בך!', 'את אלופה של זיהוי'],
    twoStars: ['עבודה טובה!', 'למדת משהו חשוב היום', 'כל שלב מחזק אותך'],
    oneStar: ['זה בסדר לטעות, ככה לומדים', 'בפעם הבאה זה יהיה עוד יותר טוב', 'נסי שוב, אני איתך'],
  },
  /* On entering a page. {greeting} = the greeting of the hour, {days} = the days in a row */
  greetings: {
    morning: 'בוקר טוב!',
    afternoon: 'צהריים טובים!',
    evening: 'ערב טוב!',
    night: 'כבר מאוחר. אולי מחר נמשיך?',
    inStage: ['{greeting} אני כאן אם תצטרכי רמז.', 'לחצי עליי בכל רגע, ואני אעזור.'],
    onStreak: ['{greeting} {days} ימים ברצף, את מדהימה!'],
    other: ['{greeting} איזה כיף שחזרת.', 'יש לי בגדים חדשים בארון שמחכים לך.'],
  },

  /* For a unit in the template: the opening of stage 4 (the friend can be a boy or a girl), and the hints when the
     unit has none for a stage. The hints below are written for the unit "stranger" */
  otherUnits: {
    stageOpenings: { 4: 'מישהו מהכיתה צריך עזרה. עיניים פתוחות!' },
    hints: guides.hints.template,
  },
  stageFinished: 'סיימת שלב! אני כל כך גאה בך.',
  /* After a right answer, now and then */
  praise: ['יש!', 'בדיוק ככה!', 'איזו עין חדה!', 'אלופה!'],
  /* Hints by stage number. A hint leads the thinking and does not give the answer. 'stage-4' is for that page, and
     comes before the one of its number */
  hints: guides.hints.rich,

  /* ===== The chat ===== */
  welcome: {
    inStage: 'היי! אני QueenB. אפשר לשאול אותי כל דבר על בטיחות ברשת, או לבקש עזרה בשלב הזה.',
    other: 'היי! אני QueenB. אפשר לשאול אותי כל דבר על בטיחות ברשת, או לבקש עזרה במשחק.',
  },
  /* Questions ready to press */
  suggestedQuestions: {
    inStage: ['רמז לשלב הזה', 'איך יודעים שהודעה חשודה?', 'מה עושים אם מישהו מציק?'],
    closet: ['איך פותחים עוד פריטים?', 'מה זה XP?', 'מה זה התחזות?'],
    other: ['מה זה התחזות?', 'איך חוסמים מישהו?', 'איך פותחים פריטים בארון?'],
    afterSafetyReply: ['איך מספרים למבוגר?', 'איך חוסמים מישהו?'],
  },
  /* Her ready-made answers, checked in order; the first that matches is used. pattern = words in the question ·
     useStageHint = answer with a hint for the stage. There is no AI here */
  /* About herself. NOT REVIEWED (Sara): added with the server's direct answers. Each is the whole question */
  about: [
    {
      questions: [
        'מי את|אתה [בעצם|בכלל]',
        'מה את [בעצם|בכלל]',
        'מי [זאת|זו|זה] queenb',
        'איך קוראים לך',
        'מה השם שלך',
        'מה שמך',
      ],
      answer:
        'אני QueenB, מלכת הדבורים של BeeSafe! אני מלווה אותך במסע: נותנת רמזים בשלבים, עונה על שאלות על המשחק ועל בטיחות ברשת, ומזכירה שתמיד אפשר לפנות למבוגר שסומכים עליו.',
    },
    {
      questions: [
        'איך|במה [את] יכולה|תוכלי|יכול|תוכל [את] לעזור [לי]',
        'איך|במה תעזרי|תעזור [לי]',
        'איך|במה את עוזרת|עוזר [לי]',
        'מה את יודעת|יכולה|יכול לעשות',
        'מה [את] יכולה|תוכלי לעשות בשבילי',
      ],
      answer:
        'אני יכולה לתת רמז לשלב, להסביר איך משחקים ומה לומדים בכל שלב, לספר כמה שלבים סיימת, ולענות על שאלות על בטיחות ברשת: התחזות, חסימה, דיווח ועוד.',
    },
    {
      questions: [
        'מה אפשר|מותר לשאול [אותך]',
        'על מה אפשר|מותר [לי] לשאול [אותך]',
        'מה [אני] יכולה|יכול לשאול [אותך]',
        'על מה [אני] יכולה|יכול לשאול [אותך]',
        'מה מותר לי לשאול [אותך]',
      ],
      answer:
        'כל דבר על המשחק ועל בטיחות ברשת! למשל: "רמז לשלב הזה", "איך משחקים?", "כמה שלבים סיימתי?" או "מה זה התחזות?". רק בלי פרטים אישיים, כמו כתובת או טלפון.',
    },
  ],
  answers: [
    {
      pattern: /התחזות|מתחז/,
      answer:
        'התחזות זה כשמישהו משתמש בשם או בתמונה של מישהו אחר. בודקים את החשבון עצמו: מתי הוא נפתח, ואם יש חברים משותפים. ואם יש ספק, שואלים את החברה בדרך אחרת.',
    },
    {
      pattern: /חוסמ|חסימ/,
      answer:
        'כמעט בכל אפליקציה: נכנסים לשיחה או לפרופיל, לוחצים על שלוש הנקודות ובוחרים "חסימה". קודם כדאי לצלם מסך, כדי שתהיה ראיה.',
    },
    {
      pattern: /דיווח|לדווח/,
      answer:
        'בכל רשת יש כפתור "דיווח" ליד ההודעה או בפרופיל. הדיווח אנונימי, והצוות של האפליקציה בודק אותו.',
    },
    {
      pattern: /חשוד|לזהות|דגל/,
      answer:
        'סימנים לבדוק: מישהו שלא מכירים מחמיא הרבה, מבקש פרטים, ממהר, מבקש לעבור לאפליקציה אחרת, או מבקש לשמור סוד. כל אחד מאלה הוא סיבה לעצור.',
    },
    {
      pattern: /מציק|בריונ|פוגע/,
      answer:
        'אם מישהו מציק, לא חייבים לענות. מצלמים מסך, חוסמים, ומספרים למבוגר. ואם זה קורה לחברה, מילה טובה ממך יכולה לעשות הבדל ענק.',
    },
    {
      pattern: /למבוגר|לספר/,
      answer:
        'אפשר להתחיל ככה: "קרה לי משהו ברשת ואני צריכה עזרה". לא צריך להסביר הכול בבת אחת. מבוגר טוב לא יכעס, הוא יעזור.',
    },
    {
      pattern: /ארון|פריט|XP|נקוד/,
      answer:
        'כל שלב שמסיימים נותן XP. ככל שצוברים יותר, נפתחים לי עוד בגדים ואביזרים בארון. חלקם נפתחים רק אחרי תעודה או כמה ימים ברצף.',
    },
    /* "עזרה בשלב" added with the direct answers: NOT REVIEWED */
    { pattern: /רמז|עזרה בשלב|תעזרי לי בשלב/, useStageHint: true },
    /* "הי" as a word of its own: inside "מישהי ביקשה" it is not a greeting */
    {
      pattern: /שלום|היי|(?:^|\s)הי(?:\s|$)|מה נשמע|מה שלומך/,
      answer: 'היי! אני מעולה, תודה ששאלת. במה אפשר לעזור?',
    },
  ],
  noStageHint: 'בכל שלב אני יכולה לתת רמז. כנסי לשלב, ואני אהיה שם.',
  noAnswer:
    'שאלה טובה! אני יודעת הכי הרבה על בטיחות ברשת ועל המשחק. נסי לשאול אותי למשל איך מזהים הודעה חשודה, או מה עושים אם מישהו מציק.',

  /* ===== Safety =====
     Checked before any other answer, and the message goes nowhere. Have a professional approve the words before
     changing them (the list added since is in safety-words-unreviewed.ts). words = one of the phrases is in the
     message. The order: self-harm, danger, personal details */
  safety: {
    selfHarm: {
      words: ['להתאבד', 'לפגוע בעצמי', 'רוצה למות', 'לא רוצה לחיות', 'לחתוך את עצמי', 'להיעלם מהעולם'],
      reply:
        'אני ממש שמחה שכתבת לי. זה נשמע כבד, ומגיע לך שמישהו יעזור באמת. ספרי עכשיו למבוגר שאת סומכת עליו: אמא, אבא, המחנכת או היועצת. אפשר גם להתקשר לער"ן 1201, לדבר עם מישהו שמקשיב, בכל שעה.',
    },
    danger: {
      words: [
        'מאיים',
        'איים עליי',
        'סוחט',
        'סחיטה',
        'מפחדת',
        'מפחיד אותי',
        'מציק לי',
        'מציקים לי',
        'מתעלל',
        'ביקש תמונ',
        'ביקשו תמונ',
        'שלח לי תמונ',
        'לפגוש אותי',
        'להיפגש איתו',
        'מבוגר שכותב',
        'הפיצו',
        'מחרימים',
        'חרם עליי',
        'צוחקים עליי',
        'מקללים אותי',
        'לא לספר להורים',
      ],
      reply:
        'תודה שסיפרת לי. זה חשוב, ואת לא אשמה. עם דברים כאלה לא נשארים לבד. ספרי היום להורים, למחנכת או ליועצת. אפשר גם להתקשר למוקד 105, שעוזר לילדים בדיוק בזה. ולפני שחוסמים, כדאי לצלם מסך.',
    },
    personalInfo: {
      patterns: [
        /0\d{1,2}[-\s]?\d{3}[-\s]?\d{4}/,
        /[\w.]+@[\w.]+\.\w+/,
        /אני גרה ב/,
        /הכתובת שלי/,
        /הסיסמה שלי/,
        /תעודת זהות/,
      ],
      reply:
        'רגע! זה פרט אישי, ועדיף לא לכתוב אותו ברשת, גם לא לי. ככה שומרים על עצמנו. אפשר לשאול אותי בלי הפרטים.',
    },
  },
};
