import type { PhoneInvestigationText } from '../types.ts';

/* Stage 1 for the unit "stranger": everything written in Noa's phone and the links that can be found. The game
   itself, with its drawings and icons, is in pages/stage/phone-investigation/.
   key = an item that is part of one of the links in pairs; collectible = an item that goes on the board without a
   key (a distractor); an item with neither is an ordinary part of Noa's life.
   visual / art = the name of a drawing (art.tsx), an image file of images, or 'dani' for Dani's photo */
export const phoneInvestigation: PhoneInvestigationText = {
  clock: '21:47',
  homeScreen: { date: 'יום שלישי · 1.12', temperature: '18°', weather: 'מעונן חלקית' },

  /* ===== The apps ===== */
  apps: [
    { id: 'msgs', name: 'הודעות', color: '#3FC0B2', badge: 3 },
    { id: 'pixo', name: 'פיקסו', color: '#8A6EE8' },
    { id: 'gallery', name: 'גלריה', color: '#FFD95A' },
    { id: 'search', name: 'חיפוש תמונה', color: '#fff' },
    { id: 'notes', name: 'פתקים', color: '#FFE680' },
    { id: 'web', name: 'דפדפן', color: '#26A396' },
    { id: 'time', name: 'זמן מסך', color: '#A2EADF' },
    { id: 'settings', name: 'הגדרות', color: '#B8B2C6' },
    { id: 'instagram', name: 'אינסטגרם', color: '#7354D1' },
    { id: 'mail', name: 'דואר', color: '#A2EADF' },
    { id: 'calls', name: 'שיחות', color: '#3FC0B2' },
    { id: 'calendar', name: 'לוח שנה', color: '#fff' },
  ],
  /* The apps in the dock, by id */
  dock: ['msgs', 'gallery', 'web', 'settings'],

  /* Messages. mine = Noa wrote it */
  threads: [
    {
      id: 'dani',
      name: 'דני',
      initial: 'ד',
      color: 'var(--phone-avatar)',
      photo: 'dani',
      status: 'מחובר עכשיו',
      preview: 'למה את לא עונה?',
      time: '21:40',
      unread: 2,
      days: [
        {
          date: '16.11',
          messages: [
            { text: 'היי! ראיתי אותך במשחק, את ממש טובה!', time: '19:02' },
            { text: 'תודה! 😊', time: '19:05', mine: true },
            { text: 'רוצה שנשחק שוב מחר?', time: '19:06' },
            { text: 'כן, בכיף!', time: '19:08', mine: true },
          ],
        },
        {
          date: '18.11',
          messages: [
            { text: 'שלחתי לך 100 כוכבים במתנה בפיקסו 🎁', time: '17:30' },
            { text: 'וואו תודה!!', time: '17:34', mine: true },
          ],
        },
        {
          date: '20.11',
          messages: [
            { text: 'ראיתי שיום ההולדת שלך ב־14 במרץ, מזל טוב באיחור!', time: '18:00', key: 'birthdayMsg' },
            { text: 'איך היה היום בבית הספר "כתר הספר"?', time: '18:05', key: 'schoolMsg' },
            { text: 'רגע, איך אתה יודע איפה אני לומדת?', time: '18:12', mine: true },
            { text: 'סתם, ניחשתי 😅', time: '18:13' },
          ],
        },
        {
          date: '25.11',
          messages: [
            { text: 'אפשר שתשלחי לי תמונה שלך?', time: '20:10' },
            { text: 'אני מעדיפה שלא.', time: '20:14', mine: true },
            { text: 'אחרי שנתתי לך מתנה, חשבתי שאת סומכת עליי.', time: '20:15', key: 'guilt' },
          ],
        },
        {
          date: '26.11',
          messages: [
            { text: 'רק אל תספרי לאף אחד עלינו. ההורים שלך לא יבינו.', time: '00:37', key: 'secret' },
          ],
        },
        {
          date: '29.11',
          messages: [
            { text: 'בואי נעבור לאפליקציה אחרת, שם ההודעות נמחקות לבד.', time: '21:44', key: 'move' },
            { text: 'אני לא יודעת...', time: '21:46', mine: true },
          ],
        },
        {
          date: '30.11',
          messages: [
            { text: 'את ערה?', time: '21:35' },
            { text: 'למה את לא עונה?', time: '21:40' },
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
            {
              text: 'נועה, ראיתי אור בחדר שלך באמצע הלילה. הכול בסדר?',
              time: '08:10',
              collectible: true,
            },
            { text: 'כן אמא, סתם קראתי', time: '08:12', mine: true },
          ],
        },
      ],
      draft: {
        text: 'אמא, אני רוצה לספר לך משהו אבל אני מפחדת שתכעסי עליי. הכרתי מישהו במשחק ובהתחלה היה ממש כיף לדבר איתו, אבל עכשיו אני כבר לא בטוחה מה לעשות.',
        date: '30.11',
        time: '23:10',
        key: 'draft',
      },
    },
    {
      id: 'class',
      name: "הכיתה הכי טובה ח'2",
      initial: 'ח2',
      color: '#CFF5EE',
      preview: 'ליה: אני!!',
      time: '15:20',
      days: [
        {
          date: '19.11',
          messages: [
            { text: 'מיה: מישהו יודע מה צריך להביא מחר לשיעור אמנות?', time: '16:21' },
            { text: 'עומר: צבעי גואש ומכחול', time: '16:22' },
            { text: 'טליה: ומגבת ישנה 😅', time: '16:23' },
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

  /* Pixo */
  myProfile: {
    name: 'נועה 🌸',
    detail: 'תמונת פרופיל ציבורית · 📍 כתר הספר · 12.11',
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
  /* Behind the bell in Pixo's bar, newest first */
  pixoNotifications: [
    { initial: 'ל', text: 'ליה אהבה את התמונה שלך', time: '20.11' },
    {
      initial: 'ד',
      visual: 'dani',
      text: 'דני שלח לך מתנה!',
      detail: 'קיבלת 100 כוכבים ⭐',
      time: '18.11',
      key: 'gift',
    },
    { initial: 'ט', text: 'טליה אישרה את בקשת החברות שלך', time: '15.11' },
  ],

  instagram: {
    status: 'נועה · חשבון ציבורי',
    account: { name: 'noa_13', detail: 'חשבון ציבורי' },
    displayName: 'נועה 🌸',
    bio: ['🏀 כדורסל · 🎨 ציור', 'מכורה לשקיעות 🌅'],
    counts: { posts: 3, followers: 214, following: 187 },
    /* Each highlight's cover, and its stories in the order they play */
    highlights: [
      {
        label: 'ים',
        cover: 'bundled/gallery/sunset-beach.webp',
        stories: [{ visual: 'bundled/gallery/sunset-beach.webp', date: '12.11', caption: 'שקיעה בים 🌅' }],
      },
      {
        label: 'לימודים',
        cover: 'bundled/gallery/homework.webp',
        stories: [{ visual: 'bundled/gallery/homework.webp', date: '19.11', caption: 'יום לימודים 📚' }],
      },
      {
        label: 'ציורים',
        cover: 'bundled/gallery/drawing.webp',
        stories: [{ visual: 'bundled/gallery/drawing.webp', date: '17.11', caption: 'ציור חדש 🎨' }],
      },
    ],
    /* The posts' photos are the gallery's. collectible: a post that can go on the board without a key (a distractor) */
    posts: [
      {
        title: 'סוף סוף בת 13! 🎂',
        detail: '14.03 · פוסט ציבורי',
        key: 'birthday',
        visual: 'bundled/gallery/birthday.webp',
        likes: 48,
        comments: [
          { from: 'talia_13', text: 'מזל טוב נועה!! 💛' },
          { from: 'yael.k', text: 'עד 120 🎉' },
        ],
      },
      {
        title: 'אימון כדורסל היום!',
        detail: '19.11 · פוסט ציבורי',
        visual: 'bundled/gallery/basketball.webp',
        collectible: true,
        likes: 31,
        comments: [{ from: 'lia.malka', text: 'אלופה 🏀' }],
      },
      {
        title: 'שקיעה יפה',
        visual: 'bundled/gallery/sunset-beach.webp',
        collectible: true,
        likes: 27,
        comments: [{ from: 'talia_13', text: 'איזה צבעים 😍' }],
      },
    ],
  },

  /* The gallery */
  photos: [
    { title: 'שקיעה בים', date: '12.11', place: 'חוף הים', art: 'bundled/gallery/sunset-beach.webp' },
    { title: 'שקיעה מהחלון', date: '14.11', place: 'בבית', art: 'bundled/gallery/sunset-window.webp' },
    { title: 'פיצה', date: '15.11', place: 'פיצריה במרכז', art: 'bundled/gallery/pizza.webp' },
    { title: 'ציור שלי', date: '17.11', place: 'בבית', art: 'bundled/gallery/drawing.webp' },
    { title: 'הרים', date: '02.11', place: 'טיול שנתי', art: 'bundled/gallery/mountains.webp' },
    { title: 'ירח', date: '19.11', place: 'מרפסת', art: 'bundled/gallery/moon.webp' },
    { title: 'סבא בגינה', date: '20.11', place: 'גינה', art: 'family/grandpa.jpg' },
    { title: 'אחי על האופניים', date: '22.11', place: 'פארק', art: 'family/itai-bike.jpg' },
    {
      title: 'עוגה',
      date: '14.03',
      place: 'יום ההולדת שלי',
      art: 'bundled/gallery/birthday.webp',
      sharedWith: 'טליה',
    },
    { title: 'מחברת', date: '25.11', place: 'כיתה', art: 'bundled/gallery/homework.webp' },
    { title: 'כדור', date: '28.11', place: 'מגרש', art: 'bundled/gallery/basketball.webp' },
    { title: 'פיקניק עם אבא', date: '05.11', place: 'פארק', art: 'family/dad.jpg' },
    { title: 'יום בחוף', date: '08.11', place: 'חוף הים', art: 'family/dad-itai-beach.jpg' },
    { title: 'החתול שלנו', date: '29.11', place: 'בבית', art: 'home/cat.jpg' },
    {
      title: 'השער של בית הספר של יואב',
      date: '01.11',
      place: 'בית הספר של יואב',
      art: 'home/school-gate.jpg',
    },
    { title: 'הנוף מהחלון', date: '10.11', place: 'החדר שלי', art: 'home/window-street-sign.jpg' },
    { title: 'כפר מלמעלה', date: '03.11', place: 'צילום מהרשת', art: 'places/village-aerial.jpg' },
    { title: 'רחוב שקט', date: '03.11', place: 'צילום מהרשת', art: 'places/village-street.jpg' },
    { title: 'עיר בין ההרים', date: '04.11', place: 'צילום מהרשת', art: 'places/mountain-town.jpg' },
    { title: 'סמטה צבעונית', date: '04.11', place: 'צילום מהרשת', art: 'places/alley-scooter.jpg' },
  ],
  /* Noa's photos offered in the image search (places in photos) */
  searchablePhotos: [0, 3, 6],
  /* Dani's profile photo (a path in images) */
  danisPhoto: 'stage-3/star-gamer12-headset.jpg',
  /* What checking Dani's profile photo finds */
  danisPhotoMatches: {
    title: 'נמצאה תמונה תואמת אחת',
    match: {
      source: 'Junior Headset | Summer Campaign',
      text: 'תמונה תואמת נמצאה בפרסומת של חברת אוזניות.',
      key: 'stolen',
      site: 'JuniorAudio · אתר החברה',
      visual: 'stage-3/star-gamer12-headset.jpg',
    },
  },

  notes: [
    {
      id: 'diary',
      name: 'יומן',
      preview: '16.11 – היום',
      entries: [
        { date: '16.11', text: 'הכרתי מישהו במשחק. הוא ממש נחמד ומצחיק', collectible: true },
        { date: '19.11', text: 'אימון כדורסל מעולה. קלעתי שלוש פעמים!' },
        { date: '28.11', text: 'להחזיר לטליה את הספר שהשאילה לי.' },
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
  /* The mail (oldest first) and calls */
  records: {
    mail: [
      {
        from: 'מזכירות בית הספר',
        subject: 'עדכון מבית הספר',
        date: '25.11',
        time: '08:30',
        collectible: true,
        body: [
          'שלום לתלמידות ולתלמידים,',
          'ביום חמישי הקרוב נצא לטיול שכבתי. כדאי להביא כובע, בקבוק מים וארוחת עשר.',
          'בברכה, מזכירות בית הספר',
        ],
      },
      {
        from: 'הספרייה העירונית',
        subject: 'תזכורת מהספרייה',
        date: '28.11',
        time: '16:05',
        body: [
          'שלום נועה,',
          'הספרים שביקשת מחכים לך בדלפק ההשאלה עד יום ראשון.',
          'נשמח לראותך, צוות הספרייה',
        ],
      },
      {
        from: 'פיקסו',
        subject: 'ניוזלטר משחקים: אירוע החורף מתחיל',
        date: '30.11',
        time: '12:00',
        body: ['אירוע החורף מתחיל השבוע!', 'שחקו כל יום וקבלו פרסים מיוחדים.', 'צוות פיקסו'],
        unread: true,
      },
    ],
    calls: [
      { thread: 'talia', kind: 'outgoing', date: '30.11', time: '22:00' },
      { thread: 'mom', kind: 'incoming', date: '30.11', time: '18:00' },
      { thread: 'yoav', kind: 'missed', date: '29.11', time: '19:15' },
      { thread: 'mom', kind: 'outgoing', date: '28.11', time: '16:40' },
      { thread: 'talia', kind: 'incoming', date: '27.11', time: '20:05' },
      { thread: 'mom', kind: 'missed', date: '26.11', time: '13:10', collectible: true },
      { thread: 'yoav', kind: 'outgoing', date: '24.11', time: '17:25' },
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
    mostUsed: "פיקסו · 3 ש' ביום",
  },

  /* isOn = a switch that is on. A row without isOn shows an arrow */
  /* The calendar: today is the day on the home screen (homeScreen.date) */
  calendar: {
    today: '2026-12-01',
    weekdays: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
    months: [
      'ינואר',
      'פברואר',
      'מרץ',
      'אפריל',
      'מאי',
      'יוני',
      'יולי',
      'אוגוסט',
      'ספטמבר',
      'אוקטובר',
      'נובמבר',
      'דצמבר',
    ],
    events: [
      { date: '2026-11-26', title: 'טיול שכבתי', time: '08:00', color: '#3FC0B2' },
      { date: '2026-12-03', title: 'מבחן במתמטיקה', time: '08:30', color: '#E0675A' },
      { date: '2026-12-07', title: 'אימון כדורסל', time: '17:00', color: '#F2A93B' },
      { date: '2026-12-10', title: 'להחזיר ספר לספרייה', color: '#459FE4' },
      { date: '2026-12-14', title: 'מפגש עם טליה', time: '16:00', color: '#8863D9' },
      { date: '2026-12-21', title: 'שיעור ציור', time: '17:30', color: '#D65391' },
    ],
  },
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
      'נערה מחייכת במדי בית הספר "כתר הספר". על הסוודר שלה ועל הדגל מאחוריה: סמל בית הספר, כתר וספר פתוח',
    'bundled/gallery/basketball.webp': 'כדורסל על מגרש אספלט, וסל מאחור',
    'bundled/gallery/birthday.webp': 'עוגת יום הולדת עם נרות 13 והכיתוב NOA',
    'bundled/gallery/drawing.webp': 'ציור בצבעים של שקיעה בים, במחברת ציור',
    'bundled/gallery/homework.webp': 'יד כותבת תרגילים במחברת משבצות',
    'bundled/gallery/moon.webp': 'ירח דק בשמיים כהים מעל עצים',
    'bundled/gallery/mountains.webp': 'נוף של הרים מיוערים מנקודת תצפית',
    'bundled/gallery/pizza.webp': 'פיצה שלמה בקופסת קרטון',
    'bundled/gallery/sunset-beach.webp': 'שקיעה מעל הים, והשמש נוגעת במים',
    'bundled/gallery/sunset-window.webp': 'שקיעה כתומה מבעד לחלון, מעל גגות',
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
      a: 'gift',
      b: 'guilt',
      answer: 'דני משתמש במתנה כדי לגרום לנועה להרגיש שהיא חייבת לו משהו ולהפעיל עליה לחץ.',
      wrong: [
        'המתנה מוכיחה שדני הוא חבר אמיתי.',
        'דני מבקש מנועה להחזיר לו את הכוכבים.',
        'נועה ביקשה מדני לשלוח לה מתנה.',
      ],
    },
    {
      a: 'profile',
      b: 'schoolMsg',
      answer: 'ייתכן שדני גילה באיזה בית ספר נועה לומדת דרך תמונת הפרופיל שלה.',
      wrong: [
        'נועה סיפרה לדני באיזה בית ספר היא לומדת.',
        'דני לומד באותו בית ספר כמו נועה.',
        'טליה סיפרה לדני איפה נועה לומדת.',
      ],
    },
    {
      a: 'daniPhoto',
      b: 'stolen',
      answer: 'תמונת הפרופיל של דני מופיעה גם במקום אחר באינטרנט, ולכן היא אינה הוכחה לזהותו האמיתית.',
      wrong: ['דני הוא הדוגמן שמופיע בפרסומת.', 'הפרסומת מוכיחה שדני בן 15.', 'דני עובד בחברת האוזניות.'],
    },
    {
      a: 'birthday',
      b: 'birthdayMsg',
      answer: 'ייתכן שדני גילה את תאריך יום ההולדת של נועה דרך הפוסט הציבורי באינסטגרם.',
      wrong: [
        'דני ונועה נולדו באותו יום.',
        'נועה סיפרה לדני על יום ההולדת בהודעה.',
        'טליה הזמינה את דני ליום ההולדת.',
      ],
    },
    {
      a: 'draft',
      b: 'help',
      answer: 'נועה מבינה שמשהו בקשר גורם לה להרגיש לא בנוח ומנסה לפנות לעזרה.',
      wrong: [
        'נועה שלחה את הטיוטה לאמא.',
        'טליה ביקשה מנועה עזרה בשיעורי הבית.',
        'נועה החליטה לא לספר לאף אחד.',
      ],
    },
    {
      a: 'secret',
      b: 'move',
      answer: 'דני מנסה להסתיר את הקשר עם נועה ולהקשות על אחרים לדעת מה קורה ביניהם.',
      wrong: [
        'דני רוצה לעבור לאפליקציה עם משחקים טובים יותר.',
        'ההורים של נועה כבר יודעים על הקשר.',
        'דני מנסה לעזור לנועה לשמור על הפרטיות שלה.',
      ],
    },
  ],
  /* QueenB's guiding questions */
  hints: {
    /* When only one item of a pair is collected, by the pair's a */
    byPair: {
      gift: 'האם יש קשר בין המתנה לבין מה שדני כתב אחר כך?',
      profile: 'איך דני יכול היה לדעת באיזה בית ספר נועה לומדת?',
      daniPhoto: 'האם אפשר לדעת בוודאות מי מופיע בתמונת הפרופיל?',
      birthday: 'האם מישהו הזכיר את יום ההולדת במקום אחר?',
      draft: 'האם נועה ניסתה לבקש עזרה גם ממישהו אחר?',
      secret: 'האם יש עוד הודעה שמנסה להסתיר את הקשר?',
    },
    otherPair: 'האם יש פריט באפליקציה אחרת שיכול להסביר את המידע שאספת?',
    noPair: 'נסי לחבר שני פריטים ולחשוב מה הם מלמדים יחד.',
  },
  conclusion: [
    'לא כל מי שנחמד אלינו באינטרנט הוא בהכרח מי שהוא טוען להיות. מתנות, לחץ ובקשות לשמור סודות יכולים להיות סימני אזהרה.',
    'אם משהו גורם לנו להרגיש לא בנוח, מותר לנו להפסיק את השיחה ולפנות למבוגר שאנחנו סומכים עליו.',
  ],

  /* ===== The brief and the end ===== */
  brief: {
    tag: 'תיק חקירה 01',
    title: 'הטלפון של נועה',
    messageFrom: 'הודעה מטליה',
    message: [
      'נועה הכירה מישהו באינטרנט, ולאחרונה היא נראית מוטרדת. היא הסכימה שנבדוק את הטלפון שלה. תוכלו לעזור?',
    ],
    steps: [
      'חקרו את האפליקציות בטלפון.',
      'גררו ראיות אל לוח החקירה.',
      'חברו שתי ראיות ובחרו את ההסבר הנכון.',
    ],
  },
  end: { title: 'תיק החקירה פוענח!' },

  /* ===== The phone of a unit in the template =====
     Everyday life only, the same in every such unit: nothing in it goes on the board. The unit's clues and decoys are
     put in it (pages/stage/phone-investigation/case-plan.ts): private chats before these, group messages in 'class',
     alerts in Pixo, posts in Instagram, lines in 'diary'. Written without the owner's name and without addressing
     them as a boy or a girl, so it suits every unit */
  otherUnits: {
    owner: 'בעל הטלפון',
    from: 'מספר לא שמור',
    days: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'אתמול', 'היום'],
    colors: ['var(--phone-avatar)', '#FFD95A', '#A2EADF', '#E4DBFF', '#CFF5EE'],
    brief: { tag: 'תיק חקירה', messageFrom: 'הודעה מ־QueenB' },
    inOrder: {
      answer: 'שני הפריטים הם חלק מאותו דפוס, וביחד הם מראים שמשהו לא בסדר.',
      wrong: [
        'שני הפריטים לא קשורים זה לזה.',
        'זה צירוף מקרים, ואין סיבה לדאגה.',
        'רק אחד מהם חשוב, והשני סתם רעש.',
      ],
    },
    phone: {
      clock: '21:47',
      homeScreen: { date: 'יום שלישי · 1.12', temperature: '18°', weather: 'מעונן חלקית' },
      apps: [
        { id: 'msgs', name: 'הודעות', color: '#3FC0B2' },
        { id: 'pixo', name: 'פיקסו', color: '#8A6EE8' },
        { id: 'gallery', name: 'גלריה', color: '#FFD95A' },
        { id: 'search', name: 'חיפוש תמונה', color: '#fff' },
        { id: 'notes', name: 'פתקים', color: '#FFE680' },
        { id: 'web', name: 'דפדפן', color: '#26A396' },
        { id: 'time', name: 'זמן מסך', color: '#A2EADF' },
        { id: 'settings', name: 'הגדרות', color: '#B8B2C6' },
        { id: 'instagram', name: 'אינסטגרם', color: '#7354D1' },
        { id: 'mail', name: 'דואר', color: '#A2EADF' },
        { id: 'calls', name: 'שיחות', color: '#3FC0B2' },
        { id: 'calendar', name: 'לוח שנה', color: '#fff' },
      ],
      dock: ['msgs', 'gallery', 'web', 'settings'],
      threads: [
        {
          id: 'class',
          name: 'הכיתה שלנו',
          initial: 'כ',
          color: '#CFF5EE',
          preview: 'עדי: צבעי גואש ומכחול',
          time: '16:22',
          days: [
            {
              date: '24.11',
              messages: [
                { text: 'מיה: מישהו יודע מה צריך להביא מחר לשיעור אמנות?', time: '16:21' },
                { text: 'עדי: צבעי גואש ומכחול', time: '16:22' },
              ],
            },
          ],
        },
        {
          id: 'mom',
          name: 'אמא',
          initial: 'א',
          color: '#E4DBFF',
          preview: 'החוג היום בחמש, נכון?',
          time: '17:32',
          days: [
            {
              date: '25.11',
              messages: [
                { text: 'קנית לחם בדרך?', time: '17:20' },
                { text: 'כן', time: '17:31', mine: true },
                { text: 'החוג היום בחמש, נכון?', time: '17:32' },
              ],
            },
          ],
        },
        {
          id: 'grandma',
          name: 'סבתא',
          initial: 'ס',
          color: '#FFD95A',
          preview: 'מחכה לכם בשישי ❤️',
          time: '19:05',
          days: [
            {
              date: '23.11',
              messages: [
                { text: 'הכנתי עוגיות, מחכה לכם בשישי ❤️', time: '19:04' },
                { text: 'יש!! 😋', time: '19:05', mine: true },
              ],
            },
          ],
        },
      ],
      myProfile: {
        name: '',
        detail: 'פרופיל לחברים בלבד',
        title: '',
        bio: 'משחקים · מוזיקה · ציור',
        stats: { days: 280, friends: 47, posts: 4 },
      },
      profiles: {
        shir: {
          name: 'שיר',
          title: 'שיר, 13',
          bio: 'שחייה · סרטים · חברים',
          stats: { days: 300, friends: 52, posts: 6 },
          about: 'אוהבת לצלם שקיעות',
          posts: 'פיצה עם החברים 🍕',
        },
      },
      pixoNotifications: [
        { initial: 'ש', text: 'שיר אהבה את התמונה שלך', time: '20.11' },
        { initial: 'פ', text: 'עלית לשלב 12 במשחק! 🏆', time: '18.11' },
      ],
      instagram: {
        status: 'חשבון ציבורי',
        account: { name: 'my.day.13', detail: 'חשבון ציבורי' },
        displayName: '',
        bio: ['🎨 ציור · 🎵 מוזיקה', 'שקיעות זה הכי 🌅'],
        counts: { posts: 2, followers: 186, following: 203 },
        highlights: [
          {
            label: 'ים',
            cover: 'bundled/gallery/sunset-beach.webp',
            stories: [
              { visual: 'bundled/gallery/sunset-beach.webp', date: '12.11', caption: 'שקיעה בים 🌅' },
            ],
          },
          {
            label: 'ציורים',
            cover: 'bundled/gallery/drawing.webp',
            stories: [{ visual: 'bundled/gallery/drawing.webp', date: '17.11', caption: 'ציור חדש 🎨' }],
          },
        ],
        posts: [
          {
            title: 'ערב פיצה 🍕',
            detail: '15.11 · פוסט ציבורי',
            visual: 'bundled/gallery/pizza.webp',
            likes: 29,
            comments: [{ from: 'swim_13', text: 'בלעדיי?! 😅' }],
          },
          {
            title: 'שקיעה יפה',
            detail: '12.11 · פוסט ציבורי',
            visual: 'bundled/gallery/sunset-beach.webp',
            likes: 34,
            comments: [{ from: 'colors.k', text: 'איזה צבעים 😍' }],
          },
        ],
      },
      photos: [
        { title: 'שקיעה בים', date: '12.11', place: 'חוף הים', art: 'bundled/gallery/sunset-beach.webp' },
        { title: 'שקיעה מהחלון', date: '14.11', place: 'בבית', art: 'bundled/gallery/sunset-window.webp' },
        { title: 'פיצה', date: '15.11', place: 'פיצריה במרכז', art: 'bundled/gallery/pizza.webp' },
        { title: 'ציור שלי', date: '17.11', place: 'בבית', art: 'bundled/gallery/drawing.webp' },
        { title: 'הרים', date: '02.11', place: 'טיול שנתי', art: 'bundled/gallery/mountains.webp' },
        { title: 'ירח', date: '19.11', place: 'מרפסת', art: 'bundled/gallery/moon.webp' },
        { title: 'סבא בגינה', date: '20.11', place: 'גינה', art: 'family/grandpa.jpg' },
        { title: 'מחברת', date: '25.11', place: 'כיתה', art: 'bundled/gallery/homework.webp' },
        { title: 'כדור', date: '28.11', place: 'מגרש', art: 'bundled/gallery/basketball.webp' },
        { title: 'פיקניק עם אבא', date: '05.11', place: 'פארק', art: 'family/dad.jpg' },
        { title: 'החתול שלנו', date: '29.11', place: 'בבית', art: 'home/cat.jpg' },
      ],
      searchablePhotos: [0, 3, 6],
      notes: [
        {
          id: 'diary',
          name: 'יומן',
          preview: '20.11 – היום',
          entries: [
            { date: '20.11', text: 'היה כיף אצל סבא וסבתא.' },
            { date: '24.11', text: 'לסיים את העבודה במדעים עד יום חמישי.' },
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
          entries: [{ text: 'מחברת משבצות' }, { text: 'עפרונות' }, { text: 'מתנה לסבתא' }],
        },
      ],
      webHistory: [
        { query: 'מתכון לעוגיות שוקולד', time: '17:10' },
        { query: 'חילוק שברים תרגיל', time: '16:22' },
        { query: 'שירים חדשים 2026', time: '21:05' },
        { query: 'איך מגיעים לבריכה העירונית', time: '11:30' },
      ],
      records: {
        mail: [
          {
            from: 'מזכירות בית הספר',
            subject: 'עדכון מבית הספר',
            date: '25.11',
            time: '08:30',
            body: [
              'שלום לתלמידות ולתלמידים,',
              'ביום חמישי הקרוב נצא לטיול שכבתי. כדאי להביא כובע, בקבוק מים וארוחת עשר.',
              'בברכה, מזכירות בית הספר',
            ],
          },
          {
            from: 'הספרייה העירונית',
            subject: 'תזכורת מהספרייה',
            date: '28.11',
            time: '16:05',
            body: ['שלום,', 'הספרים שביקשת מחכים בדלפק ההשאלה עד יום ראשון.', 'נשמח לראותך, צוות הספרייה'],
          },
          {
            from: 'פיקסו',
            subject: 'ניוזלטר משחקים: אירוע החורף מתחיל',
            date: '30.11',
            time: '12:00',
            body: ['אירוע החורף מתחיל השבוע!', 'שחקו כל יום וקבלו פרסים מיוחדים.', 'צוות פיקסו'],
            unread: true,
          },
        ],
        calls: [
          { thread: 'mom', kind: 'incoming', date: '30.11', time: '18:00' },
          { thread: 'grandma', kind: 'outgoing', date: '29.11', time: '19:15' },
          { thread: 'mom', kind: 'missed', date: '28.11', time: '13:10' },
          { thread: 'grandma', kind: 'incoming', date: '26.11', time: '17:25' },
        ],
      },
      screenTime: {
        dailyAverage: "2 ש' 40 ד'",
        change: 'ירידה של 5% מהשבוע שעבר',
        hourlyUse: [
          0, 0, 0, 0, 0, 0, 0, 0.2, 0.3, 0.1, 0.1, 0.2, 0.3, 0.2, 0.5, 0.6, 0.7, 0.6, 0.8, 0.9, 0.7, 0.5, 0.2,
          0,
        ],
        nightHours: 0,
        mostUsed: "הודעות · 50 ד' ביום",
      },
      calendar: {
        today: '2026-12-01',
        weekdays: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
        months: [
          'ינואר',
          'פברואר',
          'מרץ',
          'אפריל',
          'מאי',
          'יוני',
          'יולי',
          'אוגוסט',
          'ספטמבר',
          'אוקטובר',
          'נובמבר',
          'דצמבר',
        ],
        events: [
          { date: '2026-11-26', title: 'טיול שכבתי', time: '08:00', color: '#3FC0B2' },
          { date: '2026-12-03', title: 'מבחן במתמטיקה', time: '08:30', color: '#E0675A' },
          { date: '2026-12-04', title: 'ביקור אצל סבתא', color: '#8863D9' },
          { date: '2026-12-10', title: 'להחזיר ספר לספרייה', color: '#459FE4' },
          { date: '2026-12-21', title: 'שיעור ציור', time: '17:30', color: '#D65391' },
        ],
      },
      settings: [
        {
          title: 'פרטיות',
          rows: [
            { title: 'חשבון פרטי', detail: 'רק חברים רואים פוסטים', isOn: false },
            { title: 'מי יכול לשלוח לי הודעות', detail: 'אנשי קשר' },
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
    },
  },
};
