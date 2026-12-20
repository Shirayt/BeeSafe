/**
 * The ordinary life of a phone: what an app shows when the case has nothing of its own in it, so that no unit opens
 * on a row of empty apps. The game's, not the case's: teachers and the AI never write it, no case can refer to it, and
 * it is the same on every visit and in every unit (it depends only on the language and on the phone's day).
 *
 * It is written as v5 items, so the screens show it by the same code as a case's own. It is never a clue: nothing here
 * has \`clue\`, its ids start with \`bg-\`, and buildPhoneView leaves out any that a case's own id already has. It has
 * no people from any story: the family, the school and the hobbies of nobody in particular. A test
 * (background.test.ts) runs it through the v5 validator.
 */
import type { PhoneItem, PhoneThread } from '@beesafe/shared';

export interface PhoneBackground {
  threads: PhoneThread[];
  items: PhoneItem[];
}

/** The day `offset` days from `today` (YYYY-MM-DD), by the calendar and not by the clock */
export function dayFrom(today: string, offset: number): string {
  const [year = 1970, month = 1, day = 1] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
}

/** 14.03 for 2026-03-14: the way the phone writes a day */
const shortDay = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

const HOURS = [
  0.9, 0.5, 0.1, 0, 0, 0, 0, 0.2, 0.4, 0.3, 0.2, 0.3, 0.4, 0.3, 0.4, 0.5, 0.6, 0.6, 0.7, 0.8, 0.9, 1, 0.8,
  0.6,
];

export function phoneBackground(lang: 'he' | 'ar', today: string): PhoneBackground {
  const L = <T>(he: T, ar: T): T => (lang === 'he' ? he : ar);
  const at = (offset: number) => shortDay(dayFrom(today, offset));
  const iso = (offset: number) => dayFrom(today, offset);

  const threads: PhoneThread[] = [
    { id: 'bg-mom', name: L('אמא', 'ماما'), kind: 'private', color: '#FFD95A' },
    { id: 'bg-grandma', name: L('סבתא', 'تيتا'), kind: 'private', color: '#3FC0B2' },
    { id: 'bg-friend', name: L('שירן', 'شيرين'), kind: 'private' },
  ];

  const items: PhoneItem[] = [
    /* Messages: family and homework */
    {
      id: 'bg-msg-1',
      app: 'messages',
      type: 'message',
      threadId: 'bg-mom',
      text: L('אל תשכחי להביא כובע, יהיה קר', 'لا تنسي أن تأخذي قبعة، سيكون الجو باردًا'),
      date: at(-1),
      time: '07:30',
    },
    {
      id: 'bg-msg-2',
      app: 'messages',
      type: 'message',
      threadId: 'bg-mom',
      text: L('בסדר, תודה!', 'حسنًا، شكرًا!'),
      mine: true,
      date: at(-1),
      time: '07:32',
    },
    {
      id: 'bg-msg-3',
      app: 'messages',
      type: 'message',
      threadId: 'bg-grandma',
      text: L('בשבת באה אלינו? אופה עוגה', 'هل ستأتين إلينا يوم السبت؟ سأخبز كعكة'),
      date: at(-2),
      time: '18:10',
    },
    {
      id: 'bg-msg-4',
      app: 'messages',
      type: 'message',
      threadId: 'bg-friend',
      text: L('הצלחת את שיעורי הבית במתמטיקה?', 'هل حللتِ واجب الرياضيات؟'),
      date: at(-1),
      time: '16:45',
    },
    {
      id: 'bg-msg-5',
      app: 'messages',
      type: 'message',
      threadId: 'bg-friend',
      text: L('כן, עמוד 42. אשלח לך תמונה', 'نعم، صفحة 42. سأرسل لك صورة'),
      mine: true,
      date: at(-1),
      time: '16:50',
    },

    /* Instagram: food, a pet, a hobby */
    {
      id: 'bg-ig-profile',
      app: 'instagram',
      type: 'profile',
      from: 'my_day_by_day',
      mine: true,
      title: L('יום אחרי יום', 'يومًا بعد يوم'),
      status: L('חשבון ציבורי', 'حساب عام'),
      detail: L('חשבון ציבורי', 'حساب عام'),
      bio: L('🍕 אוכל · 🐱 חתולים\nמצלמת את מה שיפה', '🍕 طعام · 🐱 قطط\nأصوّر كل ما هو جميل'),
      followers: 86,
      following: 112,
      postCount: 3,
    },
    {
      id: 'bg-ig-post-1',
      app: 'instagram',
      type: 'post',
      text: L('פיצה של יום שישי 🍕', 'بيتزا يوم الجمعة 🍕'),
      detail: L(`${at(-5)} · פוסט ציבורי`, `${at(-5)} · منشور عام`),
      picture: 'pizza',
      likes: '21',
      date: at(-5),
    },
    {
      id: 'bg-ig-post-2',
      app: 'instagram',
      type: 'post',
      text: L('מי ישן פה? 😴', 'من ينام هنا؟ 😴'),
      detail: L(`${at(-12)} · פוסט ציבורי`, `${at(-12)} · منشور عام`),
      picture: 'cat',
      likes: '34',
      date: at(-12),
    },
    {
      id: 'bg-ig-post-3',
      app: 'instagram',
      type: 'post',
      text: L('אימון טוב 🏀', 'تمرين ممتاز 🏀'),
      detail: L(`${at(-20)} · פוסט ציבורי`, `${at(-20)} · منشور عام`),
      picture: 'basketball',
      likes: '17',
      date: at(-20),
    },
    {
      id: 'bg-ig-comment-1',
      app: 'instagram',
      type: 'comment',
      postId: 'bg-ig-post-2',
      from: 'family_cat_fan',
      text: L('איזה חמוד! 😍', 'كم هو لطيف! 😍'),
    },

    /* Pixo: ordinary activity in a game */
    {
      id: 'bg-pixo-profile-1',
      app: 'pixo',
      type: 'profile',
      from: L('כדורגל_בכיף', 'كرة_القدم_بمرح'),
      title: L('כדורגל בכיף, 12', 'كرة القدم بمرح، 12'),
      bio: L('אוהב כדורגל · משחקי קופסה', 'أحب كرة القدم · ألعاب الطاولة'),
      about: L('משחק עם חברים אחרי הלימודים', 'ألعب مع الأصدقاء بعد المدرسة'),
      latest: L('ניצחנו במשחק של הכיתה ⚽', 'فزنا في مباراة الصف ⚽'),
      picture: 'ball',
      daysOnApp: 180,
      friends: 24,
      postCount: 2,
    },
    {
      id: 'bg-pixo-profile-2',
      app: 'pixo',
      type: 'profile',
      from: L('רוכבת_על_אופניים', 'راكبة_الدراجة'),
      title: L('רוכבת על אופניים, 13', 'راكبة الدراجة، 13'),
      bio: L('אופניים · ציור · חברים', 'دراجات · رسم · أصدقاء'),
      about: L('אוהבת לרכב בפארק', 'أحب ركوب الدراجة في الحديقة'),
      latest: L('סיבוב בפארק 🚲', 'جولة في الحديقة 🚲'),
      picture: 'bike',
      daysOnApp: 95,
      friends: 17,
      postCount: 1,
    },
    {
      id: 'bg-pixo-note-1',
      app: 'pixo',
      type: 'notification',
      initial: L('כ', 'ك'),
      text: L('קיבלת 3 כוכבים חדשים בשלב האחרון', 'حصلتِ على 3 نجوم جديدة في المرحلة الأخيرة'),
      date: at(-1),
    },
    {
      id: 'bg-pixo-note-2',
      app: 'pixo',
      type: 'notification',
      initial: L('ר', 'ر'),
      text: L('חבר מהקבוצה סיים את האתגר היומי', 'صديق من المجموعة أنهى التحدي اليومي'),
      date: at(-3),
    },

    /* Gallery, and so the photos the image search offers: approved, neutral pictures */
    {
      id: 'bg-photo-1',
      app: 'gallery',
      type: 'photo',
      picture: 'sunset-beach',
      text: L('שקיעה בחוף', 'غروب على الشاطئ'),
      date: at(-30),
      location: L('חוף הים', 'شاطئ البحر'),
      searchable: true,
    },
    {
      id: 'bg-photo-2',
      app: 'gallery',
      type: 'photo',
      picture: 'pizza',
      text: L('ארוחת שישי', 'وجبة يوم الجمعة'),
      date: at(-5),
      location: L('בבית', 'في البيت'),
      searchable: true,
    },
    {
      id: 'bg-photo-3',
      app: 'gallery',
      type: 'photo',
      picture: 'cat',
      text: L('החתול ישן', 'القطة نائمة'),
      date: at(-12),
      location: L('בבית', 'في البيت'),
      searchable: true,
    },
    {
      id: 'bg-photo-4',
      app: 'gallery',
      type: 'photo',
      picture: 'mountains-view',
      text: L('נוף מהטיול', 'منظر من الرحلة'),
      date: at(-45),
      location: L('בצפון', 'في الشمال'),
      searchable: true,
    },

    /* Notes: a list and a reminder */
    {
      id: 'bg-note-1',
      app: 'notes',
      type: 'note',
      text: L('לקנות: מחברת, עפרונות, בקבוק מים', 'للشراء: دفتر، أقلام رصاص، زجاجة ماء'),
      date: at(-3),
    },
    {
      id: 'bg-note-2',
      app: 'notes',
      type: 'note',
      text: L('להתכונן למבחן באנגלית: מילים עד עמוד 30', 'الاستعداد لامتحان الإنجليزية: كلمات حتى صفحة 30'),
      date: at(-1),
    },
    {
      id: 'bg-note-3',
      app: 'notes',
      type: 'note',
      text: L('להחזיר ספר לספרייה ביום ראשון', 'إعادة كتاب إلى المكتبة يوم الأحد'),
      date: at(-2),
    },

    /* Mail: from school */
    {
      id: 'bg-mail-1',
      app: 'mail',
      type: 'email',
      from: L('מזכירות בית הספר', 'سكرتارية المدرسة'),
      subject: L('עדכון מבית הספר', 'تحديث من المدرسة'),
      text: L(
        'שלום לתלמידות ולתלמידים,\nביום ראשון הלימודים יתחילו בשעה 8:30 בגלל ישיבת צוות.\nבברכה, מזכירות בית הספר',
        'مرحبًا للطالبات والطلاب،\nيوم الأحد سيبدأ الدوام في الساعة 8:30 بسبب اجتماع الطاقم.\nمع التحية، سكرتارية المدرسة',
      ),
      date: at(-4),
      time: '08:10',
    },
    {
      id: 'bg-mail-2',
      app: 'mail',
      type: 'email',
      from: L('הספרייה העירונית', 'المكتبة البلدية'),
      subject: L('תזכורת מהספרייה', 'تذكير من المكتبة'),
      text: L(
        'שלום,\nהספר שהשאלת צריך לחזור לספרייה עד סוף השבוע.\nצוות הספרייה',
        'مرحبًا،\nالكتاب الذي استعرته يجب أن يعود إلى المكتبة قبل نهاية الأسبوع.\nطاقم المكتبة',
      ),
      date: at(-6),
      time: '16:05',
    },
    {
      id: 'bg-mail-3',
      app: 'mail',
      type: 'email',
      from: L('צוות הכיתה', 'طاقم الصف'),
      subject: L('טיול כיתתי', 'رحلة صفّية'),
      text: L(
        'שלום,\nבשבוע הבא יוצאים לטיול. כדאי להביא כובע, בקבוק מים וארוחת עשר.\nהמחנכת',
        'مرحبًا،\nفي الأسبوع القادم سنخرج في رحلة. من الأفضل إحضار قبعة وزجاجة ماء ووجبة خفيفة.\nالمربّية',
      ),
      date: at(-8),
      time: '09:00',
    },

    /* Calls */
    {
      id: 'bg-call-1',
      app: 'calls',
      type: 'call',
      from: L('אמא', 'ماما'),
      direction: 'incoming',
      date: at(-1),
      time: '14:20',
    },
    {
      id: 'bg-call-2',
      app: 'calls',
      type: 'call',
      from: L('סבתא', 'تيتا'),
      direction: 'outgoing',
      date: at(-2),
      time: '18:00',
    },
    {
      id: 'bg-call-3',
      app: 'calls',
      type: 'call',
      from: L('שירן', 'شيرين'),
      direction: 'missed',
      date: at(-3),
      time: '17:15',
    },
    {
      id: 'bg-call-4',
      app: 'calls',
      type: 'call',
      from: L('אמא', 'ماما'),
      direction: 'outgoing',
      date: at(-4),
      time: '13:05',
    },

    /* Browser: recipes and the weather */
    {
      id: 'bg-search-1',
      app: 'browser',
      type: 'search',
      text: L('מתכון לעוגת שוקולד', 'وصفة كعكة شوكولاتة'),
      time: '19:10',
    },
    {
      id: 'bg-search-2',
      app: 'browser',
      type: 'search',
      text: L('מזג אוויר מחר', 'حالة الطقس غدًا'),
      time: '20:02',
    },
    {
      id: 'bg-search-3',
      app: 'browser',
      type: 'search',
      text: L('שעות פתיחה של הספרייה', 'ساعات عمل المكتبة'),
      time: '16:30',
    },
    {
      id: 'bg-search-4',
      app: 'browser',
      type: 'search',
      text: L('איך מציירים חתול', 'كيف نرسم قطة'),
      time: '21:15',
    },

    /* Screen time: ordinary use */
    {
      id: 'bg-screen-time',
      app: 'screen-time',
      type: 'usage',
      dailyAverage: L('2 ש׳ 10 ד׳', '2 س 10 د'),
      change: L('ירידה של 5% מהחודש שעבר', 'انخفاض بنسبة 5% عن الشهر الماضي'),
      hours: HOURS,
      nightHours: 3,
      mostUsed: L('הודעות · 40 ד׳ ביום', 'الرسائل · 40 د في اليوم'),
    },

    /* Calendar: school and birthdays, from the phone's own day */
    {
      id: 'bg-event-1',
      app: 'calendar',
      type: 'event',
      text: L('חוג ציור', 'حلقة الرسم'),
      isoDate: iso(1),
      time: '17:00',
      color: '#3FC0B2',
    },
    {
      id: 'bg-event-2',
      app: 'calendar',
      type: 'event',
      text: L('יום הולדת של סבתא', 'عيد ميلاد تيتا'),
      isoDate: iso(3),
      color: '#FFD95A',
    },
    {
      id: 'bg-event-3',
      app: 'calendar',
      type: 'event',
      text: L('טיול כיתתי', 'رحلة صفّية'),
      isoDate: iso(5),
      time: '08:00',
      color: '#3FC0B2',
    },
    {
      id: 'bg-event-4',
      app: 'calendar',
      type: 'event',
      text: L('מבחן באנגלית', 'امتحان في الإنجليزية'),
      isoDate: iso(9),
      time: '08:30',
      color: '#E0675A',
    },

    /* Settings: the ordinary ones of a phone */
    {
      id: 'bg-setting-1',
      app: 'settings',
      type: 'setting',
      section: L('תצוגה', 'العرض'),
      text: L('בהירות אוטומטית', 'السطوع التلقائي'),
      detail: L('מתאימה את המסך לאור', 'يلائم الشاشة مع الإضاءة'),
      isOn: true,
    },
    {
      id: 'bg-setting-2',
      app: 'settings',
      type: 'setting',
      section: L('תצוגה', 'العرض'),
      text: L('מצב כהה', 'الوضع الداكن'),
      detail: L('כבוי', 'متوقف'),
      isOn: false,
    },
    {
      id: 'bg-setting-3',
      app: 'settings',
      type: 'setting',
      section: L('צלילים', 'الأصوات'),
      text: L('צליל התראות', 'صوت الإشعارات'),
      detail: L('מופעל', 'مفعّل'),
      isOn: true,
    },
    {
      id: 'bg-setting-4',
      app: 'settings',
      type: 'setting',
      section: L('צלילים', 'الأصوات'),
      text: L('רטט', 'الاهتزاز'),
      detail: L('מופעל', 'مفعّل'),
      isOn: true,
    },
    {
      id: 'bg-setting-5',
      app: 'settings',
      type: 'setting',
      section: L('כללי', 'عام'),
      text: L('נעילת מסך', 'قفل الشاشة'),
      detail: L('קוד בן 6 ספרות', 'رمز من 6 أرقام'),
    },
    {
      id: 'bg-setting-6',
      app: 'settings',
      type: 'setting',
      section: L('כללי', 'عام'),
      text: L('עדכוני מערכת', 'تحديثات النظام'),
      detail: L('המכשיר מעודכן', 'الجهاز محدّث'),
    },
  ];

  return { threads, items };
}
