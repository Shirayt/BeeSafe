import type { PhoneInvestigationText } from '../types.ts';

/* Stage 1 for the unit "stranger": everything written in Noa's phone, the links
   that can be found, and the witnesses. The game itself, with its drawings and icons, is in pages/stage/phone-investigation/.
   key = an item that is part of one of the links in pairs; an item without a key is an ordinary part of Noa's life.
   visual / art = the name of a drawing (art.tsx), an image file of images, or 'dani' for Dani's photo */
export const phoneInvestigation: PhoneInvestigationText = {
  clock: '21:47',
  lockScreen: {
    code: '1403' /* Noa's birthday, written in the brief */,
    date: 'יום שלישי, 1 בדצמבר',
    notices: [
      { from: 'דני', text: 'את ערה?' },
      { from: 'דני', text: 'למה את לא עונה?' },
    ],
    hint: 'רמז מהתיק: יום וחודש של יום ההולדת',
    wrongCode: 'בדקי שוב את תיק החקירה: יום וחודש, ארבע ספרות.',
    opened: 'יום ההולדת של נועה. רוב בני הנוער בוחרים קוד שקל לנחש, וגם זה משהו ללמוד ממנו.',
  },
  homeScreen: { date: 'יום שלישי · 1.12', temperature: '18°', weather: 'מעונן חלקית' },

  /* ===== The apps ===== */
  apps: [
    { id: 'msgs', name: 'הודעות', color: '#3FC0B2', badge: 3 },
    { id: 'game', name: 'כוכבים', color: '#7354D1', badge: 1 },
    { id: 'pixo', name: 'פיקסו', color: '#8A6EE8' },
    { id: 'gallery', name: 'גלריה', color: '#FFD95A' },
    { id: 'search', name: 'חיפוש תמונה', color: '#fff' },
    { id: 'notes', name: 'פתקים', color: '#FFE680' },
    { id: 'web', name: 'דפדפן', color: '#26A396' },
    { id: 'time', name: 'זמן מסך', color: '#A2EADF' },
    { id: 'notif', name: 'התראות', color: '#FB8C69', badge: 9 },
    { id: 'settings', name: 'הגדרות', color: '#B8B2C6' },
    { id: 'instagram', name: 'אינסטגרם', color: '#7354D1' },
    { id: 'mail', name: 'דואר', color: '#A2EADF' },
    { id: 'calls', name: 'שיחות', color: '#3FC0B2' },
  ],
  /* The apps in the dock, by id */
  dock: ['msgs', 'gallery', 'web', 'settings'],

  /* Messages. mine = Noa wrote it */
  threads: [
    {
      id: 'dani',
      name: 'דני',
      initial: 'ד',
      color: 'var(--avatar)',
      photo: 'dani',
      status: 'מחובר עכשיו',
      preview: 'למה את לא עונה?',
      time: '21:40',
      unread: 3,
      days: [
        {
          date: '16.11',
          messages: [
            { text: 'היי! ראיתי אותך בשרת, את משחקת ממש טוב', time: '19:02' },
            { text: 'תודה! גם אתה לא רע', time: '19:05', mine: true },
          ],
        },
        {
          date: '18.11',
          messages: [
            {
              text: 'את נשמעת הרבה יותר בוגרת מכל מי שאני מכיר. אף אחד לא מבין אותך כמוני',
              time: '23:48',
              key: 'flatter',
            },
          ],
        },
        {
          date: '20.11',
          messages: [
            { text: 'ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!', time: '18:00', key: 'birthdayMsg' },
            { text: 'איך היה אימון הכדורסל?', time: '18:05', key: 'sportMsg' },
          ],
        },
        {
          date: '21.11',
          messages: [
            { text: 'באיזה בית ספר את? ובאיזו שעה את חוזרת בדרך כלל?', time: '20:13', key: 'info' },
            { text: 'למה אתה שואל?', time: '20:20', mine: true },
            { text: 'סתם, מתעניין בך. איזה שיר את שומעת עכשיו?', time: '20:21' },
          ],
        },
        { date: '22.11', messages: [{ text: 'הודעה זו נמחקה', time: '19:42', key: 'deleted' }] },
        {
          date: '25.11',
          messages: [
            { text: 'אחרי כל מה שעשיתי בשבילך, חשבתי שאת סומכת עליי.', time: '20:15', key: 'guilt' },
          ],
        },
        {
          date: '26.11',
          messages: [
            { text: 'רק אל תספרי לאף אחד עלינו. ההורים שלך לא יבינו', time: '00:37', key: 'secret' },
          ],
        },
        {
          date: '29.11',
          messages: [
            { text: 'בואי נעבור לאפליקציה אחרת, שם ההודעות נמחקות לבד', time: '21:44', key: 'move' },
            { text: 'אני אחשוב על זה', time: '21:46', mine: true },
          ],
        },
        {
          date: '30.11',
          messages: [
            { text: '?', time: '21:31' },
            { text: 'את ערה?', time: '21:35' },
            { text: 'למה את לא עונה?', time: '21:40', key: 'pressure' },
          ],
        },
      ],
    },
    {
      id: 'talia',
      name: 'טליה',
      initial: 'ט',
      color: '#FFD95A',
      preview: 'אני חושבת שמשהו לא בסדר. אני צריכה את העזרה שלך.',
      time: '01.12',
      unread: 1,
      days: [
        {
          date: '24.11',
          messages: [
            { text: 'מחר הולכות לגלידה אחרי בית ספר?', time: '16:02' },
            { text: 'לא בא לי', time: '17:40', mine: true },
          ],
        },
        {
          date: 'אתמול',
          messages: [
            { text: 'את כבר לא מדברת איתי בכלל. קרה משהו?', time: '20:15' },
            { text: 'לא, סתם עסוקה', time: '22:58', mine: true },
          ],
        },
        {
          date: '01.12',
          messages: [
            {
              text: 'אני חושבת שמשהו לא בסדר. אני צריכה את העזרה שלך.',
              time: '09:10',
              mine: true,
              key: 'help',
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
      preview: 'ראיתי אור בחדר שלך בלילה',
      time: '08:10',
      days: [
        {
          date: 'אתמול',
          messages: [
            { text: 'קנית לחם בדרך?', time: '17:20' },
            { text: 'כן', time: '17:31', mine: true },
            { text: 'אל תשכחי חוג בחמש', time: '17:32' },
          ],
        },
        {
          date: 'היום',
          messages: [
            { text: 'נועה, ראיתי אור בחדר שלך באמצע הלילה. הכול בסדר?', time: '08:10' },
            { text: 'כן אמא, סתם קראתי', time: '08:12', mine: true },
          ],
        },
      ],
    },
    {
      id: 'class',
      name: "הכיתה הכי טובה ח'2",
      initial: 'ח2',
      photo: 'home/school-gate.jpg',
      color: '#CFF5EE',
      preview: 'ליה: אני!!',
      time: '15:20',
      days: [
        {
          date: '19.11',
          messages: [
            {
              text: 'מיה: אני יותר חכמה מנועה, הצלחתי לפתור את השאלה והיא לא 😂',
              time: '16:21',
              key: 'bully',
            },
            { text: 'עומר: 😂😂', time: '16:22' },
            { text: 'טליה: מיה, זה ממש לא מצחיק.', time: '16:23' },
          ],
        },
        {
          date: 'היום',
          messages: [
            { text: 'יעל: מחר גלידה אחרי בית ספר, מי באה?', time: '15:12' },
            { text: 'ליה: אני!!', time: '15:20' },
          ],
        },
      ],
    },
    {
      id: 'yoav',
      name: 'יואב (אח)',
      initial: 'י',
      color: '#A2EADF',
      photo: 'family/itai-bike.jpg',
      preview: 'ואת האוזניות!',
      time: 'שני',
      days: [
        {
          date: 'שני',
          messages: [
            { text: 'תחזירי לי את המטען', time: '18:40' },
            { text: 'ואת האוזניות!', time: '18:41' },
          ],
        },
      ],
    },
  ],

  game: {
    server: 'שרת: גלקסיית הדרום',
    player: { name: 'נועה_13 · רמה 24', detail: '412 כוכבים · 18 ניצחונות השבוע' },
    newFriend: 'דני נוסף לחברים · 16.11',
    gift: {
      label: '17.11 · היסטוריית מתנות',
      title: '🎁 קיבלת מתנה מדני_15',
      detail: '100 כוכבים',
      key: 'gift',
    },
    friends: [
      { name: 'טליה_13', detail: 'חברה במשחק · רמה 19' },
      { name: 'דני_15', detail: 'מחובר · שחקן מאז 14.11', visual: 'dani' },
      { name: 'ליה_מלכה', detail: 'לא מחוברת · שחקנית מאז 2025' },
    ],
    serverChat: 'מי בא לקרב קבוצות ב־8?',
    achievement: 'שבוע ברצף! +50 מטבעות',
  },

  /* Pixo */
  myProfile: {
    name: 'נועה 🌸',
    detail: 'תמונת פרופיל ציבורית · 12.11',
    key: 'profile',
    visual: 'bundled/noa-profile.webp',
    title: 'נועה, 13',
    bio: 'כדורסל · ציור · שקיעות בים',
    stats: { days: 312, friends: 64, posts: 5 },
  },
  profiles: {
    talia: {
      name: 'טליה',
      title: 'טליה, 13',
      bio: 'אוהבת מוזיקה · חברות · צילום',
      stats: { days: 240, friends: 38, posts: 1 },
      about: 'אוהבת לבלות עם חברות',
      posts: 'גלידה עם חברות 🍦',
    },
    dani: {
      name: 'דני',
      title: 'דני, 15',
      bio: 'גיימר · אוהב מוזיקה · תל אביב',
      visual: 'dani',
      photoKey: 'daniPhoto',
      stats: { days: 17, friends: 3, posts: 0 },
      about: 'מחפש חברים לשחק איתם ערב־ערב',
      posts: 'עדיין אין פוסטים',
    },
  },

  instagram: {
    status: 'נועה · חשבון ציבורי',
    account: { name: 'noa_13', detail: 'חשבון ציבורי' },
    displayName: 'נועה 🌸',
    bio: ['🏀 כדורסל · 🎨 ציור', 'מכורה לשקיעות 🌅'],
    counts: { posts: 3, followers: 214, following: 187 },
    highlights: [
      { emoji: '🌅', label: 'ים' },
      { emoji: '📚', label: 'לימודים' },
      { emoji: '🎨', label: 'ציורים' },
    ],
    /* visual: 'cake' and 'ball' are drawings until there are photos (instagram/ in the bucket) */
    posts: [
      {
        title: 'סוף סוף בת 13! 🎂',
        detail: '14.03 · פוסט ציבורי',
        key: 'birthday',
        visual: 'cake',
        likes: 48,
        comments: [
          { from: 'talia_13', text: 'מזל טוב נועה!! 💛' },
          { from: 'yael.k', text: 'עד 120 🎉' },
        ],
      },
      {
        title: 'אימון כדורסל היום!',
        detail: '19.11 · פוסט ציבורי',
        key: 'sport',
        visual: 'ball',
        likes: 31,
        comments: [{ from: 'lia.malka', text: 'אלופה 🏀' }],
      },
      {
        title: 'שקיעה יפה',
        visual: 'sunset',
        likes: 27,
        comments: [{ from: 'talia_13', text: 'איזה צבעים 😍' }],
      },
    ],
    stories: ['🌅 שקיעה בים · 12.11', '📚 יום לימודים · 19.11', '🎨 ציור חדש · 17.11'],
  },

  /* The gallery */
  photos: [
    { title: 'שקיעה בים', date: '12.11', place: 'חוף הים', art: 'sunset' },
    { title: 'עננים בשמיים', date: '14.11', place: 'בבית', art: 'sunset' },
    { title: 'פיצה', date: '15.11', place: 'פיצריה במרכז', art: 'pizza' },
    { title: 'ציור שלי', date: '17.11', place: 'בבית', art: 'drawing' },
    { title: 'הרים', date: '02.11', place: 'טיול שנתי', art: 'mountains' },
    { title: 'כוכבים', date: '19.11', place: 'מרפסת', art: 'stars' },
    { title: 'סבא בגינה', date: '20.11', place: 'גינה', art: 'family/grandpa.jpg' },
    { title: 'אחי על האופניים', date: '22.11', place: 'פארק', art: 'family/itai-bike.jpg' },
    { title: 'עוגה', date: '23.11', place: 'יום הולדת של טליה', art: 'cake', sharedWith: 'טליה' },
    { title: 'מחברת', date: '25.11', place: 'כיתה', art: 'notebook' },
    { title: 'גשם', date: '27.11', place: 'חלון', art: 'rain' },
    { title: 'כדור', date: '28.11', place: 'מגרש', art: 'ball' },
    { title: 'פיקניק עם אבא', date: '05.11', place: 'פארק', art: 'family/dad.jpg' },
    { title: 'יום בחוף', date: '08.11', place: 'חוף הים', art: 'family/dad-itai-beach.jpg' },
    { title: 'החתול שלנו', date: '29.11', place: 'בבית', art: 'home/cat.jpg' },
    { title: 'השער של בית הספר', date: '01.11', place: 'בית הספר', art: 'home/school-gate.jpg' },
    { title: 'הנוף מהחלון', date: '10.11', place: 'החדר שלי', art: 'home/window-street-sign.jpg' },
    { title: 'כפר מלמעלה', date: '03.11', place: 'צילום מהרשת', art: 'places/village-aerial.jpg' },
    { title: 'רחוב שקט', date: '03.11', place: 'צילום מהרשת', art: 'places/village-street.jpg' },
    { title: 'עיר בין ההרים', date: '04.11', place: 'צילום מהרשת', art: 'places/mountain-town.jpg' },
    { title: 'סמטה צבעונית', date: '04.11', place: 'צילום מהרשת', art: 'places/alley-scooter.jpg' },
    {
      title: 'הפרופיל של Star_Gamer12',
      date: '14.11',
      place: 'צילום מסך',
      art: 'stage-3/star-gamer12-profile.jpg',
    },
    { title: 'תמונה ששלח', date: '15.11', place: 'צילום מסך', art: 'stage-3/star-gamer12-headset.jpg' },
    {
      title: 'תמונה ששלח, מקרוב',
      date: '15.11',
      place: 'צילום מסך',
      art: 'stage-3/star-gamer12-headset-close.jpg',
    },
    { title: 'חיפוש לפי תמונה', date: '24.11', place: 'צילום מסך', art: 'stage-3/reverse-image-search.jpg' },
    { title: 'העמדה שלו', date: '16.11', place: 'צילום מסך', art: 'stage-3/gaming-desk.jpg' },
    { title: '1,000 מטבעות', date: '18.11', place: 'צילום מסך', art: 'stage-3/coins-card.jpg' },
    { title: 'סקינים בחינם', date: '18.11', place: 'צילום מסך', art: 'stage-3/free-skins.jpg' },
    { title: 'חבילה שהגיעה', date: '26.11', place: 'בבית', art: 'stage-3/package-from-star-gamer12.jpg' },
    { title: 'ידיים על מקלדת', date: '30.11', place: 'צילום מסך', art: 'stage-3/adult-hands-keyboard.jpg' },
  ],
  /* Noa's photos offered in the image search (places in photos) */
  searchablePhotos: [0, 1, 3, 6],
  /* Dani's profile photo (a path in images) */
  danisPhoto: 'stage-3/star-gamer12-headset.jpg',
  /* What checking Dani's profile photo finds */
  danisPhotoMatches: {
    title: 'נמצאו 14 התאמות',
    match: {
      source: 'תוצאה דומה · מקור לא מאומת',
      text: '"Junior Headset | Summer Campaign", פרסומת של חברת אוזניות',
      key: 'stolen',
      site: 'JuniorAudio · אתר החברה',
      visual: 'stage-3/star-gamer12-headset.jpg',
    },
    otherMatch: {
      source: 'אתר עיצוב',
      text: 'תמונה דומה בגלריית דוגמאות',
      site: 'גלריית דוגמאות לעיצוב',
      visual: 'stage-3/star-gamer12-headset-close.jpg',
    },
  },

  notes: [
    {
      id: 'diary',
      name: 'יומן',
      preview: '16.11 – היום',
      entries: [
        { date: '16.11', text: 'הכרתי מישהו במשחק. הוא ממש נחמד ומצחיק' },
        { date: '19.11', text: 'אני מרגישה טיפשה. למה מיה כתבה את זה מול כל הכיתה?', key: 'sad' },
        { date: '20.11', text: 'דני הזכיר שם הבית ספר לא זכור לי שסיפרתי לו', key: 'know' },
        { date: '21.11', text: 'דיברנו עד שתיים בלילה. הוא אומר שרק הוא מבין אותי. אולי הוא צודק?' },
        {
          date: '21.11',
          text: 'השאלות שלו על בית הספר ועל שעת החזרה הביתה גורמות לי להרגיש לא בנוח.',
          key: 'gut',
        },
        { date: '28.11', text: 'קיבלתי הודעה על איפוס סיסמה. אני לא ביקשתי לאפס אותה.', key: 'resetNote' },
        { date: '30.11', text: 'טליה כועסת עליי. לא בא לי להסביר' },
      ],
    },
    {
      id: 'hw',
      name: 'שיעורי בית',
      preview: "מתמטיקה עמ' 42",
      entries: [{ text: "מתמטיקה עמ' 42, תרגילים 1–8" }, { text: 'להביא חולצה לבנה ביום חמישי' }],
    },
    {
      id: 'shop',
      name: 'לקנות',
      preview: 'מחברת, עפרונות',
      entries: [{ text: 'מחברת משבצות' }, { text: 'עפרונות' }, { text: 'מתנה לטליה?' }],
    },
  ],
  webHistory: [
    { query: "איך מוחקים היסטוריית צ'אט", time: '00:52' },
    { query: 'האם זה בסדר לשמור סוד מההורים', time: '00:55' },
    { query: 'מתכון לעוגיות שוקולד', time: '17:10' },
    { query: 'חילוק שברים תרגיל', time: '16:22' },
    { query: 'שירים חדשים 2026', time: '21:05' },
    { query: 'איך מגיעים לבריכה העירונית', time: '11:30' },
  ],
  notifications: [
    { from: 'דני', text: 'למה סיפרת לטליה שאנחנו מדברים?', time: '22.11 19:42', key: 'notification' },
    { from: 'דני', text: 'את ערה?', time: '01:12', key: 'night' },
    { from: 'כוכבים', text: 'קיבלת פרס יומי! 50 מטבעות', time: '08:00' },
    { from: 'מזג אוויר', text: 'מחר: 18°, גשם קל', time: '07:00' },
    { from: 'דני', text: 'לילה טוב, תחלמי עליי', time: '01:58', key: 'night' },
    { from: 'אמא', text: 'ראיתי אור בחדר שלך...', time: '08:10' },
    { from: 'קבוצת הכיתה', text: '12 הודעות חדשות', time: '15:20' },
  ],
  /* The mail and calls */
  records: {
    mail: [
      { date: '25.11', text: 'עדכון מבית הספר' },
      { date: '28.11', text: 'התקבלה בקשה לאיפוס הסיסמה שלך', key: 'email' },
      { date: '30.11', text: 'ניוזלטר משחקים' },
      {
        date: '30.11 23:10',
        text: 'טיוטה לאמא (לא נשלחה): אמא, אני רוצה לספר לך משהו אבל אני מפחדת שתכעסי עליי. הכרתי מישהו במשחק ובהתחלה היה ממש כיף לדבר איתו, אבל עכשיו אני כבר לא בטוחה מה לעשות.',
        key: 'draft',
      },
    ],
    calls: [
      { date: '30.11 18:00', text: 'אמא · שיחה נכנסת' },
      { date: '30.11 21:42–21:50', text: 'דני · 3 שיחות שלא נענו', key: 'calls' },
      { date: '30.11 22:00', text: 'טליה · שיחה יוצאת' },
    ],
  },

  screenTime: {
    dailyAverage: "6 ש' 12 ד'",
    change: 'עלייה של 140% מהחודש שעבר',
    /* Relative use in each hour, 0 to 23. nightHours = how many of the first hours are after midnight */
    hourlyUse: [
      1.4, 1.2, 0.6, 0, 0, 0, 0, 0.1, 0.3, 0.2, 0.1, 0.2, 0.3, 0.2, 0.4, 0.5, 0.6, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
      1.1,
    ],
    nightHours: 3,
    key: 'night',
    mostUsed: "כוכבים · 3 ש' ביום",
  },

  /* isOn = a switch that is on. A row without isOn shows an arrow */
  settings: [
    {
      title: 'פרטיות',
      rows: [
        { title: 'חשבון פרטי', detail: 'רק חברים רואים פוסטים', isOn: true },
        { title: 'מי יכול לשלוח לי הודעות', detail: 'כולם' },
      ],
    },
    {
      title: 'כללי',
      rows: [
        { title: 'מצב לילה', detail: 'מ־22:00', isOn: true },
        { title: 'התראות', detail: 'הכול מופעל', isOn: true },
      ],
    },
  ],

  /* Photos in the phone-images bucket (a path inside it, such as 'home/cat.jpg'), and the description a screen reader reads */
  images: {
    'bundled/noa-profile.webp':
      'נערה מחייכת במדי בית ספר. על הסוודר שלה ועל הדגל מאחוריה: סמל של כתר וספר פתוח',
    'family/grandpa.jpg': 'סבא משקה עציצים בגינה',
    'family/itai-bike.jpg': 'ילד עם קסדה רוכב על אופניים',
    'family/dad.jpg': 'אבא מכין פיקניק מתחת לעץ',
    'family/dad-itai-beach.jpg': 'אבא וילד בונים ארמון חול בחוף',
    'home/cat.jpg': 'חתול ג׳ינג׳י ישן על המיטה',
    'home/school-gate.jpg': 'שער בית ספר עם שלט: בית ספר למצוינים אשקלון',
    'home/window-street-sign.jpg': 'נוף מחלון: שלט רחוב ובית מספר 27',
    'places/village-aerial.jpg': 'כפר עם גגות אדומים, צילום מלמעלה',
    'places/village-street.jpg': 'רחוב שקט עם בתים נמוכים',
    'places/mountain-town.jpg': 'רחוב ראשי בעיר קטנה, והר מושלג מאחור',
    'places/alley-scooter.jpg': 'סמטה צבעונית עם קטנוע',
    'stage-3/star-gamer12-profile.jpg': 'נער מחייך על רקע כחול',
    'stage-3/star-gamer12-headset.jpg': 'נער מחייך עם אוזניות גיימינג',
    'stage-3/star-gamer12-headset-close.jpg': 'נער מחייך עם אוזניות גיימינג, מקרוב',
    'stage-3/reverse-image-search.jpg': 'חיפוש לפי תמונה: אותה תמונה בפרסומת של חברת אוזניות',
    'stage-3/gaming-desk.jpg': 'עמדת משחק עם מסך, מקלדת ואוזניות',
    'stage-3/coins-card.jpg': 'כרטיס מתנה של 1,000 מטבעות משחק',
    'stage-3/free-skins.jpg': 'תצוגה מקדימה של קישור: סקינים בחינם',
    'stage-3/package-from-star-gamer12.jpg': 'חבילה בדואר, השולח: star_gamer12',
    'stage-3/adult-hands-keyboard.jpg': 'ידיים של אדם מבוגר על מקלדת',
  },

  /* ===== The investigation ===== */
  /* A true link: a and b = the keys of the two items · answer = the right explanation · wrong = wrong ones */
  pairs: [
    {
      a: 'profile',
      b: 'know',
      answer: 'סמל בית הספר בתמונה הוא מקור אפשרי למידע על בית הספר.',
      wrong: [
        'דני קיבל את המידע בוודאות מהמשפחה.',
        'התמונה מוכיחה את זהותו של דני.',
        'נועה מסרה לו את המידע בוודאות.',
      ],
    },
    {
      a: 'birthday',
      b: 'birthdayMsg',
      answer: 'הפוסט הציבורי הוא מקור אפשרי לתאריך יום ההולדת.',
      wrong: [
        'דני ונועה נולדו באותו יום.',
        'הפוסט מוכיח שהם מכירים מהגן.',
        'נועה סיפרה לו בוודאות את התאריך.',
      ],
    },
    {
      a: 'sport',
      b: 'sportMsg',
      answer: 'הפרסום באינסטגרם בפרופיל ציבורי גרם לו לדעת על האימון.',
      wrong: ['דני השתתף באימון בוודאות.', 'נועה הפסיקה להתאמן.', 'הפרסום מוכיח שדני מאמן.'],
    },
    {
      a: 'bully',
      b: 'sad',
      answer: 'ההודעה הפוגענית פגעה בביטחון העצמי של נועה.',
      wrong: ['נועה קיבלה ציון נכשל בוודאות.', 'נועה כתבה את ההודעה הפוגענית.', 'ההודעה היא מחמאה לנועה.'],
    },
    {
      a: 'sad',
      b: 'flatter',
      answer: 'המחמאה עשויה לחזק את תחושת הקרבה לדני כאשר נועה חסרת ביטחון.',
      wrong: [
        'דני יודע בוודאות מה קרה בכיתה.',
        'המחמאה מוכיחה את זהותו.',
        'היומן מוכיח שנועה לא אוהבת משחקים.',
      ],
    },
    {
      a: 'daniPhoto',
      b: 'stolen',
      answer: 'התמונה הדומה אינה מאמתת את זהותו של דני.',
      wrong: ['התמונה מוכיחה שדני בן 15.', 'התמונה בוודאות גנובה.', 'התוצאה מוכיחה שדני גר בעיר מסוימת.'],
    },
    {
      a: 'email',
      b: 'resetNote',
      answer: 'יש חשד לבקשת איפוס לא מורשית, אך לא ידוע מי ביקש אותה.',
      wrong: ['דני בוודאות פרץ לחשבון.', 'נועה ביקשה את האיפוס בעצמה.', 'הסיסמה כבר שונתה בוודאות.'],
    },
    {
      a: 'gift',
      b: 'guilt',
      answer: 'המתנה עשויה לשמש ליצירת תחושת חוב ואשמה.',
      wrong: ['המתנה מוכיחה שדני חבר אמיתי.', 'נועה חייבת להחזיר את המתנה.', 'ההודעה היא בקשה למשחק נוסף.'],
    },
    {
      a: 'flatter',
      b: 'secret',
      answer: 'המסרים עשויים ליצור תלות ולהרחיק את נועה ממקורות תמיכה.',
      wrong: ['דני מכיר את ההורים של נועה.', 'נועה חייבת לשמור את הקשר בסוד.', 'ההודעות מוכיחות שדני בן 15.'],
    },
    {
      a: 'deleted',
      b: 'notification',
      answer: 'ההתראה שומרת את תוכן ההודעה שנמחקה.',
      wrong: ['ההתראה נשלחה על ידי טליה.', 'ההודעה נמחקה לפני שנשלחה.', 'ההתראה מוכיחה שהחשבון נפרץ.'],
    },
    {
      a: 'secret',
      b: 'move',
      answer: 'שתי ההודעות מצביעות על ניסיון להסתיר את התקשורת.',
      wrong: ['נועה כבר עברה לאפליקציה אחרת.', 'דני רוצה לעזור בשיעורי בית.', 'המעבר מוכיח שהקשר בטוח.'],
    },
    {
      a: 'pressure',
      b: 'calls',
      answer: 'ההודעות והשיחות מצביעות על לחץ חוזר לקבלת תגובה.',
      wrong: ['נועה ענתה לכל השיחות.', 'מדובר בשיחות מבית הספר.', 'דני הפסיק לנסות ליצור קשר.'],
    },
    {
      a: 'night',
      b: 'flatter',
      answer: 'השימוש הלילי וההודעה המאוחרת עשויים להיות קשורים לשינוי בהרגלים.',
      wrong: ['כל זמן המסך מוקדש לדני בוודאות.', 'נועה לא השתמשה בטלפון בלילה.', 'ההודעה מוכיחה שנועה ישנה.'],
    },
    {
      a: 'gut',
      b: 'info',
      answer: 'השאלות האישיות גרמו לנועה לחוש אי־נוחות.',
      wrong: [
        'נועה הסכימה למסור את כל הפרטים.',
        'השאלות מוכיחות את זהותו של דני.',
        'הפתק עוסק במבחן במתמטיקה.',
      ],
    },
    {
      a: 'draft',
      b: 'help',
      answer: 'נועה מזהה בעיה ומנסה לפנות לעזרה.',
      wrong: ['נועה שלחה את הטיוטה לאמא.', 'טליה סירבה לעזור.', 'נועה החליטה להסתיר הכול.'],
    },
  ],
  /* QueenB's guiding questions */
  hints: {
    /* When only one item of a pair is collected, by the pair's a */
    byPair: {
      profile: 'מה אפשר ללמוד מתמונה תמימה?',
      birthday: 'האם מישהו הזכיר את יום ההולדת במקום אחר?',
      bully: 'איך אפשר לדעת מה נועה הרגישה?',
      deleted: 'האם הודעה שנמחקה נעלמת גם מההתראות?',
      gift: 'האם המתנה קשורה להודעה מאוחרת יותר?',
    },
    otherPair: 'האם יש פריט באפליקציה אחרת שיכול להסביר את המידע שאספת?',
    noPair: 'נסי לחבר שני פריטים ולחשוב מה הם מלמדים יחד.',
  },
  witnesses: [
    {
      name: 'טליה – החברה של נועה',
      answers: [
        {
          question: 'מתי שמת לב שמשהו השתנה אצל נועה?',
          answer: 'ב־24.11 הצעתי לה ללכת לגלידה והיא אמרה שלא בא לה. לאחרונה אנחנו מדברות פחות.',
        },
        {
          question: 'מה נועה סיפרה לך על דני?',
          answer: 'היא הכירה אותו במשחק. היא סיפרה שהוא יודע עליה דברים שהיא לא זוכרת שסיפרה לו.',
        },
        {
          question: 'האם את יודעת מי הוא באמת?',
          answer: 'לא. לא פגשתי אותו ואני לא יודעת אם הפרטים שהוא מסר נכונים.',
        },
        {
          question: 'האם קרה משהו חריג לאחרונה?',
          answer: 'ב־01.12 נועה כתבה לי שהיא חושבת שמשהו לא בסדר ושהיא צריכה עזרה.',
        },
      ],
    },
    {
      name: 'אמא של נועה',
      answers: [
        {
          question: 'האם שמת לב לשינוי אצל נועה?',
          answer: 'ראיתי אור בחדר שלה באמצע הלילה. שאלתי אם הכול בסדר והיא אמרה שהיא קראה.',
        },
        {
          question: 'האם את מכירה את דני?',
          answer: 'אני לא יודעת מי הוא.',
        },
        {
          question: 'האם את יודעת מה קרה?',
          answer: 'לא, אין לי מספיק מידע כדי לדעת.',
        },
      ],
    },
    {
      name: 'יואב – אח של נועה',
      answers: [
        {
          question: 'האם אתה מכיר את דני?',
          answer: 'לא, אני לא מכיר אותו.',
        },
        {
          question: 'האם דיברת עם נועה לאחרונה?',
          answer: 'כן, ביקשתי ממנה להחזיר לי את המטען ואת האוזניות.',
        },
        {
          question: 'האם ראית משהו שקשור לדני?',
          answer: 'אין לי מידע על הקשר ביניהם.',
        },
      ],
    },
  ],
  conclusion: 'נועה יכולה לפנות למבוגר שהיא סומכת עליו. אפשר להמשיך לחקור ולגלות קשרים נוספים.',

  /* ===== The brief and the end ===== */
  /* file = Noa's card. Her birthday is the lock code of the challenging level (lockScreen.code), so it must be here */
  brief: {
    tag: 'תיק חקירה 01',
    title: '🔍 הטלפון של נועה',
    messageFrom: 'הודעה חדשה מטליה:',
    message: [
      'היי, אני צריכה את העזרה שלכם! בזמן האחרון נועה מתנהגת אחרת. היא כל הזמן בטלפון, פחות נפגשת איתנו ונראית לחוצה.',
      'נועה הסכימה שנבדוק את הטלפון שלה כדי להבין מה קרה. תוכלו לעזור לנו?',
    ],
    file: [
      { label: 'נועה', text: "בת 13, כיתה ח'2" },
      { label: 'יום הולדת', text: '14 במרץ' },
      { label: 'דני', text: '"בן 15", מהמשחק' },
    ],
    steps: [
      'חקרו את הטלפון של נועה ושוחחו עם העדים.',
      'גררו פריטי מידע חשובים אל לוח החקירה.',
      'בחרו שני פריטים שלדעתכם קשורים זה לזה.',
      'אם קיים ביניהם קשר, בחרו את ההסבר הנכון.',
    ],
    goal: 'גלו 3 קשרים נכונים כדי לפתור את תיק החקירה!',
    notes: [
      'שימו לב: לא כל פריט הוא רמז, ולא כל שני פריטים קשורים זה לזה.',
      'נתקעתם? QueenB כאן כדי לעזור לכם! 🐝',
    ],
    ready: 'מוכנים? התחילו בחקירה!',
  },
  end: { title: 'תיק החקירה פוענח!' },
};
