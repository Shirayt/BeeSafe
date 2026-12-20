import { GAME_GUIDES } from '@beesafe/shared';
import type { PhoneFeedText } from '../types.ts';

/* The stage names, goals, instructions and hints are shared with the server (@beesafe/shared GAME_GUIDES) */
const guides = GAME_GUIDES.ar;

/* Stage 1 for the unit "feed", in Arabic: Nour's phone (Noy in Hebrew) and her feed. The clues, the keys, the lock
   code and the numbers are the same as in ../he/phone-feed.ts. Names: Noy → نور, Adi → ريم, Ori → يوسف,
   Yael → جنى, Michal → ملك, Yonatan → سامي */
export const phoneFeed: PhoneFeedText = {
  clues: {
    edited: {
      app: 'pixo',
      title: 'ماذا بقي خارج الإطار؟',
      why: 'لهذا المنشور اختاروا صورة واحدة من بين 30 وأضافوا فلاتر. نور ترى النتيجة، من دون الفوضى المحيطة.',
    },
    highlight: {
      app: 'pixo',
      title: 'لحظة واحدة فقط اختيرت',
      why: 'المنشور يُظهر الغروب من عطلة كاملة. أيام المطر الأربعة بقيت خارج الصورة.',
    },
    ad: {
      app: 'pixo',
      title: 'إعلان متنكّر',
      why: '"مموَّل" بأحرف صغيرة. شخص ما حصل على مال كي ترغبي في هذا.',
    },
    algo: {
      app: 'pixo',
      title: 'الخوارزمية تجلب المزيد',
      why: 'في Pixo، الوقت الذي توقفت فيه نور عند منشورات مشابهة هو من الإشارات التي يستخدمها الموجز ليقترح المزيد.',
    },
    deleted: {
      app: 'pixo',
      tab: 'me',
      title: 'منشورات أُخفيت',
      why: 'أخفت نور 6 منشورات حصلت على أقل من 15 إعجابًا. العدد أثّر على ما اختارت أن تُبقيه في ملفها.',
    },
    likes: {
      app: 'pixo',
      tab: 'act',
      title: 'تفقّد الإعجابات بلا توقف',
      why: '52 مرة في اليوم. كل إعجاب هو سبب آخر للعودة.',
    },
    validation: {
      app: 'msgs',
      title: 'تبحث عن قبول من الخارج',
      why: 'نور تسأل الآخرين إن كانت جيدة، حسب عدد الإعجابات.',
    },
    compare: {
      app: 'notes',
      title: 'مقارنة مستمرة',
      why: '"الجميع حياتهم مثالية، إلا أنا". تقارن حياتها بأفضل لحظات الآخرين.',
    },
    night: {
      app: 'time',
      title: 'التمرير في الليل',
      why: 'النشاط في Pixo بعد منتصف الليل يُظهر لنور متى تستمر في التمرير. هذا وقت يمكن أن تختار فيه استراحة.',
    },
    takes: {
      app: 'gallery',
      title: '23 صورة لمنشور واحد',
      why: 'نور أيضًا اختارت صورة واحدة لقهوتها. من يرى المنشور يرى لحظة واحدة، من دون كل المحاولات التي سبقتها.',
    },
  },

  clock: '23:58',
  lockScreen: {
    code: '2208',
    date: 'الأربعاء، 2 كانون الأول',
    notices: [
      { from: 'Pixo', text: '3 أشخاص أُعجبوا بمنشورك' },
      { from: 'Pixo', text: 'أُعجبت جنى بمنشورك' },
    ],
    hint: 'تلميح من الملف: يوم وشهر عيد الميلاد',
    wrongCode: 'راجعي ملف التحقيق مرة أخرى: اليوم والشهر، أربعة أرقام.',
    opened: 'عيد ميلاد نور. رمز سهل التخمين.',
  },
  homeScreen: { date: 'الأربعاء · 2.12', screenTime: '6 س 40 د' },
  apps: [
    { id: 'pixo', name: 'Pixo', color: '#8A6EE8', badge: 12 },
    { id: 'msgs', name: 'الرسائل', color: '#3FC0B2', badge: 2 },
    { id: 'gallery', name: 'المعرض', color: '#FFD95A' },
    { id: 'notes', name: 'الملاحظات', color: '#FFE680' },
    { id: 'web', name: 'المتصفح', color: '#26A396' },
    { id: 'time', name: 'وقت الشاشة', color: '#A2EADF' },
    { id: 'notif', name: 'الإشعارات', color: '#FB8C69', badge: 31 },
    { id: 'settings', name: 'الإعدادات', color: '#B8B2C6' },
  ],
  dock: ['pixo', 'msgs', 'gallery', 'settings'],

  /* ===== Pixo ===== */
  posts: [
    {
      account: 'life.perfect',
      initial: 'L',
      color: '#E4DBFF',
      detail: '48K متابِع',
      image: 'desk',
      rawImage: 'deskRaw',
      caption: 'صباح مثالي، مثل كل يوم',
      likes: '12.4K',
      behindTheScenes: {
        text: 'خارج الإطار: مغسلة مليئة بالصحون وملابس على الأرض. صُوّرت 30 مرة، و3 فلاتر',
        clue: 'edited',
      },
      reason: { text: 'لأنكِ تتابعين هذا الحساب' },
    },
    {
      account: 'ريم',
      initial: 'ر',
      color: '#CFF5EE',
      detail: 'صديقة',
      image: 'drawing',
      rawImage: 'drawing',
      caption: 'أخيرًا أنهيت الرسمة!',
      likes: '31',
      behindTheScenes: {
        text: 'صُوّرت مرة واحدة، من دون تعديل',
        ordinary: 'ليس كل منشور معدّلًا. منشور ريم حقيقي.',
      },
      reason: { text: 'لأن ريم صديقتك' },
    },
    {
      account: 'travel.dream',
      initial: 'T',
      color: '#A2EADF',
      detail: '120K متابِع',
      image: 'beach',
      rawImage: 'beachRaw',
      caption: 'أجمل عطلة على الإطلاق',
      likes: '20.1K',
      behindTheScenes: {
        text: 'قبل الفلتر: سماء رمادية. في أربعة من الأيام الخمسة كان المطر يهطل',
        clue: 'highlight',
      },
      reason: { text: 'لأنكِ توقفتِ 8 ثوانٍ عند منشور مشابه أمس، و14 مرة أخرى هذا الأسبوع', clue: 'algo' },
    },
    {
      account: 'glow.shop',
      initial: 'G',
      color: '#E0CCFF',
      detail: 'مموَّل',
      sponsored: true,
      image: 'bottle',
      rawImage: 'bottle',
      caption: 'المنتج الذي سيغيّر حياتك. اليوم فقط خصم 40%!',
      likes: '3.2K',
      behindTheScenes: {
        text: 'الحساب حصل على مال مقابل المنشور. كلمة "مموَّل" مكتوبة بأحرف صغيرة',
        clue: 'ad',
      },
      reason: {
        text: 'لأن عمرك بين 13 و17 وتهتمين بالتصميم',
        ordinary: 'هكذا تُوجَّه الإعلانات حسب العمر والاهتمامات. ابحثي في المنشور نفسه عمّا هو حقًا.',
      },
    },
    {
      account: 'قطة يوسف',
      initial: 'ي',
      color: '#FFF3C4',
      detail: 'زميل من الصف',
      image: 'cat',
      rawImage: 'cat',
      caption: 'قيلولة الظهيرة',
      likes: '54',
      behindTheScenes: {
        text: 'من دون تعديل. مجرد قطة لطيفة',
        ordinary: 'ليس كل شيء على الإنترنت مزيّفًا. هذه مجرد قطة.',
      },
      reason: { text: 'لأن يوسف صديقك' },
    },
    {
      account: 'party.queen',
      initial: 'P',
      color: '#FFD95A',
      detail: '89K متابِع',
      image: 'cake',
      rawImage: 'cakeRaw',
      caption: 'أكثر يوم مثالي في الحياة',
      likes: '9.8K',
      behindTheScenes: {
        text: 'بعد التصوير: أُعيدت الزينة إلى المتجر، وغادر معظم الضيوف بعد ساعة',
        clue: 'highlight',
      },
      reason: { text: 'لأن كثيرين في عمرك توقفوا عند هذا المنشور', ordinary: 'هذا تفسير عادي لمنشور رائج.' },
    },
  ],
  profile: {
    name: 'نور',
    initial: 'ن',
    stats: { posts: 9, followers: 214, following: 380 },
    photos: [0, 6, 9, 3, 10, 5],
    archive: { title: '6 منشورات مخفية', detail: 'أُخفيت لأنها حصلت على أقل من 15 إعجابًا', clue: 'deleted' },
  },
  activity: {
    items: [
      { text: 'أُعجبت جنى بمنشورك', time: '2 د' },
      { text: '3 أشخاص أُعجبوا بمنشورك', time: '8 د' },
      { text: 'علّقت ريم: "رائع!"', time: '15 د' },
      { text: 'بدأ يوسف بمتابعتك', time: 'ساعة' },
    ],
    checks: { title: 'تفقّدتِ النشاط 52 مرة اليوم', detail: 'من "وقتك على Pixo"', clue: 'likes' },
  },

  /* ===== The other apps ===== */
  threads: [
    {
      id: 'adi',
      name: 'ريم',
      initial: 'ر',
      color: '#CFF5EE',
      preview: 'لماذا تعدّين الإعجابات أصلًا؟',
      time: '22:10',
      unread: 1,
      days: [
        {
          date: 'أمس',
          messages: [
            { text: 'هل تأتين غدًا إلى حصة الرسم؟', time: '17:02', ordinary: 'دعوة عادية بين صديقتين.' },
            {
              text: 'لا أعرف، ليست لي طاقة',
              time: '19:44',
              mine: true,
              ordinary: 'تعب. هذه ليست القصة بعد. تابعي القراءة.',
            },
          ],
        },
        {
          date: 'اليوم',
          messages: [
            {
              text: 'قولي لي بصراحة، منشوري سيئ فعلًا؟ 9 إعجابات فقط...',
              time: '22:06',
              mine: true,
              clue: 'validation',
            },
            {
              text: 'ماذا؟ إنه رائع! لماذا تعدّين الإعجابات أصلًا؟',
              time: '22:10',
              ordinary: 'ريم تشجّعها. هذا ردّ صديقة جيدة.',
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
      preview: 'الساعة 12 ليلًا...',
      time: '00:02',
      days: [
        {
          date: 'اليوم',
          messages: [
            {
              text: 'نور، الساعة 12 ليلًا. أطفئي الهاتف',
              time: '00:02',
              ordinary: 'الأم انتبهت إلى الساعة. وقت الشاشة سيكشف أكثر.',
            },
            { text: 'لحظة واحدة', time: '00:03', mine: true },
          ],
        },
      ],
    },
    {
      id: 'class',
      name: 'تاسع 1 · الصف',
      initial: 'ت1',
      color: '#CFF5EE',
      preview: 'ملك: من يأتي ليلعب الكرة؟',
      time: '16:20',
      days: [
        {
          date: 'اليوم',
          messages: [
            { text: 'سامي: هل عندنا غدًا امتحان تاريخ؟', time: '14:01', ordinary: 'سؤال عادي في المجموعة.' },
            { text: 'ملك: من يأتي ليلعب الكرة بعد الظهر؟', time: '16:20', ordinary: 'دعوة عادية.' },
          ],
        },
      ],
    },
  ],
  photos: [
    { title: 'غروب على البحر', date: '12.11', place: 'الشاطئ' },
    { title: 'قطة يوسف', date: '14.11', place: 'عند يوسف' },
    { title: 'بيتزا', date: '15.11', place: 'مطعم بيتزا' },
    { title: 'رسمتي', date: '17.11', place: 'في البيت' },
    { title: 'جبال', date: '02.11', place: 'الرحلة السنوية' },
    { title: 'نجوم', date: '19.11', place: 'الشرفة' },
    { title: 'زهور', date: '20.11', place: 'الحديقة' },
    { title: 'دراجة', date: '22.11', place: 'المنتزه' },
    { title: 'كعكة', date: '23.11', place: 'عيد ميلاد' },
    { title: 'دفتر', date: '25.11', place: 'الصف' },
    { title: 'مطر', date: '27.11', place: 'النافذة' },
  ],
  photoBurst: {
    title: 'قهوة الصباح',
    date: '29.11',
    count: 23,
    taken: '23 صورة للكوب نفسه',
    posted: 'واحدة منها، مع فلتر',
    deleted: 22,
    clue: 'takes',
  },
  notes: [
    {
      id: 'diary',
      name: 'مذكراتي',
      preview: '10.11 – اليوم',
      entries: [
        { date: '10.11', text: 'كان يومًا ممتعًا في حصة الرسم. ضحكت أنا وريم طوال الطريق إلى البيت' },
        {
          date: '19.11',
          text: 'نشرت رسمة وحصلت على 12 إعجابًا فقط. حذفتها',
          ordinary: 'حزين، ومرتبط بالقصة. لكن دليلًا أوضح ينتظر لاحقًا في المذكرات.',
        },
        { date: '27.11', text: 'ظللت أمرّر حتى الثانية ليلًا. الجميع حياتهم مثالية، إلا أنا', clue: 'compare' },
        {
          date: '02.12',
          text: 'ربما أنا ببساطة لست مثيرة للاهتمام بما يكفي',
          ordinary: 'فكرة صعبة. من المهم الانتباه إليها، وهي نتيجة لما وجدتِه في المذكرات.',
        },
      ],
    },
    {
      id: 'art',
      name: 'أفكار للرسم',
      preview: 'بحر، قطة، غابة',
      entries: [
        { text: 'أرسم البحر من الرحلة' },
        { text: 'قطة على حافة النافذة' },
        { text: 'غابة تحت المطر' },
      ],
    },
  ],
  searches: [
    { query: 'كيف أحصل على إعجابات أكثر', time: '23:40', clue: 'validation' },
    { query: 'أجمل فلتر للصور', time: '23:52' },
    { query: 'وصفة كعك بالشوكولاتة', time: '17:10' },
    { query: 'أسئلة مراجعة لامتحان التاريخ', time: '16:22' },
    { query: 'أفكار لرسم سهل', time: '18:05' },
  ],
  notifications: [
    {
      from: 'Pixo',
      text: '31 إشعار إعجاب اليوم · تفقّدتِ التطبيق 52 مرة',
      time: '22:30',
      clue: 'likes',
    },
    { from: 'الطقس', text: 'غدًا: 19°، صافٍ', time: '07:00' },
    { from: 'ريم', text: 'لماذا تعدّين الإعجابات أصلًا؟', time: '22:10' },
    { from: 'مجموعة الصف', text: 'ملك: من يأتي ليلعب الكرة؟', time: '16:20' },
    { from: 'أمي', text: 'الساعة 12 ليلًا...', time: '00:02' },
  ],
  screenTime: {
    dailyAverage: '6 س 40 د',
    detail: 'منها 4 ساعات على Pixo',
    hourlyUse: [
      1.4, 1.3, 0.5, 0, 0, 0, 0, 0.1, 0.2, 0.1, 0.1, 0.2, 0.3, 0.2, 0.4, 0.6, 0.7, 0.6, 0.7, 0.8, 0.9, 1, 1.1,
      1.2,
    ],
    nightHours: 3,
    clue: 'night',
  },
  settings: [
    {
      title: 'Pixo',
      rows: [
        {
          title: 'إظهار عدد الإعجابات',
          detail: 'يظهر في كل منشور',
          isOn: true,
          ordinary: 'يمكن تغيير هذا. سنعود إليه في النهاية.',
        },
        {
          title: 'تذكير بالاستراحة',
          detail: 'مطفأ',
          isOn: false,
          ordinary: 'يمكن تفعيل هذا. سنعود إليه في النهاية.',
        },
        { title: 'حساب خاص', detail: 'مفعّل', isOn: true },
      ],
    },
    { title: 'عام', rows: [{ title: 'الوضع الليلي', detail: 'مطفأ', isOn: false }] },
  ],
  ordinary: {
    post: 'يبدو هذا عاديًا.',
    reason: 'هذا تفسير عادي.',
    profilePhoto: 'منشور عادي لنور.',
    activity: 'إشعار عادي. تفقّدي ما يحدث حول الإعجابات.',
    photo: 'صورة عادية من حياة نور.',
    note: 'كتابة عادية.',
    search: 'بحث عادي تمامًا.',
    notification: 'إشعار عادي.',
    dailyAverage: 'المجموع مرتفع، لكن تفقّدي في أي ساعات.',
    setting: 'إعداد عادي.',
  },

  /* ===== Fixing the feed ===== */
  actions: [
    {
      id: 'mute',
      title: 'كتم 4 حسابات "مثالية"',
      detail: 'لا تُحذف، فقط لا تظهر في الموجز',
      effect: 20,
    },
    { id: 'hobby', title: 'متابعة حسابات رسم وطبخ', detail: 'أشياء تحبها نور فعلًا', effect: 15 },
    {
      id: 'more',
      title: 'متابعة حسابات مثالية أخرى، للتعلّم منها',
      effect: -15,
      harmful: true,
      why: 'مقارنة أكثر تجلب شعورًا أسوأ، والخوارزمية ستجلب المزيد من الشيء نفسه.',
    },
    { id: 'likes', title: 'إخفاء أعداد الإعجابات', detail: 'إعداد واحد في Pixo', effect: 15 },
    {
      id: 'del',
      title: 'حذف كل منشور لا يصل إلى 20 إعجابًا',
      effect: -15,
      harmful: true,
      why: 'هكذا تقرّر الإعجابات كم تساوي نور.',
    },
    { id: 'break', title: 'تذكير بالاستراحة بعد 30 دقيقة', detail: 'Pixo يوقفها بلطف', effect: 10 },
    { id: 'night', title: 'لا شاشات بعد 22:00', detail: 'الهاتف يُشحن خارج الغرفة', effect: 15 },
    {
      id: 'filter',
      title: 'نشر الصور مع فلتر فقط',
      effect: -10,
      harmful: true,
      why: 'هكذا تضيف نور بنفسها المزيد من "المثالية" إلى موجز الآخرين.',
    },
    { id: 'talk', title: 'التحدث مع ريم عن المشاعر', detail: 'ألّا تبقى وحدها مع هذا', effect: 15 },
  ],
  preview: {
    friendReply: { name: 'ريم', text: 'أنا أيضًا أشعر هكذا أحيانًا. لنتحدث غدًا', color: '#CFF5EE' },
    breakReminder: 'مرّت 30 دقيقة. ربما استراحة؟',
    sleepMode: 'Pixo في وضع النوم من 22:00',
    hobbies: [
      { name: 'رسم_يومي', text: 'تمرين الرسم لليوم', likes: '410', color: '#FFF3C4' },
      { name: 'مطبخ_صغير', text: 'كعك في عشر دقائق', likes: '1.1K', color: '#ECE6FF' },
    ],
    perfectAccounts: [
      { name: 'life.perfect', text: 'صباح مثالي', likes: '12.4K', color: '#E4DBFF' },
      { name: 'travel.dream', text: 'أجمل عطلة', likes: '20.1K', color: '#A2EADF' },
    ],
    morePerfect: { name: 'perfect.daily', text: 'هكذا يبدو اليوم المثالي', likes: '30K', color: '#E0CCFF' },
    friendPost: { name: 'ريم', text: 'رسمتي الجديدة', likes: '31', color: '#CFF5EE' },
  },
  feedIsGood: 'موجز نور في مكان جيد. يمكنكِ الإنهاء، أو إضافة المزيد.',
  fix: {
    title: 'إصلاح موجز نور',
    intro:
      'الآن صار واضحًا ما يحدث. اختاري خطوات تساعد نور، وشاهدي كيف يتغيّر الموجز. انتبهي: ليست كل فكرة تساعد فعلًا.',
    meter: 'موجز نور',
    done: 'هذا هو موجز نور الجديد',
  },
  conclusion:
    'المنشور قد يُظهر لحظة حقيقية، أو صورة معدّلة، أو إعلانًا مموَّلًا. وحتى اللحظة الحقيقية ليست إلا جزءًا من اليوم. تستطيع نور أن تختار ما تعطيه مكانًا في موجزها، وكيف تتصرف عندما يجعلها التمرير تقارن نفسها بالآخرين.',

  /* ===== The brief and the end ===== */
  brief: {
    tag: 'ملف تحقيق 03',
    title: 'هاتف نور',
    story: [
      'نور، عمرها 14 سنة، تقول إنها بعد كل تمرير على الإنترنت تشعر بالسوء تجاه نفسها. تتفقّد الإعجابات كل بضع دقائق، وتحذف منشورات، وتسهر حتى وقت متأخر أمام الشاشة.',
      'طلبت منكِ ريم، صديقتها، أن تساعديها على فهم ما يحدث. ربما المشكلة ليست في نور، بل فيما تراه.',
    ],
    file: [
      { label: 'نور', text: 'عمرها 14، صف تاسع 1' },
      { label: 'عيد الميلاد', text: '22 آب' },
      { label: 'Pixo', text: '214 متابِعًا' },
    ],
    mission: guides.games.evidence.feed.mission,
  },
  end: {
    title: 'ما نراه في الموجز ليس كل الحقيقة',
    key: 'لستِ مضطرة لتغيير نفسك. يمكنكِ تغيير ما ترينه.',
  },
};
