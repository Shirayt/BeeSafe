/**
 * A provider with no model: it builds a complete, valid version 5 unit from the request, the same every time. It lets the
 * endpoint, the service, the limits and the games be tested without a paid provider (step 10a). The story is a plain template
 * with the teacher's topic put in; it is not a unit to teach with, and it says so in its own title.
 */
import type { GenerateUnitRequest, GenerationLang, UnitV5 } from '@beesafe/shared';
import type { GenerationInput, GenerationProvider } from './provider.ts';

interface Words {
  titlePrefix: string;
  summary: (topic: string) => string;
  friend: string;
  skills: string[];
  s1: {
    from: string;
    briefTitle: string;
    briefText: (topic: string) => string;
    noteOrder: string;
    mailFrom: string;
    mailSubject: string;
    mailText: string;
    callFrom: string;
    searchText: (topic: string) => string;
    noteCard: string;
    connections: { answer: string; wrong: [string, string, string] }[];
    lesson: string;
    opening: string;
    hints: string[];
  };
  s2: { from: string; text: string; flag: boolean; sign?: string; why: string }[];
  s2Opening: string;
  s2Hints: string[];
  s3: { text: string; sign: string; why: string; reply: string }[];
  s3Plea: string;
  s3Hints: string[];
  s3Captions: string[];
  s4: {
    scenario: (topic: string) => string;
    helpful: string[];
    harmful: string[];
    why: [string, string];
    opening: string;
    hints: string[];
  };
  lesson: string;
}

const HE: Words = {
  titlePrefix: 'יחידה לדוגמה',
  summary: (topic) => `ליאור נתקל במצב על הנושא: ${topic}, ולומד מה עושים.`,
  friend: 'ליאור',
  skills: ['עוצרים וחושבים', 'שואלים מבוגר', 'לא לוחצים', 'שומרים על פרטיות'],
  s1: {
    from: 'אמא של ליאור',
    briefTitle: 'התיק של ליאור',
    briefText: (topic) =>
      `ליאור נתקל לאחרונה במשהו שקשור לנושא: ${topic}, והוא נראה לחוץ. הוא הסכים שנבדוק את הטלפון שלו. תוכלו לעזור?`,
    noteOrder: 'הזמנתי משחק חדש באינטרנט, אמור להגיע בעוד שלושה ימים.',
    mailFrom: 'delivery-help@mail.example',
    mailSubject: 'ההזמנה שלך נעצרה',
    mailText: 'ההזמנה שלך נעצרה. שלם עכשיו כדי לשחרר אותה, אחרת היא תוחזר.',
    callFrom: 'מספר לא מוכר',
    searchText: (topic) => `${topic} - מה לעשות`,
    noteCard: 'הכרטיס של אמא נמצא במגירה.',
    connections: [
      {
        answer: 'השולח ידע על ההזמנה, ולכן ייתכן שזו הטעיה.',
        wrong: [
          'חנויות תמיד מבקשות עוד כסף אחרי הזמנה.',
          'ההזמנה אבדה כי ליאור חיכה יותר מדי זמן.',
          'אין כאן שום דבר מוזר, הזמנות מתקלקלות לפעמים.',
        ],
      },
      {
        answer: 'שתי הודעות שדוחקות בליאור למהר הן לחץ, וזה סימן אזהרה.',
        wrong: [
          'שיחות ממספרים לא מוכרים הן תמיד של חברים.',
          'מיילים שמזכירים הזמנה הם תמיד בטוחים לפתיחה.',
          'ליאור היה צריך לענות לשיחה מיד.',
        ],
      },
      {
        answer: 'ליאור בודק את הטענה לפני שהוא משלם, וזה צעד נבון.',
        wrong: [
          'חיפוש באינטרנט הוא מסוכן וצריך להימנע ממנו.',
          'ליאור לא צריך לבדוק שום דבר בעצמו.',
          'השיחה שפוספסה מוכיחה שהתשלום אמיתי.',
        ],
      },
      {
        answer: 'תשלום בכרטיס של אמא בלי לשאול אותה הוא מסוכן.',
        wrong: [
          'כרטיסים בטוחים לשימוש בכל אתר ברשת.',
          'ליאור צריך לשלם מהר כדי שההזמנה לא תאבד.',
          'לאמא לא אכפת אם ליאור ישתמש בכרטיס שלה.',
        ],
      },
    ],
    lesson: 'הודעה שדוחקת בך למהר ולשלם היא סימן אזהרה: עוצרים ושואלים מבוגר.',
    opening: 'בואו נחקור יחד את הטלפון. כל רמז חשוב!',
    hints: [
      'הסתכלו במה שליאור כתב לעצמו.',
      'חפשו הודעות שדוחקות במהירות.',
      'חברו בין שני רמזים שמספרים יחד סיפור.',
    ],
  },
  s2: [
    {
      from: 'חברת משלוחים',
      text: 'שלם עכשיו, אחרת ההזמנה תוחזר!',
      flag: true,
      sign: 'לחץ',
      why: 'ההודעה דוחקת בך להחליט מהר.',
    },
    {
      from: 'לא מוכר',
      text: 'לחץ כאן והקלד את מספר הכרטיס.',
      flag: true,
      sign: 'בקשת פרטים',
      why: 'גורם אמין לא מבקש פרטים כאלה בהודעה.',
    },
    {
      from: 'זר',
      text: 'זכית בפרס! שלח לנו את הכתובת שלך.',
      flag: true,
      sign: 'טוב מדי להיות אמיתי',
      why: 'פרס שלא התחרת עליו הוא הטעיה.',
    },
    { from: 'אמא', text: 'ארוחת הערב בשש.', flag: false, why: 'הודעה רגילה ממישהי שאתה מכיר.' },
    { from: 'המורה', text: 'שיעורי הבית בעמוד שתים עשרה.', flag: false, why: 'הודעה רגילה מבית הספר.' },
    { from: 'חבר', text: 'בא לך לשחק אחרי הלימודים?', flag: false, why: 'חבר שמזמין לשחק.' },
  ],
  s2Opening: 'מי שולח את ההודעה, ומה הוא רוצה ממך?',
  s2Hints: ['חפשו הודעות שדוחקות או מבקשות פרטים.', 'הודעה ממישהו מוכר יכולה להיות בטוחה.'],
  s3: [
    {
      text: 'ההזמנה שלך נעצרה. שלם עכשיו!',
      sign: 'לחץ',
      why: 'ההודעה דוחקת בך לשלם מהר.',
      reply: 'אני שואל מבוגר לפני שאני עושה משהו.',
    },
    {
      text: 'שלח לי תמונה של הכרטיס.',
      sign: 'בקשת פרטים',
      why: 'אף אחד בטוח לא מבקש את זה.',
      reply: 'לא, אני לא שולח.',
    },
  ],
  s3Plea: 'חזרנו אחורה בזמן. עזרו לליאור לעצור את סימני האזהרה לפני שיגיעו אליו.',
  s3Hints: ['עצרו הודעה שדוחקת בכם.', 'לא כל הודעה מטרידה היא מסוכנת, בדקו קודם.'],
  s3Captions: ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי'],
  s4: {
    scenario: (topic) => `ליאור נתקל במשהו שקשור לנושא: ${topic}. מה עוזר לו, ומה מזיק?`,
    helpful: ['לשאול מבוגר', 'לא ללחוץ', 'לבדוק בחנות', 'להראות את ההודעה', 'לחסום את השולח', 'לעצור ולחשוב'],
    harmful: ['לשלם מיד', 'ללחוץ על הקישור', 'לשלוח את הכרטיס', 'לשמור בסוד'],
    why: ['זה שומר על ליאור.', 'זה עלול להזיק לליאור.'],
    opening: 'ליאור צריך עזרה. דבשו את מה שמזיק!',
    hints: ['דבשו רק את מה שמזיק.', 'מה שעוזר, תנו לו לעבור.'],
  },
  lesson: 'כשמשהו דוחק בך, עוצרים, בודקים ושואלים מבוגר.',
};

const AR: Words = {
  titlePrefix: 'وحدة تجريبية',
  summary: (topic) => `يواجه سامر موقفًا يتعلق بالموضوع: ${topic}، ويتعلم ماذا يفعل.`,
  friend: 'سامر',
  skills: ['نتوقف ونفكر', 'نسأل شخصًا بالغًا', 'لا نضغط', 'نحمي خصوصيتنا'],
  s1: {
    from: 'والدة سامر',
    briefTitle: 'ملف سامر',
    briefText: (topic) =>
      `واجه سامر مؤخرًا شيئًا يتعلق بالموضوع: ${topic}، وهو يبدو قلقًا. وافق على أن نفحص هاتفه. هل تستطيعون المساعدة؟`,
    noteOrder: 'طلبت لعبة جديدة عبر الإنترنت، ومن المفترض أن تصل بعد ثلاثة أيام.',
    mailFrom: 'delivery-help@mail.example',
    mailSubject: 'تم إيقاف طلبك',
    mailText: 'تم إيقاف طلبك. ادفع الآن لإطلاقه، وإلا سيُعاد.',
    callFrom: 'رقم غير معروف',
    searchText: (topic) => `${topic}: ماذا أفعل`,
    noteCard: 'بطاقة أمي في الدرج.',
    connections: [
      {
        answer: 'المرسل عرف بأمر الطلب، لذلك قد تكون هذه خدعة.',
        wrong: [
          'المتاجر تطلب دائمًا مالًا إضافيًا بعد الطلب.',
          'ضاع الطلب لأن سامر انتظر طويلًا.',
          'لا شيء غريب هنا، فالطلبات تتعطل أحيانًا.',
        ],
      },
      {
        answer: 'رسالتان تستعجلان سامر تعنيان ضغطًا، وهذه علامة تحذير.',
        wrong: [
          'المكالمات من أرقام غير معروفة هي دائمًا من الأصدقاء.',
          'الرسائل التي تذكر طلبًا آمنة دائمًا للفتح.',
          'كان على سامر أن يرد على المكالمة فورًا.',
        ],
      },
      {
        answer: 'سامر يتحقق من الادعاء قبل أن يدفع، وهذه خطوة حكيمة.',
        wrong: [
          'البحث في الإنترنت خطير ويجب تجنبه.',
          'لا ينبغي لسامر أن يتحقق من أي شيء بنفسه.',
          'المكالمة الفائتة تثبت أن الرسوم حقيقية.',
        ],
      },
      {
        answer: 'الدفع ببطاقة أمي دون أن يسألها أمر خطير.',
        wrong: [
          'البطاقات آمنة للاستخدام في أي موقع.',
          'على سامر أن يدفع بسرعة حتى لا يضيع الطلب.',
          'لن تمانع أمي إذا استخدم سامر بطاقتها.',
        ],
      },
    ],
    lesson: 'الرسالة التي تستعجلك للدفع علامة تحذير: نتوقف ونسأل شخصًا بالغًا.',
    opening: 'هيا نفحص الهاتف معًا. كل دليل مهم!',
    hints: ['انظروا إلى ما كتبه سامر لنفسه.', 'ابحثوا عن رسائل تستعجل.', 'اربطوا بين دليلين يرويان قصة معًا.'],
  },
  s2: [
    {
      from: 'شركة توصيل',
      text: 'ادفع الآن وإلا سيُعاد طلبك!',
      flag: true,
      sign: 'ضغط',
      why: 'الرسالة تستعجلك لتقرر بسرعة.',
    },
    {
      from: 'غير معروف',
      text: 'اضغط هنا واكتب رقم البطاقة.',
      flag: true,
      sign: 'طلب بيانات',
      why: 'جهة موثوقة لا تطلب هذه البيانات برسالة.',
    },
    {
      from: 'غريب',
      text: 'ربحت جائزة! أرسل لنا عنوانك.',
      flag: true,
      sign: 'أجمل من أن يكون حقيقيًا',
      why: 'جائزة لم تشارك فيها خدعة.',
    },
    { from: 'أمي', text: 'العشاء في السادسة.', flag: false, why: 'رسالة عادية من شخص تعرفه.' },
    { from: 'المعلمة', text: 'الواجب في الصفحة اثنتي عشرة.', flag: false, why: 'رسالة مدرسية عادية.' },
    { from: 'صديق', text: 'هل تريد أن نلعب بعد المدرسة؟', flag: false, why: 'صديق يدعوك للعب.' },
  ],
  s2Opening: 'من يرسل الرسالة، وماذا يريد منك؟',
  s2Hints: ['ابحثوا عن رسائل تستعجل أو تطلب بيانات.', 'رسالة من شخص تعرفه قد تكون آمنة.'],
  s3: [
    {
      text: 'تم إيقاف طلبك. ادفع الآن!',
      sign: 'ضغط',
      why: 'الرسالة تستعجلك للدفع.',
      reply: 'سأسأل شخصًا بالغًا قبل أن أفعل شيئًا.',
    },
    {
      text: 'أرسل لي صورة البطاقة.',
      sign: 'طلب بيانات',
      why: 'لا أحد آمن يطلب ذلك.',
      reply: 'لا، لن أرسلها.',
    },
  ],
  s3Plea: 'عدنا بالزمن إلى الوراء. ساعدوا سامر على إيقاف علامات التحذير قبل أن تصل إليه.',
  s3Hints: ['أوقفوا الرسالة التي تستعجلكم.', 'ليست كل رسالة مزعجة خطيرة، تحققوا أولًا.'],
  s3Captions: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'],
  s4: {
    scenario: (topic) => `واجه سامر شيئًا يتعلق بالموضوع: ${topic}. ما الذي يساعده وما الذي يضره؟`,
    helpful: ['اسأل شخصًا بالغًا', 'لا تضغط', 'تحقق من المتجر', 'أرِ الرسالة', 'احظر المرسل', 'توقف وفكر'],
    harmful: ['ادفع فورًا', 'اضغط على الرابط', 'أرسل البطاقة', 'احتفظ بالسر'],
    why: ['هذا يحمي سامر.', 'هذا قد يضر سامر.'],
    opening: 'سامر يحتاج مساعدة. أصيبوا ما يضر بالعسل!',
    hints: ['أصيبوا ما يضر فقط.', 'دعوا ما يساعد يمر.'],
  },
  lesson: 'عندما يستعجلك شيء، نتوقف ونتحقق ونسأل شخصًا بالغًا.',
};

const WORDS: Record<GenerationLang, Words> = { he: HE, ar: AR };

/** The unit for a request: valid for every topic, because the topic only goes into free text */
export function mockUnit({ topic, lang }: GenerateUnitRequest): UnitV5 {
  const w = WORDS[lang];
  const { s1 } = w;
  const pairs = [
    ['note-order', 'mail-pay'],
    ['mail-pay', 'call-miss'],
    ['call-miss', 'search-topic'],
    ['search-topic', 'note-card'],
  ] as const;
  return {
    templateVersion: 5,
    lang,
    title: `${w.titlePrefix}: ${topic}`,
    summary: w.summary(topic),
    skills: w.skills,
    s1: {
      brief: { title: s1.briefTitle, from: s1.from, text: s1.briefText(topic) },
      items: [
        { id: 'note-order', app: 'notes', type: 'note', clue: true, text: s1.noteOrder },
        {
          id: 'mail-pay',
          app: 'mail',
          type: 'email',
          clue: true,
          from: s1.mailFrom,
          subject: s1.mailSubject,
          text: s1.mailText,
        },
        { id: 'call-miss', app: 'calls', type: 'call', clue: true, from: s1.callFrom, direction: 'missed' },
        { id: 'search-topic', app: 'browser', type: 'search', clue: true, text: s1.searchText(topic) },
        { id: 'note-card', app: 'notes', type: 'note', clue: true, text: s1.noteCard },
      ],
      connections: s1.connections.map((connection, index) => ({
        id: `c${String(index + 1)}`,
        a: pairs[index]?.[0] ?? '',
        b: pairs[index]?.[1] ?? '',
        ...connection,
      })),
      lesson: s1.lesson,
      opening: s1.opening,
      hints: s1.hints,
    },
    s2: {
      messages: w.s2.map((message) => ({ ...message })),
      lesson: w.lesson,
      opening: w.s2Opening,
      hints: w.s2Hints,
    },
    s3: {
      warnings: w.s3.map((warning, index) => ({ id: `warning-${String(index + 1)}`, ...warning })),
      story: { plea: w.s3Plea, captions: w.s3Captions, alerts: [w.s3[0]?.text ?? ''] },
      lesson: w.lesson,
      hints: w.s3Hints,
    },
    s4: {
      friend: w.friend,
      scenario: w.s4.scenario(topic),
      helpful: w.s4.helpful.map((text) => ({ text, why: w.s4.why[0] })),
      harmful: w.s4.harmful.map((text) => ({ text, why: w.s4.why[1] })),
      lesson: w.lesson,
      opening: w.s4.opening,
      hints: w.s4.hints,
    },
  };
}

/** The deterministic provider: the unit as JSON, whatever the prompt. Never calls anything */
export class MockGenerationProvider implements GenerationProvider {
  readonly name = 'mock';

  complete({ request }: GenerationInput): Promise<string> {
    return Promise.resolve(JSON.stringify(mockUnit(request)));
  }
}
