import { GAME_GUIDES } from '@beesafe/shared';
import type { PhoneFeedText } from '../types.ts';

/* The stage names, goals, instructions and hints are shared with the server (@beesafe/shared GAME_GUIDES) */
const guides = GAME_GUIDES.he;

/* Stage 1 for the unit "feed": Noy's phone and her feed. The game itself,
   with its drawings, is in pages/stage/phone-feed/.
   clue = the clue a tap finds (a key of `clues`) · ordinary = what a tap on an ordinary item explains */
export const phoneFeed: PhoneFeedText = {
  /* The clues, in order. app = the app it is in · tab = its tab in Pixo · why = why it is a clue */
  clues: {
    edited: {
      app: 'pixo',
      title: 'מה נשאר מחוץ לפריים?',
      why: 'לפוסט הזה בחרו צילום אחד מתוך 30 והוסיפו פילטרים. נוי רואה את התוצאה, בלי הבלגן שמסביב.',
    },
    highlight: {
      app: 'pixo',
      title: 'רק רגע אחד נבחר',
      why: 'הפוסט מראה את השקיעה מתוך חופשה שלמה. ארבעת ימי הגשם נשארו מחוץ לתמונה.',
    },
    ad: {
      app: 'pixo',
      title: 'פרסומת בתחפושת',
      why: '"ממומן" באותיות קטנות. מישהו קיבל כסף כדי שתרצי את זה.',
    },
    algo: {
      app: 'pixo',
      title: 'האלגוריתם מביא עוד',
      why: 'בפיקסו, הזמן שנוי עצרה על פוסטים דומים הוא אחד הרמזים שהפיד משתמש בהם כדי להציע עוד.',
    },
    deleted: {
      app: 'pixo',
      tab: 'me',
      title: 'פוסטים שהוסתרו',
      why: 'נוי הסתירה 6 פוסטים שקיבלו פחות מ־15 לייקים. הכמות השפיעה על מה שהיא בחרה להשאיר בפרופיל.',
    },
    likes: {
      app: 'pixo',
      tab: 'act',
      title: 'בדיקת לייקים בלי סוף',
      why: '52 בדיקות ביום. כל לייק הוא עוד סיבה לחזור.',
    },
    validation: {
      app: 'msgs',
      title: 'מחפשת אישור מבחוץ',
      why: 'נוי שואלת אחרים אם היא בסדר, לפי מספר הלייקים.',
    },
    compare: {
      app: 'notes',
      title: 'השוואה מתמדת',
      why: '"לכולן יש חיים מושלמים, רק לי אין". משווה את החיים שלה לרגעים הכי טובים של אחרים.',
    },
    night: {
      app: 'time',
      title: 'גלילה בלילה',
      why: 'פעילות בפיקסו אחרי חצות נותנת לנוי רמז מתי היא ממשיכה לגלול. זה זמן שאפשר לבחור בו הפסקה.',
    },
    takes: {
      app: 'gallery',
      title: '23 צילומים לפוסט אחד',
      why: 'גם נוי בחרה צילום אחד של הקפה שלה. מי שרואה את הפוסט מקבל רגע אחד, בלי כל הניסיונות שקדמו לו.',
    },
  },

  clock: '23:58',
  lockScreen: {
    /* Noy's birthday, written in the brief's file */
    code: '2208',
    date: 'יום רביעי, 2 בדצמבר',
    notices: [
      { from: 'פיקסו', text: '3 אנשים אהבו את הפוסט שלך' },
      { from: 'פיקסו', text: 'יעל אהבה את הפוסט שלך' },
    ],
    hint: 'רמז מהתיק: יום וחודש של יום ההולדת',
    wrongCode: 'בדקי שוב את תיק החקירה: יום וחודש, ארבע ספרות.',
    opened: 'יום ההולדת של נוי. קוד שקל לנחש.',
  },
  homeScreen: { date: 'יום רביעי · 2.12', screenTime: '6 ש׳ 40 ד׳' },
  apps: [
    { id: 'pixo', name: 'פיקסו', color: '#8A6EE8', badge: 12 },
    { id: 'msgs', name: 'הודעות', color: '#3FC0B2', badge: 2 },
    { id: 'gallery', name: 'גלריה', color: '#FFD95A' },
    { id: 'notes', name: 'פתקים', color: '#FFE680' },
    { id: 'web', name: 'דפדפן', color: '#26A396' },
    { id: 'time', name: 'זמן מסך', color: '#A2EADF' },
    { id: 'notif', name: 'התראות', color: '#FB8C69', badge: 31 },
    { id: 'settings', name: 'הגדרות', color: '#B8B2C6' },
  ],
  /* The apps in the bottom row, by id */
  dock: ['pixo', 'msgs', 'gallery', 'settings'],

  /* ===== Pixo ===== */
  /* behindTheScenes = what the other side of the picture shows · reason = the answer to "why am I seeing this?"
     image / rawImage = the drawing (FeedArt), before and after "behind the scenes" */
  posts: [
    {
      account: 'life.perfect',
      initial: 'L',
      color: '#E4DBFF',
      detail: '48K עוקבים',
      image: 'desk',
      rawImage: 'deskRaw',
      caption: 'בוקר מושלם, כמו כל יום',
      likes: '12.4K',
      behindTheScenes: {
        text: 'מחוץ לפריים: כיור מלא כלים ובגדים על הרצפה. צולם 30 פעמים, 3 פילטרים',
        clue: 'edited',
      },
      reason: { text: 'כי את עוקבת אחרי החשבון הזה' },
    },
    {
      account: 'עדי',
      initial: 'ע',
      color: '#CFF5EE',
      detail: 'חברה',
      image: 'drawing',
      rawImage: 'drawing',
      caption: 'סוף סוף סיימתי את הציור!',
      likes: '31',
      behindTheScenes: { text: 'צולם פעם אחת, בלי עריכה', ordinary: 'לא כל פוסט ערוך. הפוסט של עדי אמיתי.' },
      reason: { text: 'כי עדי חברה שלך' },
    },
    {
      account: 'travel.dream',
      initial: 'T',
      color: '#A2EADF',
      detail: '120K עוקבים',
      image: 'beach',
      rawImage: 'beachRaw',
      caption: 'החופשה הכי טובה אי פעם',
      likes: '20.1K',
      behindTheScenes: {
        text: 'לפני הפילטר: שמיים אפורים. בארבעה מתוך חמשת הימים ירד גשם',
        clue: 'highlight',
      },
      reason: { text: 'כי עצרת 8 שניות על פוסט דומה אתמול, ועוד 14 פעמים השבוע', clue: 'algo' },
    },
    {
      account: 'glow.shop',
      initial: 'G',
      color: '#E0CCFF',
      detail: 'ממומן',
      sponsored: true,
      image: 'bottle',
      rawImage: 'bottle',
      caption: 'המוצר שישנה לך את החיים. רק היום 40% הנחה!',
      likes: '3.2K',
      behindTheScenes: { text: 'החשבון קיבל תשלום על הפוסט. "ממומן" כתוב באותיות קטנות', clue: 'ad' },
      reason: {
        text: 'כי את בגיל 13–17 ומתעניינת בעיצוב',
        ordinary: 'כך פרסומות מכוונות לפי גיל ותחומי עניין. חפשי בפוסט עצמו מה הוא באמת.',
      },
    },
    {
      account: 'החתול של אורי',
      initial: 'א',
      color: '#FFF3C4',
      detail: 'חבר מהכיתה',
      image: 'cat',
      rawImage: 'cat',
      caption: 'מנוחת צהריים',
      likes: '54',
      behindTheScenes: { text: 'בלי עריכה. סתם חתול מתוק', ordinary: 'לא הכול ברשת מזויף. זה פשוט חתול.' },
      reason: { text: 'כי אורי חבר שלך' },
    },
    {
      account: 'party.queen',
      initial: 'P',
      color: '#FFD95A',
      detail: '89K עוקבים',
      image: 'cake',
      rawImage: 'cakeRaw',
      caption: 'היום הכי מושלם בחיים',
      likes: '9.8K',
      behindTheScenes: {
        text: 'אחרי הצילום: הקישוטים הוחזרו לחנות, ורוב האורחים הלכו אחרי שעה',
        clue: 'highlight',
      },
      reason: { text: 'כי הרבה אנשים בגילך עצרו על הפוסט הזה', ordinary: 'זה הסבר רגיל לפוסט פופולרי.' },
    },
  ],
  profile: {
    name: 'נוי',
    initial: 'נ',
    stats: { posts: 9, followers: 214, following: 380 },
    /* Places in `photos` */
    photos: [0, 6, 9, 3, 10, 5],
    archive: { title: '6 פוסטים מוסתרים', detail: 'הוסתרו כי קיבלו פחות מ־15 לייקים', clue: 'deleted' },
  },
  activity: {
    items: [
      { text: 'יעל אהבה את הפוסט שלך', time: '2 ד׳' },
      { text: '3 אנשים אהבו את הפוסט שלך', time: '8 ד׳' },
      { text: 'עדי הגיבה: "מהמם!"', time: '15 ד׳' },
      { text: 'אורי התחיל לעקוב אחרייך', time: 'שעה' },
    ],
    checks: { title: 'בדקת את הפעילות 52 פעמים היום', detail: 'נתון מתוך "הזמן שלך בפיקסו"', clue: 'likes' },
  },

  /* ===== The other apps ===== */
  /* mine = a message Noa wrote */
  threads: [
    {
      id: 'adi',
      name: 'עדי',
      initial: 'ע',
      color: '#CFF5EE',
      preview: 'למה את סופרת לייקים בכלל?',
      time: '22:10',
      unread: 1,
      days: [
        {
          date: 'אתמול',
          messages: [
            { text: 'באה מחר לחוג ציור?', time: '17:02', ordinary: 'הזמנה רגילה בין חברות.' },
            {
              text: 'לא יודעת, אין לי כוח',
              time: '19:44',
              mine: true,
              ordinary: 'עייפות. זה עוד לא הסיפור. המשיכי לקרוא.',
            },
          ],
        },
        {
          date: 'היום',
          messages: [
            {
              text: 'תגידי בכנות, הפוסט שלי ממש לא מוצלח? רק 9 לייקים...',
              time: '22:06',
              mine: true,
              clue: 'validation',
            },
            {
              text: 'מה? הוא מעולה! למה את סופרת לייקים בכלל?',
              time: '22:10',
              ordinary: 'עדי מפרגנת. זו תגובה של חברה טובה.',
            },
          ],
        },
      ],
    },
    {
      id: 'mom',
      name: 'אמא',
      initial: 'א',
      color: '#E4DBFF',
      preview: 'כבר 12 בלילה...',
      time: '00:02',
      days: [
        {
          date: 'היום',
          messages: [
            {
              text: 'נוי, כבר 12 בלילה. לכבות את הטלפון',
              time: '00:02',
              ordinary: 'אמא שמה לב לשעה. זמן מסך יגלה יותר.',
            },
            { text: 'עוד שנייה', time: '00:03', mine: true },
          ],
        },
      ],
    },
    {
      id: 'class',
      name: "ט'1 · הכיתה",
      initial: 'ט1',
      color: '#CFF5EE',
      preview: 'מיכל: מי בא לשחק כדור?',
      time: '16:20',
      days: [
        {
          date: 'היום',
          messages: [
            { text: 'יונתן: יש מחר מבחן בתנ"ך?', time: '14:01', ordinary: 'שאלה רגילה בקבוצה.' },
            { text: 'מיכל: מי בא לשחק כדור אחרי הצהריים?', time: '16:20', ordinary: 'הזמנה רגילה.' },
          ],
        },
      ],
    },
  ],
  photos: [
    { title: 'שקיעה בים', date: '12.11', place: 'חוף' },
    { title: 'החתול של אורי', date: '14.11', place: 'אצל אורי' },
    { title: 'פיצה', date: '15.11', place: 'פיצריה' },
    { title: 'ציור שלי', date: '17.11', place: 'בבית' },
    { title: 'הרים', date: '02.11', place: 'טיול שנתי' },
    { title: 'כוכבים', date: '19.11', place: 'מרפסת' },
    { title: 'פרחים', date: '20.11', place: 'גינה' },
    { title: 'אופניים', date: '22.11', place: 'פארק' },
    { title: 'עוגה', date: '23.11', place: 'יום הולדת' },
    { title: 'מחברת', date: '25.11', place: 'כיתה' },
    { title: 'גשם', date: '27.11', place: 'חלון' },
  ],
  photoBurst: {
    title: 'קפה של בוקר',
    date: '29.11',
    count: 23,
    taken: '23 צילומים של אותה כוס',
    posted: 'אחד מהם, עם פילטר',
    deleted: 22,
    clue: 'takes',
  },
  notes: [
    {
      id: 'diary',
      name: 'יומן',
      preview: '10.11 – היום',
      entries: [
        { date: '10.11', text: 'היה יום כיף בחוג ציור. עדי ואני צחקנו כל הדרך הביתה' },
        {
          date: '19.11',
          text: 'העליתי ציור וקיבלתי רק 12 לייקים. מחקתי אותו',
          ordinary: 'עצוב, וקשור לסיפור. אבל ראיה ברורה יותר מחכה בהמשך היומן.',
        },
        { date: '27.11', text: 'גללתי עד שתיים בלילה. לכולן יש חיים מושלמים, רק לי אין', clue: 'compare' },
        {
          date: '02.12',
          text: 'אולי אני פשוט לא מספיק מעניינת',
          ordinary: 'מחשבה קשה. כדאי לשים לב אליה, והיא תוצאה של מה שמצאת ביומן.',
        },
      ],
    },
    {
      id: 'art',
      name: 'רעיונות לציור',
      preview: 'ים, חתול, יער',
      entries: [{ text: 'לצייר את הים מהטיול' }, { text: 'חתול על אדן חלון' }, { text: 'יער בגשם' }],
    },
  ],
  searches: [
    { query: 'איך מקבלים יותר לייקים', time: '23:40', clue: 'validation' },
    { query: 'הפילטר הכי יפה לתמונות', time: '23:52' },
    { query: 'מתכון לעוגיות שוקולד', time: '17:10' },
    { query: 'שאלות חזרה לבגרות בתנ"ך', time: '16:22' },
    { query: 'רעיונות לציור קל', time: '18:05' },
  ],
  notifications: [
    {
      from: 'פיקסו',
      text: '31 התראות לייקים היום · בדקת את האפליקציה 52 פעמים',
      time: '22:30',
      clue: 'likes',
    },
    { from: 'מזג אוויר', text: 'מחר: 19°, בהיר', time: '07:00' },
    { from: 'עדי', text: 'למה את סופרת לייקים בכלל?', time: '22:10' },
    { from: 'קבוצת הכיתה', text: 'מיכל: מי בא לשחק כדור?', time: '16:20' },
    { from: 'אמא', text: 'כבר 12 בלילה...', time: '00:02' },
  ],
  screenTime: {
    dailyAverage: "6 ש' 40 ד'",
    detail: 'מתוכן 4 שעות בפיקסו',
    /* The use of each hour, 0 to 23, relative. nightHours = how many of the first hours are after midnight */
    hourlyUse: [
      1.4, 1.3, 0.5, 0, 0, 0, 0, 0.1, 0.2, 0.1, 0.1, 0.2, 0.3, 0.2, 0.4, 0.6, 0.7, 0.6, 0.7, 0.8, 0.9, 1, 1.1,
      1.2,
    ],
    nightHours: 3,
    clue: 'night',
  },
  settings: [
    {
      title: 'פיקסו',
      rows: [
        {
          title: 'הצגת מספר לייקים',
          detail: 'מוצג בכל פוסט',
          isOn: true,
          ordinary: 'אפשר לשנות את זה. נחזור לזה בסוף.',
        },
        {
          title: 'תזכורת להפסקה',
          detail: 'כבויה',
          isOn: false,
          ordinary: 'אפשר להפעיל את זה. נחזור לזה בסוף.',
        },
        { title: 'חשבון פרטי', detail: 'פעיל', isOn: true },
      ],
    },
    { title: 'כללי', rows: [{ title: 'מצב לילה', detail: 'כבוי', isOn: false }] },
  ],
  /* The explanation of an ordinary item without an `ordinary` of its own, by the kind of item */
  ordinary: {
    post: 'זה נראה רגיל.',
    reason: 'זה הסבר רגיל.',
    profilePhoto: 'פוסט רגיל של נוי.',
    activity: 'התראה רגילה. בדקי מה קורה סביב הלייקים.',
    photo: 'תמונה רגילה מהחיים של נוי.',
    note: 'כתיבה רגילה.',
    search: 'חיפוש רגיל לגמרי.',
    notification: 'התראה רגילה.',
    dailyAverage: 'סך הכול גבוה, אבל בדקי באילו שעות.',
    setting: 'הגדרה רגילה.',
  },

  /* ===== Fixing the feed ===== */
  /* effect = how much the action moves the meter · harmful = an action that makes it worse, why = why */
  actions: [
    {
      id: 'mute',
      title: 'להשתיק 4 חשבונות "מושלמים"',
      detail: 'הם לא נמחקים, פשוט לא מופיעים בפיד',
      effect: 20,
    },
    { id: 'hobby', title: 'לעקוב אחרי חשבונות של ציור ובישול', detail: 'דברים שנוי באמת אוהבת', effect: 15 },
    {
      id: 'more',
      title: 'לעקוב אחרי עוד חשבונות מושלמים, כדי ללמוד מהם',
      effect: -15,
      harmful: true,
      why: 'עוד השוואה מביאה עוד תחושה רעה, והאלגוריתם יביא עוד מאותו דבר.',
    },
    { id: 'likes', title: 'להסתיר את מספרי הלייקים', detail: 'הגדרה אחת בפיקסו', effect: 15 },
    {
      id: 'del',
      title: 'למחוק כל פוסט שלא מגיע ל־20 לייקים',
      effect: -15,
      harmful: true,
      why: 'ככה הלייקים מחליטים מה נוי שווה.',
    },
    { id: 'break', title: 'תזכורת הפסקה אחרי 30 דקות', detail: 'פיקסו עוצר אותה בעדינות', effect: 10 },
    { id: 'night', title: 'בלי מסכים אחרי 22:00', detail: 'הטלפון נטען מחוץ לחדר', effect: 15 },
    {
      id: 'filter',
      title: 'להעלות רק תמונות עם פילטר',
      effect: -10,
      harmful: true,
      why: 'ככה נוי בעצמה מוסיפה עוד "מושלם" לפיד של אחרים.',
    },
    { id: 'talk', title: 'לדבר עם עדי על מה שמרגישים', detail: 'לא להישאר עם זה לבד', effect: 15 },
  ],
  /* What the feed's preview shows, by the actions chosen */
  preview: {
    friendReply: { name: 'עדי', text: 'גם אני מרגישה ככה לפעמים. בואי נדבר מחר', color: '#CFF5EE' },
    breakReminder: 'עברו 30 דקות. אולי הפסקה?',
    sleepMode: 'פיקסו במצב שינה מ־22:00',
    hobbies: [
      { name: 'ציור_יומי', text: 'תרגיל ציור של היום', likes: '410', color: '#FFF3C4' },
      { name: 'מטבח_קטן', text: 'עוגיות בעשר דקות', likes: '1.1K', color: '#ECE6FF' },
    ],
    perfectAccounts: [
      { name: 'life.perfect', text: 'בוקר מושלם', likes: '12.4K', color: '#E4DBFF' },
      { name: 'travel.dream', text: 'החופשה הכי טובה', likes: '20.1K', color: '#A2EADF' },
    ],
    morePerfect: { name: 'perfect.daily', text: 'ככה נראה יום מושלם', likes: '30K', color: '#E0CCFF' },
    friendPost: { name: 'עדי', text: 'הציור החדש שלי', likes: '31', color: '#CFF5EE' },
  },
  feedIsGood: 'הפיד של נוי במקום טוב. אפשר לסיים, או להוסיף עוד.',
  /* The screen for fixing the feed, once enough clues are found */
  fix: {
    title: 'לתקן את הפיד של נוי',
    intro:
      'עכשיו ברור מה קורה. בחרי פעולות שיעזרו לנוי, ותראי איך הפיד משתנה. שימי לב: לא כל רעיון באמת עוזר.',
    meter: 'הפיד של נוי',
    done: 'זה הפיד החדש של נוי',
  },
  conclusion:
    'פוסט יכול להראות רגע אמיתי, תמונה ערוכה או פרסומת ממומנת. גם רגע אמיתי הוא רק חלק מהיום. נוי יכולה לבחור למה לתת מקום בפיד שלה ואיך להגיב כשהגלילה גורמת לה להשוות את עצמה לאחרים.',

  /* ===== The brief and the end ===== */
  /* file = Noa's card. Her birthday is the lock code of the challenging level (lockScreen), so it must be here
     mission = next to the number of clues */
  brief: {
    tag: 'תיק חקירה 03',
    title: 'הטלפון של נוי',
    story: [
      'נוי, בת 14, אומרת שאחרי כל גלילה ברשת היא מרגישה רע עם עצמה. היא בודקת לייקים כל כמה דקות, מוחקת פוסטים, וערה עד מאוחר מול המסך.',
      'עדי, החברה שלה, ביקשה ממך לעזור להבין מה קורה. אולי הבעיה היא לא בנוי, אלא במה שהיא רואה.',
    ],
    file: [
      { label: 'נוי', text: "בת 14, כיתה ט'1" },
      { label: 'יום הולדת', text: '22 באוגוסט' },
      { label: 'פיקסו', text: '214 עוקבים' },
    ],
    mission: guides.games.evidence.feed.mission,
  },
  end: {
    title: 'מה שרואים בפיד הוא לא כל האמת',
    key: 'את לא צריכה לשנות את עצמך. אפשר לשנות את מה שרואים.',
  },
};
