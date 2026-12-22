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
  /** The private chat (its other participant writes the first warning) and the group (a member writes the rest) */
  s3Chat: { name: string; group: string; groupSender: string };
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
  s2Opening: 'בואו נעזור לליאור למיין את ההודעות שקיבל: מה כל הודעה מבקשת?',
  s2Hints: ['חפשו הודעות שדוחקות או מבקשות פרטים.', 'הודעה ממישהו מוכר יכולה להיות בטוחה.'],
  s3: [
    {
      text: 'ההזמנה נעצרה. יש לשלם עכשיו!',
      sign: 'לחץ',
      why: 'ההודעה דוחקת לשלם מהר.',
      reply: 'אשאל מבוגר לפני שאעשה משהו.',
    },
    {
      text: 'אפשר לקבל תמונה של הכרטיס?',
      sign: 'בקשת פרטים',
      why: 'תמונה של כרטיס חושפת פרטים פרטיים.',
      reply: 'לא, לא אשלח.',
    },
  ],
  s3Chat: { name: 'נועם', group: 'הכיתה', groupSender: 'דניאל' },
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
  s2Opening: 'هيّا نساعد سامر على فرز الرسائل التي وصلته: ماذا تطلب كل رسالة؟',
  s2Hints: ['ابحثوا عن رسائل تستعجل أو تطلب بيانات.', 'رسالة من شخص تعرفه قد تكون آمنة.'],
  s3: [
    {
      text: 'تم إيقاف الطلب. يجب الدفع الآن!',
      sign: 'ضغط',
      why: 'الرسالة تستعجل الدفع.',
      reply: 'سأسأل شخصًا بالغًا قبل أن أفعل شيئًا.',
    },
    {
      text: 'هل يمكن إرسال صورة البطاقة؟',
      sign: 'طلب بيانات',
      why: 'صورة البطاقة تكشف تفاصيل خاصة.',
      reply: 'لا، لن أرسلها.',
    },
  ],
  s3Chat: { name: 'كريم', group: 'الصف', groupSender: 'يوسف' },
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

const EN: Words = {
  titlePrefix: 'Sample unit',
  summary: (topic) => `Leo runs into a situation about the topic: ${topic}, and learns what to do.`,
  friend: 'Leo',
  skills: ['Stop and think', 'Ask an adult', "Don't click", 'Keep it private'],
  s1: {
    from: "Leo's mom",
    briefTitle: "Leo's case",
    briefText: (topic) =>
      `Leo recently ran into something about the topic: ${topic}, and he seems stressed. He agreed to let us look at his phone. Can you help?`,
    noteOrder: 'I ordered a new game online. It should arrive in three days.',
    mailFrom: 'delivery-help@mail.example',
    mailSubject: 'Your order is on hold',
    mailText: 'Your order is on hold. Pay now to release it, or it will be sent back.',
    callFrom: 'Unknown number',
    searchText: (topic) => `${topic}: what to do`,
    noteCard: "Mom's card is in the drawer.",
    connections: [
      {
        answer: 'The sender knew about the order, so this may be a trick.',
        wrong: [
          'Shops usually ask for more money after an order.',
          'The order got lost because Leo waited too long.',
          'Nothing is strange here, orders get stuck sometimes.',
        ],
      },
      {
        answer: 'Two messages rushing Leo to act are pressure, a warning sign.',
        wrong: [
          'Calls from unknown numbers are mostly from friends.',
          'Emails that mention an order are safe to open.',
          'Leo should have answered the call right away.',
        ],
      },
      {
        answer: 'Leo checks the claim before he pays, which is a smart step.',
        wrong: [
          'Searching online is risky and best avoided.',
          'Leo does not need to check anything himself.',
          'The missed call proves that the charge is real.',
        ],
      },
      {
        answer: "Paying with Mom's card without asking her is risky.",
        wrong: [
          'Cards are safe to use on any website.',
          'Leo should pay fast so the order is not lost.',
          'Mom will not mind if Leo uses her card.',
        ],
      },
    ],
    lesson: 'A message that rushes you to pay is a warning sign: stop and ask an adult.',
    opening: "Let's look into the phone together. Every clue matters!",
    hints: [
      'Look at what Leo wrote to himself.',
      'Look for messages that rush him.',
      'Join two clues that tell a story together.',
    ],
  },
  s2: [
    {
      from: 'Delivery company',
      text: 'Pay now, or your order goes back!',
      flag: true,
      sign: 'Pressure',
      why: 'The message rushes you to decide fast.',
    },
    {
      from: 'Unknown',
      text: 'Tap here and type your card number.',
      flag: true,
      sign: 'Asks for details',
      why: 'A trusted company does not ask for this in a message.',
    },
    {
      from: 'Stranger',
      text: 'You won a prize! Send us your address.',
      flag: true,
      sign: 'Too good to be true',
      why: 'A prize you never entered for is a trick.',
    },
    { from: 'Mom', text: 'Dinner is at six.', flag: false, why: 'A normal message from someone you know.' },
    { from: 'Teacher', text: 'Homework is on page twelve.', flag: false, why: 'A normal school message.' },
    {
      from: 'Friend',
      text: 'Want to play after school?',
      flag: false,
      why: 'A friend inviting you to play.',
    },
  ],
  s2Opening: "Let's help Leo sort the messages he got: what does each one ask for?",
  s2Hints: [
    'Look for messages that rush you or ask for details.',
    'A message from someone you know can be safe.',
  ],
  s3: [
    {
      text: 'Your order is on hold. Pay now!',
      sign: 'Pressure',
      why: 'The message rushes you to pay.',
      reply: "I'll ask an adult before I do anything.",
    },
    {
      text: 'Send me a photo of the card.',
      sign: 'Asks for details',
      why: 'A photo of a card shows private details.',
      reply: "No, I won't send it.",
    },
  ],
  s3Chat: { name: 'Sam', group: 'The class', groupSender: 'Noah' },
  s3Plea: 'We went back in time. Help Leo stop the warning signs before they reach him.',
  s3Hints: ['Stop a message that rushes you.', 'Not every worrying message is dangerous, check first.'],
  s3Captions: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
  s4: {
    scenario: (topic) =>
      `Leo ran into something about the topic: ${topic}. What helps him, and what harms him?`,
    helpful: [
      'Ask an adult',
      "Don't click",
      'Check with the shop',
      'Show the message',
      'Block the sender',
      'Stop and think',
    ],
    harmful: ['Pay right away', 'Click the link', 'Send the card', 'Keep it secret'],
    why: ['This keeps Leo safe.', 'This could harm Leo.'],
    opening: 'Leo needs help. Hit what harms him with honey!',
    hints: ['Hit only what harms.', 'Let what helps go by.'],
  },
  lesson: 'When something rushes you, stop, check and ask an adult.',
};

const WORDS: Record<GenerationLang, Words> = { he: HE, ar: AR, en: EN };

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
      warnings: w.s3.map((warning, index) => ({
        id: `warning-${String(index + 1)}`,
        from: index === 0 ? w.s3Chat.name : w.s3Chat.groupSender,
        app: 'messages',
        screen: index === 0 ? ('chat' as const) : ('group' as const),
        ...warning,
      })),
      chatName: w.s3Chat.name,
      groupName: w.s3Chat.group,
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
