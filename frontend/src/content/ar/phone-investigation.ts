import type { PhoneInvestigationText } from '../types.ts';

/* Stage 1 for the unit "stranger", in Arabic: Layan's phone (Noa in Hebrew) and the links that can be found. The
   keys, the evidence, the distractors, the images and the dates are the same as in ../he/phone-investigation.ts;
   only the texts and the names are Arabic. Names: Noa → ليان, Talia → سارة, Dani → آدم, Yoav → عمر, mom → أمي,
   the school "כתר הספר" → مدرسة التاج. The class group: Mia → ميار, Omer → كريم, Yael → جنى, Lia → لين */
export const phoneInvestigation: PhoneInvestigationText = {
  clock: '21:47',
  homeScreen: { date: 'الثلاثاء · 1.12', temperature: '18°', weather: 'غائم جزئيًا' },

  /* ===== The apps ===== */
  apps: [
    { id: 'msgs', name: 'الرسائل', color: '#3FC0B2', badge: 3 },
    { id: 'pixo', name: 'Pixo', color: '#8A6EE8' },
    { id: 'gallery', name: 'المعرض', color: '#FFD95A' },
    { id: 'search', name: 'البحث بالصورة', color: '#fff' },
    { id: 'notes', name: 'الملاحظات', color: '#FFE680' },
    { id: 'web', name: 'المتصفح', color: '#26A396' },
    { id: 'time', name: 'وقت الشاشة', color: '#A2EADF' },
    { id: 'settings', name: 'الإعدادات', color: '#B8B2C6' },
    { id: 'instagram', name: 'Instagram', color: '#7354D1' },
    { id: 'mail', name: 'البريد', color: '#A2EADF' },
    { id: 'calls', name: 'المكالمات', color: '#3FC0B2' },
    { id: 'calendar', name: 'التقويم', color: '#fff' },
  ],
  dock: ['msgs', 'gallery', 'web', 'settings'],

  /* Messages. mine = Layan wrote it */
  threads: [
    {
      id: 'dani',
      name: 'آدم',
      initial: 'آ',
      color: 'var(--phone-avatar)',
      photo: 'dani',
      status: 'متصل الآن',
      preview: 'لماذا لا تردّين؟',
      time: '21:40',
      unread: 2,
      days: [
        {
          date: '16.11',
          messages: [
            { text: 'مرحبًا! رأيتك في اللعبة، أنتِ ماهرة جدًا!', time: '19:02' },
            { text: 'شكرًا! 😊', time: '19:05', mine: true },
            { text: 'هل نلعب مرة أخرى غدًا؟', time: '19:06' },
            { text: 'أكيد، بكل سرور!', time: '19:08', mine: true },
          ],
        },
        {
          date: '18.11',
          messages: [
            { text: 'أرسلت لكِ 100 نجمة هدية على Pixo 🎁', time: '17:30' },
            { text: 'واو، شكرًا!!', time: '17:34', mine: true },
          ],
        },
        {
          date: '20.11',
          messages: [
            {
              text: 'رأيت أن عيد ميلادك في 14 آذار، كل عام وأنتِ بخير ولو متأخرًا!',
              time: '18:00',
              key: 'birthdayMsg',
            },
            { text: 'كيف كان يومك في مدرسة "التاج"؟', time: '18:05', key: 'schoolMsg' },
            { text: 'لحظة، كيف عرفت أين أدرس؟', time: '18:12', mine: true },
            { text: 'لا شيء، مجرد تخمين 😅', time: '18:13' },
          ],
        },
        {
          date: '25.11',
          messages: [
            { text: 'هل يمكن أن ترسلي لي صورة لكِ؟', time: '20:10' },
            { text: 'أفضّل ألّا أرسل.', time: '20:14', mine: true },
            { text: 'بعد أن أعطيتك هدية، ظننت أنكِ تثقين بي.', time: '20:15', key: 'guilt' },
          ],
        },
        {
          date: '26.11',
          messages: [{ text: 'فقط لا تخبري أحدًا عنّا. أهلك لن يفهموا.', time: '00:37', key: 'secret' }],
        },
        {
          date: '29.11',
          messages: [
            { text: 'لننتقل إلى تطبيق آخر، الرسائل هناك تُحذف وحدها.', time: '21:44', key: 'move' },
            { text: 'لا أعرف...', time: '21:46', mine: true },
          ],
        },
        {
          date: '30.11',
          messages: [
            { text: 'هل أنتِ مستيقظة؟', time: '21:35' },
            { text: 'لماذا لا تردّين؟', time: '21:40' },
          ],
        },
      ],
    },
    {
      id: 'talia',
      name: 'سارة',
      initial: 'س',
      color: '#FFD95A',
      preview: 'أظن أن هناك شيئًا ليس على ما يرام. أحتاج إلى مساعدتك.',
      time: '01.12',
      unread: 1,
      days: [
        {
          date: '24.11',
          messages: [
            { text: 'نذهب غدًا لنأكل البوظة بعد المدرسة؟', time: '16:02' },
            { text: 'لا رغبة لي', time: '17:40', mine: true },
          ],
        },
        {
          date: 'أمس',
          messages: [
            { text: 'لم تعودي تتكلمين معي أبدًا. هل حدث شيء؟', time: '20:15' },
            { text: 'لا، فقط مشغولة', time: '22:58', mine: true },
          ],
        },
        {
          date: '01.12',
          messages: [
            {
              text: 'أظن أن هناك شيئًا ليس على ما يرام. أحتاج إلى مساعدتك.',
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
      name: 'أمي',
      initial: 'أ',
      color: '#E4DBFF',
      preview: 'رأيت ضوءًا في غرفتك في الليل',
      time: '08:10',
      days: [
        {
          date: 'أمس',
          messages: [
            { text: 'هل اشتريتِ الخبز في الطريق؟', time: '17:20' },
            { text: 'نعم', time: '17:31', mine: true },
            { text: 'لا تنسي الحصة في الخامسة', time: '17:32' },
          ],
        },
        {
          date: 'اليوم',
          messages: [
            {
              text: 'ليان، رأيت ضوءًا في غرفتك في منتصف الليل. هل كل شيء بخير؟',
              time: '08:10',
              collectible: true,
            },
            { text: 'نعم يا أمي، كنت أقرأ فقط', time: '08:12', mine: true },
          ],
        },
      ],
      draft: {
        text: 'أمي، أريد أن أخبرك بشيء لكنني أخاف أن تغضبي مني. تعرّفت على شخص في لعبة، وفي البداية كان الحديث معه ممتعًا جدًا، لكنني الآن لم أعد متأكدة مما يجب أن أفعله.',
        date: '30.11',
        time: '23:10',
        key: 'draft',
      },
    },
    {
      id: 'class',
      name: 'أفضل صف · ثامن 2',
      initial: 'ث2',
      color: '#CFF5EE',
      preview: 'لين: أنا!!',
      time: '15:20',
      days: [
        {
          date: '19.11',
          messages: [
            { text: 'ميار: هل يعرف أحد ماذا نحضر غدًا لحصة الفنون؟', time: '16:21' },
            { text: 'كريم: ألوان غواش وفرشاة', time: '16:22' },
            { text: 'سارة: ومنشفة قديمة 😅', time: '16:23' },
          ],
        },
        {
          date: 'اليوم',
          messages: [
            { text: 'جنى: غدًا بوظة بعد المدرسة، من تأتي؟', time: '15:12' },
            { text: 'لين: أنا!!', time: '15:20' },
          ],
        },
      ],
    },
    {
      id: 'yoav',
      name: 'عمر (أخي)',
      initial: 'ع',
      color: '#A2EADF',
      photo: 'family/itai-bike.jpg',
      preview: 'والسماعات!',
      time: 'الاثنين',
      days: [
        {
          date: 'الاثنين',
          messages: [
            { text: 'أعيدي لي الشاحن', time: '18:40' },
            { text: 'والسماعات!', time: '18:41' },
          ],
        },
      ],
    },
  ],

  /* Pixo */
  myProfile: {
    name: 'ليان 🌸',
    detail: 'صورة ملف شخصي عامة · 📍 مدرسة التاج · 12.11',
    key: 'profile',
    visual: 'bundled/noa-profile.webp',
    title: 'ليان، 13',
    bio: 'كرة السلة · الرسم · الغروب على البحر',
    stats: { days: 312, friends: 64, posts: 5 },
  },
  profiles: {
    talia: {
      name: 'سارة',
      title: 'سارة، 13',
      bio: 'أحب الموسيقى · الصديقات · التصوير',
      stats: { days: 240, friends: 38, posts: 1 },
      about: 'أحب قضاء الوقت مع صديقاتي',
      posts: 'بوظة مع الصديقات 🍦',
    },
    dani: {
      name: 'آدم',
      title: 'آدم، 15',
      bio: 'لاعب ألعاب · أحب الموسيقى · تل أبيب',
      visual: 'dani',
      photoKey: 'daniPhoto',
      stats: { days: 17, friends: 3, posts: 0 },
      about: 'أبحث عن أصدقاء ألعب معهم كل مساء',
      posts: 'لا توجد منشورات بعد',
    },
  },
  /* Behind the bell in Pixo's bar, newest first */
  pixoNotifications: [
    { initial: 'ل', text: 'أعجبت لين بصورتك', time: '20.11' },
    {
      initial: 'آ',
      visual: 'dani',
      text: 'أرسل لكِ آدم هدية!',
      detail: 'حصلتِ على 100 نجمة ⭐',
      time: '18.11',
      key: 'gift',
    },
    { initial: 'س', text: 'قبلت سارة طلب الصداقة منكِ', time: '15.11' },
  ],

  instagram: {
    status: 'ليان · حساب عام',
    account: { name: 'layan_13', detail: 'حساب عام' },
    displayName: 'ليان 🌸',
    bio: ['🏀 كرة السلة · 🎨 الرسم', 'مغرمة بالغروب 🌅'],
    counts: { posts: 3, followers: 214, following: 187 },
    highlights: [
      {
        label: 'البحر',
        cover: 'bundled/gallery/sunset-beach.webp',
        stories: [
          { visual: 'bundled/gallery/sunset-beach.webp', date: '12.11', caption: 'غروب على البحر 🌅' },
        ],
      },
      {
        label: 'الدراسة',
        cover: 'bundled/gallery/homework.webp',
        stories: [{ visual: 'bundled/gallery/homework.webp', date: '19.11', caption: 'يوم دراسي 📚' }],
      },
      {
        label: 'رسوماتي',
        cover: 'bundled/gallery/drawing.webp',
        stories: [{ visual: 'bundled/gallery/drawing.webp', date: '17.11', caption: 'رسمة جديدة 🎨' }],
      },
    ],
    posts: [
      {
        title: 'أخيرًا صار عمري 13! 🎂',
        detail: '14.03 · منشور عام',
        key: 'birthday',
        visual: 'bundled/gallery/birthday.webp',
        likes: 48,
        comments: [
          { from: 'sara_13', text: 'كل عام وأنتِ بخير يا ليان!! 💛' },
          { from: 'jana.k', text: 'عقبال 120 سنة 🎉' },
        ],
      },
      {
        title: 'تدريب كرة سلة اليوم!',
        detail: '19.11 · منشور عام',
        visual: 'bundled/gallery/basketball.webp',
        collectible: true,
        likes: 31,
        comments: [{ from: 'leen.m', text: 'بطلة 🏀' }],
      },
      {
        title: 'غروب جميل',
        visual: 'bundled/gallery/sunset-beach.webp',
        collectible: true,
        likes: 27,
        comments: [{ from: 'sara_13', text: 'ما أجمل الألوان 😍' }],
      },
    ],
  },

  /* The gallery */
  photos: [
    { title: 'غروب على البحر', date: '12.11', place: 'شاطئ البحر', art: 'bundled/gallery/sunset-beach.webp' },
    { title: 'غروب من النافذة', date: '14.11', place: 'في البيت', art: 'bundled/gallery/sunset-window.webp' },
    { title: 'بيتزا', date: '15.11', place: 'مطعم بيتزا في المركز', art: 'bundled/gallery/pizza.webp' },
    { title: 'رسمتي', date: '17.11', place: 'في البيت', art: 'bundled/gallery/drawing.webp' },
    { title: 'جبال', date: '02.11', place: 'الرحلة السنوية', art: 'bundled/gallery/mountains.webp' },
    { title: 'القمر', date: '19.11', place: 'الشرفة', art: 'bundled/gallery/moon.webp' },
    { title: 'جدّي في الحديقة', date: '20.11', place: 'الحديقة', art: 'family/grandpa.jpg' },
    { title: 'أخي على الدراجة', date: '22.11', place: 'المنتزه', art: 'family/itai-bike.jpg' },
    {
      title: 'كعكة',
      date: '14.03',
      place: 'عيد ميلادي',
      art: 'bundled/gallery/birthday.webp',
      sharedWith: 'سارة',
    },
    { title: 'دفتر', date: '25.11', place: 'الصف', art: 'bundled/gallery/homework.webp' },
    { title: 'كرة', date: '28.11', place: 'الملعب', art: 'bundled/gallery/basketball.webp' },
    { title: 'نزهة مع أبي', date: '05.11', place: 'المنتزه', art: 'family/dad.jpg' },
    { title: 'يوم على الشاطئ', date: '08.11', place: 'شاطئ البحر', art: 'family/dad-itai-beach.jpg' },
    { title: 'قطتنا', date: '29.11', place: 'في البيت', art: 'home/cat.jpg' },
    {
      title: 'بوابة مدرسة عمر',
      date: '01.11',
      place: 'مدرسة عمر',
      art: 'home/school-gate.jpg',
    },
    { title: 'المنظر من النافذة', date: '10.11', place: 'غرفتي', art: 'home/window-street-sign.jpg' },
    { title: 'قرية من الأعلى', date: '03.11', place: 'صورة من الإنترنت', art: 'places/village-aerial.jpg' },
    { title: 'شارع هادئ', date: '03.11', place: 'صورة من الإنترنت', art: 'places/village-street.jpg' },
    { title: 'مدينة بين الجبال', date: '04.11', place: 'صورة من الإنترنت', art: 'places/mountain-town.jpg' },
    { title: 'زقاق ملوّن', date: '04.11', place: 'صورة من الإنترنت', art: 'places/alley-scooter.jpg' },
  ],
  searchablePhotos: [0, 3, 6],
  danisPhoto: 'stage-3/star-gamer12-headset.jpg',
  danisPhotoMatches: {
    title: 'وُجدت صورة مطابقة واحدة',
    match: {
      source: 'Junior Headset | Summer Campaign',
      text: 'وُجدت صورة مطابقة في إعلان لشركة سماعات.',
      key: 'stolen',
      site: 'JuniorAudio · موقع الشركة',
      visual: 'stage-3/star-gamer12-headset.jpg',
    },
  },

  notes: [
    {
      id: 'diary',
      name: 'مذكراتي',
      preview: '16.11 – اليوم',
      entries: [
        { date: '16.11', text: 'تعرّفت على شخص في اللعبة. إنه لطيف ومضحك جدًا', collectible: true },
        { date: '19.11', text: 'تدريب كرة سلة رائع. سجّلت ثلاث مرات!' },
        { date: '28.11', text: 'أن أعيد لسارة الكتاب الذي أعارتني إياه.' },
        { date: '30.11', text: 'سارة غاضبة مني. لا رغبة لي في الشرح' },
      ],
    },
    {
      id: 'hw',
      name: 'الواجبات',
      preview: 'رياضيات ص 42',
      entries: [{ text: 'رياضيات ص 42، التمارين 1–8' }, { text: 'إحضار قميص أبيض يوم الخميس' }],
    },
    {
      id: 'shop',
      name: 'للشراء',
      preview: 'دفتر، أقلام رصاص',
      entries: [{ text: 'دفتر مربعات' }, { text: 'أقلام رصاص' }, { text: 'هدية لسارة؟' }],
    },
  ],
  webHistory: [
    { query: 'كيف أحذف سجل الدردشة', time: '00:52' },
    { query: 'هل يجوز أن أخفي سرًّا عن أهلي', time: '00:55' },
    { query: 'وصفة كعك بالشوكولاتة', time: '17:10' },
    { query: 'تمرين قسمة الكسور', time: '16:22' },
    { query: 'أغانٍ جديدة 2026', time: '21:05' },
    { query: 'كيف أصل إلى المسبح البلدي', time: '11:30' },
  ],
  /* The mail (oldest first) and calls */
  records: {
    mail: [
      {
        from: 'سكرتارية المدرسة',
        subject: 'تحديث من المدرسة',
        date: '25.11',
        time: '08:30',
        collectible: true,
        body: [
          'مرحبًا بالطالبات والطلاب،',
          'يوم الخميس القادم سنخرج في رحلة للطبقة كلها. يُستحسن إحضار قبعة وقارورة ماء ووجبة خفيفة.',
          'مع التحية، سكرتارية المدرسة',
        ],
      },
      {
        from: 'المكتبة البلدية',
        subject: 'تذكير من المكتبة',
        date: '28.11',
        time: '16:05',
        body: [
          'مرحبًا ليان،',
          'الكتب التي طلبتِها بانتظارك عند مكتب الإعارة حتى يوم الأحد.',
          'يسعدنا أن نراكِ، طاقم المكتبة',
        ],
      },
      {
        from: 'Pixo',
        subject: 'نشرة الألعاب: فعالية الشتاء تبدأ',
        date: '30.11',
        time: '12:00',
        body: ['فعالية الشتاء تبدأ هذا الأسبوع!', 'العبوا كل يوم واحصلوا على جوائز مميزة.', 'فريق Pixo'],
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
    dailyAverage: '6 س 12 د',
    change: 'ارتفاع بنسبة 140% عن الشهر الماضي',
    hourlyUse: [
      1.4, 1.2, 0.6, 0, 0, 0, 0, 0.1, 0.3, 0.2, 0.1, 0.2, 0.3, 0.2, 0.4, 0.5, 0.6, 0.5, 0.6, 0.7, 0.8, 0.9, 1,
      1.1,
    ],
    nightHours: 3,
    mostUsed: 'Pixo · 3 س في اليوم',
  },

  /* The calendar: today is the day on the home screen (homeScreen.date). The week starts on Sunday */
  calendar: {
    today: '2026-12-01',
    weekdays: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
    months: [
      'كانون الثاني',
      'شباط',
      'آذار',
      'نيسان',
      'أيار',
      'حزيران',
      'تموز',
      'آب',
      'أيلول',
      'تشرين الأول',
      'تشرين الثاني',
      'كانون الأول',
    ],
    events: [
      { date: '2026-11-26', title: 'رحلة الطبقة', time: '08:00', color: '#3FC0B2' },
      { date: '2026-12-03', title: 'امتحان رياضيات', time: '08:30', color: '#E0675A' },
      { date: '2026-12-07', title: 'تدريب كرة السلة', time: '17:00', color: '#F2A93B' },
      { date: '2026-12-10', title: 'إعادة كتاب إلى المكتبة', color: '#459FE4' },
      { date: '2026-12-14', title: 'لقاء مع سارة', time: '16:00', color: '#8863D9' },
      { date: '2026-12-21', title: 'حصة رسم', time: '17:30', color: '#D65391' },
    ],
  },
  settings: [
    {
      title: 'الخصوصية',
      rows: [
        { title: 'حساب خاص', detail: 'الأصدقاء فقط يرون المنشورات', isOn: true },
        { title: 'من يمكنه مراسلتي', detail: 'الجميع' },
      ],
    },
    {
      title: 'عام',
      rows: [
        { title: 'الوضع الليلي', detail: 'من 22:00', isOn: true },
        { title: 'الإشعارات', detail: 'كلها مفعّلة', isOn: true },
      ],
    },
  ],

  /* The description a screen reader reads, for each photo */
  images: {
    'bundled/noa-profile.webp':
      'فتاة مبتسمة بزي مدرسة التاج. على سترتها وعلى الراية خلفها شعار المدرسة: تاج وكتاب مفتوح',
    'bundled/gallery/basketball.webp': 'كرة سلة على ملعب إسفلتي، وخلفها سلة',
    'bundled/gallery/birthday.webp': 'كعكة عيد ميلاد عليها شمعتا الرقم 13 وكتابة NOA',
    'bundled/gallery/drawing.webp': 'رسمة ملوّنة لغروب على البحر، في دفتر رسم',
    'bundled/gallery/homework.webp': 'يد تكتب تمارين في دفتر مربعات',
    'bundled/gallery/moon.webp': 'هلال رفيع في سماء داكنة فوق الأشجار',
    'bundled/gallery/mountains.webp': 'منظر جبال حرجية من نقطة مراقبة',
    'bundled/gallery/pizza.webp': 'بيتزا كاملة في علبة كرتون',
    'bundled/gallery/sunset-beach.webp': 'غروب فوق البحر، والشمس تلامس الماء',
    'bundled/gallery/sunset-window.webp': 'غروب برتقالي من خلال النافذة، فوق الأسطح',
    'family/grandpa.jpg': 'الجد يسقي الأصص في الحديقة',
    'family/itai-bike.jpg': 'ولد يرتدي خوذة ويركب دراجة',
    'family/dad.jpg': 'الأب يحضّر نزهة تحت شجرة',
    'family/dad-itai-beach.jpg': 'أب وولد يبنيان قلعة رمل على الشاطئ',
    'home/cat.jpg': 'قطة برتقالية نائمة على السرير',
    'home/school-gate.jpg': 'بوابة مدرسة عليها لافتة باسم المدرسة بالعبرية: مدرسة المتفوقين في أشكلون',
    'home/window-street-sign.jpg': 'منظر من النافذة: لافتة شارع وبيت رقم 27',
    'places/village-aerial.jpg': 'قرية بأسطح حمراء، صورة من الأعلى',
    'places/village-street.jpg': 'شارع هادئ ببيوت منخفضة',
    'places/mountain-town.jpg': 'شارع رئيسي في بلدة صغيرة، وخلفه جبل مكسو بالثلج',
    'places/alley-scooter.jpg': 'زقاق ملوّن فيه دراجة نارية صغيرة',
    'stage-3/star-gamer12-profile.jpg': 'شاب مبتسم على خلفية زرقاء',
    'stage-3/star-gamer12-headset.jpg': 'شاب مبتسم يضع سماعات ألعاب',
    'stage-3/star-gamer12-headset-close.jpg': 'شاب مبتسم يضع سماعات ألعاب، عن قرب',
    'stage-3/reverse-image-search.jpg': 'بحث بالصورة: الصورة نفسها في إعلان لشركة سماعات',
    'stage-3/gaming-desk.jpg': 'محطة ألعاب فيها شاشة ولوحة مفاتيح وسماعات',
    'stage-3/coins-card.jpg': 'بطاقة هدية فيها 1,000 قطعة نقدية للعبة',
    'stage-3/free-skins.jpg': 'معاينة رابط: أزياء مجانية للعبة',
    'stage-3/package-from-star-gamer12.jpg': 'طرد في البريد، المرسل: star_gamer12',
    'stage-3/adult-hands-keyboard.jpg': 'يدا شخص بالغ على لوحة مفاتيح',
  },

  /* ===== The investigation ===== */
  pairs: [
    {
      a: 'gift',
      b: 'guilt',
      answer: 'يستخدم آدم الهدية ليجعل ليان تشعر بأنها مدينة له بشيء، وليضغط عليها.',
      wrong: [
        'الهدية تثبت أن آدم صديق حقيقي.',
        'آدم يطلب من ليان أن تعيد له النجوم.',
        'ليان طلبت من آدم أن يرسل لها هدية.',
      ],
    },
    {
      a: 'profile',
      b: 'schoolMsg',
      answer: 'ربما عرف آدم في أي مدرسة تدرس ليان من صورة ملفها الشخصي.',
      wrong: [
        'ليان أخبرت آدم في أي مدرسة تدرس.',
        'آدم يدرس في مدرسة ليان نفسها.',
        'سارة أخبرت آدم أين تدرس ليان.',
      ],
    },
    {
      a: 'daniPhoto',
      b: 'stolen',
      answer: 'صورة الملف الشخصي لآدم موجودة أيضًا في مكان آخر على الإنترنت، لذلك لا تثبت هويته الحقيقية.',
      wrong: [
        'آدم هو العارض الذي يظهر في الإعلان.',
        'الإعلان يثبت أن عمر آدم 15 سنة.',
        'آدم يعمل في شركة السماعات.',
      ],
    },
    {
      a: 'birthday',
      b: 'birthdayMsg',
      answer: 'ربما عرف آدم تاريخ عيد ميلاد ليان من المنشور العام على Instagram.',
      wrong: [
        'آدم وليان وُلدا في اليوم نفسه.',
        'ليان أخبرت آدم عن عيد ميلادها في رسالة.',
        'سارة دعت آدم إلى عيد الميلاد.',
      ],
    },
    {
      a: 'draft',
      b: 'help',
      answer: 'تدرك ليان أن شيئًا في هذه العلاقة يجعلها تشعر بعدم الارتياح، وتحاول طلب المساعدة.',
      wrong: [
        'ليان أرسلت المسودة إلى أمها.',
        'سارة طلبت من ليان المساعدة في الواجبات.',
        'ليان قررت ألّا تخبر أحدًا.',
      ],
    },
    {
      a: 'secret',
      b: 'move',
      answer: 'يحاول آدم إخفاء علاقته بليان، وأن يصعّب على الآخرين معرفة ما يحدث بينهما.',
      wrong: [
        'آدم يريد الانتقال إلى تطبيق فيه ألعاب أفضل.',
        'أهل ليان يعرفون بالعلاقة من قبل.',
        'آدم يحاول مساعدة ليان على حماية خصوصيتها.',
      ],
    },
  ],
  /* QueenB's guiding questions */
  hints: {
    byPair: {
      gift: 'هل هناك علاقة بين الهدية وبين ما كتبه آدم بعدها؟',
      profile: 'كيف استطاع آدم أن يعرف في أي مدرسة تدرس ليان؟',
      daniPhoto: 'هل يمكن أن نعرف بالتأكيد من يظهر في صورة الملف الشخصي؟',
      birthday: 'هل ذكر أحد عيد الميلاد في مكان آخر؟',
      draft: 'هل حاولت ليان طلب المساعدة من شخص آخر أيضًا؟',
      secret: 'هل هناك رسالة أخرى تحاول إخفاء العلاقة؟',
    },
    otherPair: 'هل هناك عنصر في تطبيق آخر يمكن أن يفسّر المعلومة التي جمعتِها؟',
    noPair: 'جرّبي أن تربطي بين عنصرين وفكّري ماذا يعلّماننا معًا.',
  },
  conclusion: [
    'ليس كل من يلطف معنا على الإنترنت هو بالضرورة من يدّعي أنه هو. الهدايا والضغط وطلبات حفظ الأسرار قد تكون علامات تحذير.',
    'إذا جعلنا شيء نشعر بعدم الارتياح، يحق لنا أن نوقف المحادثة ونلجأ إلى شخص بالغ نثق به.',
  ],

  /* ===== The brief and the end ===== */
  brief: {
    tag: 'ملف تحقيق 01',
    title: 'هاتف ليان',
    messageFrom: 'رسالة من سارة',
    message: [
      'تعرّفت ليان على شخص عبر الإنترنت، ومؤخرًا تبدو قلقة. وافقت على أن نفحص هاتفها. هل تستطيعون المساعدة؟',
    ],
    steps: [
      'تفقّدوا التطبيقات في الهاتف.',
      'اسحبوا الأدلة إلى لوحة التحقيق.',
      'اربطوا بين دليلين واختاروا التفسير الصحيح.',
    ],
  },
  end: { title: 'حُلّ ملف التحقيق!' },

  /* ===== The phone of a unit in the template =====
     The same as in ../he/phone-investigation.ts, with the same IDs, in Arabic. Everyday life only: nothing in it goes
     on the board. Written without the owner's name and without addressing them as a boy or a girl */
  otherUnits: {
    owner: 'صاحب الهاتف',
    from: 'رقم غير محفوظ',
    days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'أمس', 'اليوم'],
    colors: ['var(--phone-avatar)', '#FFD95A', '#A2EADF', '#E4DBFF', '#CFF5EE'],
    brief: { tag: 'ملف تحقيق', messageFrom: 'رسالة من QueenB' },
    inOrder: {
      answer: 'العنصران جزء من النمط نفسه، ومعًا يُظهران أن هناك شيئًا ليس على ما يرام.',
      wrong: [
        'لا علاقة بين العنصرين.',
        'هذه مجرد صدفة، ولا سبب للقلق.',
        'واحد منهما فقط مهم، والآخر لا معنى له.',
      ],
    },
    phone: {
      clock: '21:47',
      homeScreen: { date: 'الثلاثاء · 1.12', temperature: '18°', weather: 'غائم جزئيًا' },
      apps: [
        { id: 'msgs', name: 'الرسائل', color: '#3FC0B2' },
        { id: 'pixo', name: 'Pixo', color: '#8A6EE8' },
        { id: 'gallery', name: 'المعرض', color: '#FFD95A' },
        { id: 'search', name: 'البحث بالصورة', color: '#fff' },
        { id: 'notes', name: 'الملاحظات', color: '#FFE680' },
        { id: 'web', name: 'المتصفح', color: '#26A396' },
        { id: 'time', name: 'وقت الشاشة', color: '#A2EADF' },
        { id: 'settings', name: 'الإعدادات', color: '#B8B2C6' },
        { id: 'instagram', name: 'Instagram', color: '#7354D1' },
        { id: 'mail', name: 'البريد', color: '#A2EADF' },
        { id: 'calls', name: 'المكالمات', color: '#3FC0B2' },
        { id: 'calendar', name: 'التقويم', color: '#fff' },
      ],
      dock: ['msgs', 'gallery', 'web', 'settings'],
      threads: [
        {
          id: 'class',
          name: 'صفّنا',
          initial: 'ص',
          color: '#CFF5EE',
          preview: 'جود: ألوان غواش وفرشاة',
          time: '16:22',
          days: [
            {
              date: '24.11',
              messages: [
                { text: 'ميار: هل يعرف أحد ماذا نحضر غدًا لحصة الفنون؟', time: '16:21' },
                { text: 'جود: ألوان غواش وفرشاة', time: '16:22' },
              ],
            },
          ],
        },
        {
          id: 'mom',
          name: 'أمي',
          initial: 'أ',
          color: '#E4DBFF',
          preview: 'الحصة اليوم في الخامسة، صح؟',
          time: '17:32',
          days: [
            {
              date: '25.11',
              messages: [
                { text: 'هل اشتريت الخبز في الطريق؟', time: '17:20' },
                { text: 'نعم', time: '17:31', mine: true },
                { text: 'الحصة اليوم في الخامسة، صح؟', time: '17:32' },
              ],
            },
          ],
        },
        {
          id: 'grandma',
          name: 'جدتي',
          initial: 'ج',
          color: '#FFD95A',
          preview: 'بانتظاركم يوم الجمعة ❤️',
          time: '19:05',
          days: [
            {
              date: '23.11',
              messages: [
                { text: 'خبزت كعكًا، بانتظاركم يوم الجمعة ❤️', time: '19:04' },
                { text: 'رائع!! 😋', time: '19:05', mine: true },
              ],
            },
          ],
        },
      ],
      myProfile: {
        name: '',
        detail: 'ملف للأصدقاء فقط',
        title: '',
        bio: 'ألعاب · موسيقى · رسم',
        stats: { days: 280, friends: 47, posts: 4 },
      },
      profiles: {
        shir: {
          name: 'ريم',
          title: 'ريم، 13',
          bio: 'سباحة · أفلام · أصدقاء',
          stats: { days: 300, friends: 52, posts: 6 },
          about: 'تحب تصوير الغروب',
          posts: 'بيتزا مع الأصدقاء 🍕',
        },
      },
      pixoNotifications: [
        { initial: 'ر', text: 'أعجبت ريم بصورتك', time: '20.11' },
        { initial: 'P', text: 'وصلت إلى المستوى 12 في اللعبة! 🏆', time: '18.11' },
      ],
      instagram: {
        status: 'حساب عام',
        account: { name: 'my.day.13', detail: 'حساب عام' },
        displayName: '',
        bio: ['🎨 رسم · 🎵 موسيقى', 'الغروب هو الأجمل 🌅'],
        counts: { posts: 2, followers: 186, following: 203 },
        highlights: [
          {
            label: 'البحر',
            cover: 'bundled/gallery/sunset-beach.webp',
            stories: [
              { visual: 'bundled/gallery/sunset-beach.webp', date: '12.11', caption: 'غروب على البحر 🌅' },
            ],
          },
          {
            label: 'رسومات',
            cover: 'bundled/gallery/drawing.webp',
            stories: [{ visual: 'bundled/gallery/drawing.webp', date: '17.11', caption: 'رسمة جديدة 🎨' }],
          },
        ],
        posts: [
          {
            title: 'سهرة بيتزا 🍕',
            detail: '15.11 · منشور عام',
            visual: 'bundled/gallery/pizza.webp',
            likes: 29,
            comments: [{ from: 'swim_13', text: 'من دوني؟! 😅' }],
          },
          {
            title: 'غروب جميل',
            detail: '12.11 · منشور عام',
            visual: 'bundled/gallery/sunset-beach.webp',
            likes: 34,
            comments: [{ from: 'colors.k', text: 'ما أجمل الألوان 😍' }],
          },
        ],
      },
      photos: [
        {
          title: 'غروب على البحر',
          date: '12.11',
          place: 'شاطئ البحر',
          art: 'bundled/gallery/sunset-beach.webp',
        },
        {
          title: 'غروب من النافذة',
          date: '14.11',
          place: 'في البيت',
          art: 'bundled/gallery/sunset-window.webp',
        },
        { title: 'بيتزا', date: '15.11', place: 'مطعم بيتزا في المركز', art: 'bundled/gallery/pizza.webp' },
        { title: 'رسمتي', date: '17.11', place: 'في البيت', art: 'bundled/gallery/drawing.webp' },
        { title: 'جبال', date: '02.11', place: 'الرحلة السنوية', art: 'bundled/gallery/mountains.webp' },
        { title: 'القمر', date: '19.11', place: 'الشرفة', art: 'bundled/gallery/moon.webp' },
        { title: 'جدّي في الحديقة', date: '20.11', place: 'الحديقة', art: 'family/grandpa.jpg' },
        { title: 'دفتر', date: '25.11', place: 'الصف', art: 'bundled/gallery/homework.webp' },
        { title: 'كرة', date: '28.11', place: 'الملعب', art: 'bundled/gallery/basketball.webp' },
        { title: 'نزهة مع أبي', date: '05.11', place: 'المنتزه', art: 'family/dad.jpg' },
        { title: 'قطتنا', date: '29.11', place: 'في البيت', art: 'home/cat.jpg' },
      ],
      searchablePhotos: [0, 3, 6],
      notes: [
        {
          id: 'diary',
          name: 'اليوميات',
          preview: '20.11 – اليوم',
          entries: [
            { date: '20.11', text: 'قضينا وقتًا ممتعًا عند جدي وجدتي.' },
            { date: '24.11', text: 'إنهاء مشروع العلوم حتى يوم الخميس.' },
          ],
        },
        {
          id: 'hw',
          name: 'الواجبات',
          preview: 'رياضيات ص 42',
          entries: [{ text: 'رياضيات ص 42، التمارين 1–8' }, { text: 'إحضار قميص أبيض يوم الخميس' }],
        },
        {
          id: 'shop',
          name: 'للشراء',
          preview: 'دفتر، أقلام رصاص',
          entries: [{ text: 'دفتر مربعات' }, { text: 'أقلام رصاص' }, { text: 'هدية لجدتي' }],
        },
      ],
      webHistory: [
        { query: 'وصفة كعك بالشوكولاتة', time: '17:10' },
        { query: 'تمرين قسمة الكسور', time: '16:22' },
        { query: 'أغانٍ جديدة 2026', time: '21:05' },
        { query: 'كيف أصل إلى المسبح البلدي', time: '11:30' },
      ],
      records: {
        mail: [
          {
            from: 'سكرتارية المدرسة',
            subject: 'تحديث من المدرسة',
            date: '25.11',
            time: '08:30',
            body: [
              'مرحبًا بالطالبات والطلاب،',
              'يوم الخميس القادم سنخرج في رحلة للطبقة كلها. يُستحسن إحضار قبعة وقارورة ماء ووجبة خفيفة.',
              'مع التحية، سكرتارية المدرسة',
            ],
          },
          {
            from: 'المكتبة البلدية',
            subject: 'تذكير من المكتبة',
            date: '28.11',
            time: '16:05',
            body: [
              'مرحبًا،',
              'الكتب المطلوبة بانتظارك عند مكتب الإعارة حتى يوم الأحد.',
              'مع التحية، طاقم المكتبة',
            ],
          },
          {
            from: 'Pixo',
            subject: 'نشرة الألعاب: فعالية الشتاء تبدأ',
            date: '30.11',
            time: '12:00',
            body: ['فعالية الشتاء تبدأ هذا الأسبوع!', 'العبوا كل يوم واحصلوا على جوائز مميزة.', 'فريق Pixo'],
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
        dailyAverage: '2 س 40 د',
        change: 'انخفاض بنسبة 5% عن الأسبوع الماضي',
        hourlyUse: [
          0, 0, 0, 0, 0, 0, 0, 0.2, 0.3, 0.1, 0.1, 0.2, 0.3, 0.2, 0.5, 0.6, 0.7, 0.6, 0.8, 0.9, 0.7, 0.5, 0.2,
          0,
        ],
        nightHours: 0,
        mostUsed: 'الرسائل · 50 د في اليوم',
      },
      calendar: {
        today: '2026-12-01',
        weekdays: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
        months: [
          'كانون الثاني',
          'شباط',
          'آذار',
          'نيسان',
          'أيار',
          'حزيران',
          'تموز',
          'آب',
          'أيلول',
          'تشرين الأول',
          'تشرين الثاني',
          'كانون الأول',
        ],
        events: [
          { date: '2026-11-26', title: 'رحلة الطبقة', time: '08:00', color: '#3FC0B2' },
          { date: '2026-12-03', title: 'امتحان رياضيات', time: '08:30', color: '#E0675A' },
          { date: '2026-12-04', title: 'زيارة جدتي', color: '#8863D9' },
          { date: '2026-12-10', title: 'إعادة كتاب إلى المكتبة', color: '#459FE4' },
          { date: '2026-12-21', title: 'حصة رسم', time: '17:30', color: '#D65391' },
        ],
      },
      settings: [
        {
          title: 'الخصوصية',
          rows: [
            { title: 'حساب خاص', detail: 'الأصدقاء فقط يرون المنشورات', isOn: false },
            { title: 'من يمكنه مراسلتي', detail: 'جهات الاتصال' },
          ],
        },
        {
          title: 'عام',
          rows: [
            { title: 'الوضع الليلي', detail: 'من 22:00', isOn: true },
            { title: 'الإشعارات', detail: 'كلها مفعّلة', isOn: true },
          ],
        },
      ],
    },
  },
};
