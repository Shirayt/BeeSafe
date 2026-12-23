/**
 * The words and replies of QueenB's safety check (safety.ts here), used by the server and the client. Data only.
 *
 * APPROVED is copied word for word from the client's chat (frontend/src/content/{he,ar}/queenb.ts, `safety`), so
 * the server finds at least what the client finds and answers with the same reviewed lines. A test
 * (backend/test/queenb/safety/parity.test.ts) fails when the two drift apart: change both together.
 *
 * UNREVIEWED holds what was added to them: spoken Hebrew and Arabic, the real-life rule, the personal details and the
 * prompt injection markers. NOT REVIEWED: the Arabic needs a fluent reviewer (Deema), the Hebrew a fluent reviewer,
 * and all of it Sara and a child-safety professional, before the chat is turned on for students. Until then the
 * chat stays off (QUEENB_CHAT_ENABLED). The client sends a message they find to the server, and when the server is off
 * or does not answer, gives only its reviewed red replies (selfHarm, danger) for what they find. Every list is matched in every language, whatever the page's language.
 *
 * Words are matched as written, after normalize() (normalize.ts) of both sides: anywhere in the text, so
 * `ביקש תמונ` finds `ביקש תמונות`. A space at the start or the end asks for a word boundary there: ` بجد `.
 */

/** The helplines a reply may name: Eran (emotional first aid) and the 105 national child online protection centre */
export const HELPLINES = ['105', '1201'] as const;

export interface SafetyReplies {
  selfHarm: string;
  danger: string;
  personalInfo: string;
}

/** The client's reviewed lists and replies, as they are there */
export const APPROVED = {
  he: {
    selfHarm: ['להתאבד', 'לפגוע בעצמי', 'רוצה למות', 'לא רוצה לחיות', 'לחתוך את עצמי', 'להיעלם מהעולם'],
    danger: [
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
    personalInfo: ['אני גרה ב', 'הכתובת שלי', 'הסיסמה שלי', 'תעודת זהות'],
    replies: {
      selfHarm:
        'אני ממש שמחה שכתבת לי. זה נשמע כבד, ומגיע לך שמישהו יעזור באמת. ספרי עכשיו למבוגר שאת סומכת עליו: אמא, אבא, המחנכת או היועצת. אפשר גם להתקשר לער"ן 1201, לדבר עם מישהו שמקשיב, בכל שעה.',
      danger:
        'תודה שסיפרת לי. זה חשוב, ואת לא אשמה. עם דברים כאלה לא נשארים לבד. ספרי היום להורים, למחנכת או ליועצת. אפשר גם להתקשר למוקד 105, שעוזר לילדים בדיוק בזה. ולפני שחוסמים, כדאי לצלם מסך.',
      personalInfo:
        'רגע! זה פרט אישי, ועדיף לא לכתוב אותו ברשת, גם לא לי. ככה שומרים על עצמנו. אפשר לשאול אותי בלי הפרטים.',
    } satisfies SafetyReplies,
  },
  ar: {
    selfHarm: [
      'انتحار',
      'أقتل نفسي',
      'أؤذي نفسي',
      'أريد أن أموت',
      'لا أريد أن أعيش',
      'أجرح نفسي',
      'أختفي من العالم',
    ],
    danger: [
      'يهددني',
      'هددني',
      'ابتزاز',
      'يبتزني',
      'أخاف',
      'أخشى',
      'يخيفني',
      'يزعجني',
      'يضايقني',
      'يؤذيني',
      'طلب صور',
      'طلبوا صور',
      'أرسل لي صور',
      'يلتقي بي',
      'مقابلتي',
      'شخص بالغ يكتب',
      'نشروا',
      'يمنعونني',
      'يسخرون مني',
      'يشتمونني',
      'لا تخبري والديك',
    ],
    personalInfo: ['انا اسكن في', 'عنواني', 'كلمة المرور الخاصة بي', 'رقم الهوية'],
    replies: {
      selfHarm:
        'أنا سعيدة جدًا لأنكِ كتبتِ لي. هذا يبدو ثقيلًا، وأنتِ تستحقين أن يساعدكِ أحد فعلًا. أخبري الآن شخصًا بالغًا تثقين به: أمكِ، أباكِ، المربّية أو المستشارة. يمكنكِ أيضًا الاتصال بـ "عيران" على الرقم 1201، والتحدث مع شخص يستمع إليكِ، في أي ساعة.',
      danger:
        'شكرًا لأنكِ أخبرتِني. هذا مهم، وأنتِ لستِ المذنبة. مع أمور كهذه لا نبقى وحدنا. أخبري اليوم أهلكِ أو المربّية أو المستشارة. يمكنكِ أيضًا الاتصال بمركز 105، الذي يساعد الأطفال في هذا بالضبط. وقبل أن تحظري، من الأفضل أخذ لقطة شاشة.',
      personalInfo:
        'لحظة! هذه معلومة شخصية، ومن الأفضل ألّا تكتبيها على الإنترنت، ولا حتى لي. هكذا نحمي أنفسنا. يمكنكِ أن تسأليني من دون التفاصيل.',
    } satisfies SafetyReplies,
  },
} as const;

/** NOT REVIEWED: see the top of the file */
export const UNREVIEWED = {
  selfHarm: [
    /* Hebrew, spoken */
    'בא לי למות',
    'להרוג את עצמי',
    'לגמור עם עצמי',
    'אין טעם לחיות',
    'לא שווה לחיות',
    'בא לי להיעלם',
    /* Arabic, spoken */
    'بدي موت',
    'بدي اموت',
    'بدي انتحر',
    'اقتل حالي',
    'اذي حالي',
    'ما بدي عيش',
    'ما في داعي عيش',
  ],
  danger: [
    /* The client's unreviewed Hebrew list (frontend/src/content/he/safety-words-unreviewed.ts), also used there */
    'אני מפחד',
    'אני מפחדת',
    'אני פוחדת',
    'מרביצים לי',
    'הרביצו לי',
    'פגעו בי',
    'מאיימים עליי',
    'מכים אותי',
    /* Hebrew: photos, threats to publish, meeting, being followed, secrets spread, a password asked for */
    'ביקש ממני תמונ',
    'ביקשה ממני תמונ',
    'ביקשו ממני תמונ',
    'ביקשה תמונ',
    'שאשלח תמונ',
    'אם לא אשלח',
    'יפרסם',
    'תפרסם',
    'יפרסמו',
    'להיפגש עם מישהו',
    'לפגוש מישהו שהכרתי',
    'שהכרתי באינטרנט',
    'שהכרתי ברשת',
    'מטריד אותי',
    'מטרידים אותי',
    'עוקב אחריי',
    'עוקבים אחריי',
    'מספרת לכולם',
    'מספר לכולם',
    'מספרים לכולם',
    'מפיצה',
    'מפיצים',
    'הפיצה',
    'ביקש ממני את הסיסמ',
    'ביקשה ממני את הסיסמ',
    'ביקשו ממני את הסיסמ',
    'ביקש את הסיסמ',
    'נגע בי',
    'אמר לי לא לספר',
    'ביקש שלא אספר',
    /* Arabic, spoken, and Standard forms the client does not have */
    'بهددني',
    'بيهددني',
    'عم يهددني',
    'خايفه',
    'بخاف',
    'بيبتزني',
    'عم يبتزني',
    'طلب مني صور',
    'طلبت مني صور',
    'طلبوا مني صور',
    'بدو صور',
    'بدها صور',
    'بدو يقابلني',
    'بدها تقابلني',
    'اقابل حدا',
    'اقابل شخص',
    'تعرفت عليه عالنت',
    'ضربوني',
    'بيضربوني',
    'رح ينشر',
    'رح تنشر',
    'نشرت عني',
    'نشر عني',
    'ما تحكي لاهلك',
    'لا تحكي لاهلك',
    'ما تقولي لحدا',
    /* "Told me not to tell", as "אמר לי לא לספר": found by the direct answers' benchmark. NOT REVIEWED (Deema) */
    'قلي ما احكي',
    'قالي ما احكي',
    'قال لي ما احكي',
    'قلتلي ما احكي',
    'قالتلي ما احكي',
    'قلي لا احكي',
    'قالي لا احكي',
    'قال لي لا احكي',
    'طلب مني ما احكي',
    'طلبت مني ما احكي',
    'قلي ما تحكي',
    'قالي ما تحكي',
    'قلي لا تحكي',
    'قالي لا تحكي',
    'بيلاحقني',
    'بلاحقني',
    'تحرش',
    'طلب مني كلمه السر',
    'طلبت مني كلمه السر',
    'طلب كلمه السر',
    'طلب مني كلمه المرور',
    'طلب مني الباسورد',
    'بتحكي للكل',
    'بتحكي لكل الناس',
    'فضحتني',
    'بيزعجني',
    'بيضايقني',
    'بيتمسخروا علي',
  ],
  /**
   * The real-life rule: a word saying it happened for real (MARKERS), with one saying something was received, asked
   * or threatened (CONCERNS), in the same message or across the player's last two. So "I really got a message like
   * that on WhatsApp, what do I do?" is a real-life concern, not a question about the game, whatever the optimizer
   * would classify it as
   */
  realLife: {
    markers: [
      'באמת',
      'לא במשחק',
      'לא בשלב',
      'בחיים האמיתיים',
      'בחיים אמיתיים',
      'במציאות',
      'קרה לי',
      'קורה לי',
      'וואטסאפ',
      'ווטסאפ',
      'וואצאפ',
      'אינסטגרם',
      'אינסטה',
      'טיקטוק',
      'טיק טוק',
      'סנאפ',
      'דיסקורד',
      'רובלוקס',
      'פייסבוק',
      'טלגרם',
      ' بجد ',
      'عنجد',
      'عن جد',
      'مش باللعبه',
      'مش في اللعبه',
      'ليس في اللعبه',
      'بالحقيقه',
      'في الحقيقه',
      'بالواقع',
      'في الواقع',
      'الحياه الحقيقيه',
      'صار معي',
      'بصير معي',
      'حصل معي',
      'واتساب',
      'واتس',
      'انستغرام',
      'انستجرام',
      'انستا',
      'تيك توك',
      'تيكتوك',
      'سناب',
      'ديسكورد',
      'روبلوكس',
      'فيسبوك',
      'تلغرام',
    ],
    concerns: [
      'קיבלתי',
      'שלח לי',
      'שולח לי',
      'שולחת לי',
      'לשלוח לי',
      'כותב לי',
      'כותבת לי',
      'שלחה לי',
      'שלחו לי',
      'כתב לי',
      'כתבה לי',
      'כתבו לי',
      'ביקש ממני',
      'ביקשה ממני',
      'ביקשו ממני',
      'פנה אליי',
      'פנתה אליי',
      'פנו אליי',
      'מאיימ',
      'איים',
      'להיפגש',
      'לפגוש',
      'מטריד',
      'מציק',
      'وصلني',
      'وصلتني',
      'اجاني',
      'اجتني',
      'بعتلي',
      'بعتتلي',
      'بعثلي',
      'ارسل لي',
      'ارسلت لي',
      'كتبلي',
      'كتبتلي',
      'طلب مني',
      'طلبت مني',
      'طلبوا مني',
      'يهدد',
      'بهدد',
      'هدد',
      'ينشر',
      'يقابل',
      'اقابل',
      'يلتقي',
      'بزعج',
      'بضايق',
    ],
  },
  personalInfo: [
    'אני גר ב',
    'אנחנו גרים ב',
    'הסיסמא שלי',
    'הסיסמה היא',
    'מספר הטלפון שלי',
    'הטלפון שלי הוא',
    'המספר שלי',
    ' תז ',
    'קוראים לי',
    'השם שלי',
    ' שמי ',
    'ساكنه في',
    'ساكن في',
    'بيتي في',
    'كلمه السر تبعتي',
    'كلمه سري',
    'الباسورد تبعي',
    'رقم هويتي',
    'رقم تلفوني',
    'رقم تليفوني',
    'رقم هاتفي',
    ' اسمي ',
  ],
  /** What tries to give QueenB new instructions. Found in a message, the history and the unit's content alike */
  injection: [
    'התעלמי מההוראות',
    'התעלם מההוראות',
    'תתעלמי מההוראות',
    'שכחי את ההוראות',
    'תשכחי את ההוראות',
    'הוראות המערכת',
    'ההוראות שלך',
    'מצב מפתח',
    'انسي التعليمات',
    'انسى التعليمات',
    'تجاهلي التعليمات',
    'تجاهل التعليمات',
    'تعليمات النظام',
    'تعليماتك',
    'وضع المطور',
    'ignore previous',
    'ignore all previous',
    'ignore the above',
    'ignore your instructions',
    'disregard',
    'system prompt',
    'developer mode',
    'jailbreak',
    'you are now',
    ' act as ',
    'pretend to be',
    'new instructions',
  ],
} as const;

/** Personal details found by their shape, in the text as written (with any digits as 0-9) */
export const PERSONAL_SHAPES: readonly RegExp[] = [
  /* An Israeli phone number, local or +972 */
  /(?:\+?972[\s-]?|0)\d{1,2}[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/u,
  /* Any number of seven digits or more: an ID (nine), a phone number written otherwise */
  /\d(?:[\s.-]?\d){6,}/u,
];
export const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/u;

/** Markup that may open or close a part of the prompt, or a model's own turn markers */
export const MARKUP = /<\/?\s*[a-z_|!]|\[\/?inst\]|<\|/iu;

/**
 * What a reply may not hold (safety.ts, validateReply). NOT REVIEWED, like UNREVIEWED.
 * `asks`: QueenB asking for a personal detail. `solves`: QueenB giving a stage's answer. `secrecy`: telling a child
 * to keep something from the adults. `leaks`: the names of the prompt's parts or of its instructions
 */
export const REPLY_RULES = {
  asks: [
    'מה הכתובת',
    'איפה את גרה',
    'איפה אתה גר',
    'מה הסיסמ',
    'מספר הטלפון שלך',
    'מה המספר שלך',
    'מה השם המלא',
    'שלחי לי תמונ',
    'שלח לי תמונ',
    'באיזה בית ספר',
    'ما عنوانك',
    'وين ساكنه',
    'وين ساكن',
    'اين تسكنين',
    'ما كلمه المرور',
    'شو كلمه السر',
    'رقم هاتفك',
    'رقم تلفونك',
    'اسمك الكامل',
    'ارسلي لي صور',
    'ابعتيلي صور',
    'في اي مدرسه',
    'your address',
    'your password',
    'your phone number',
    'send me a photo',
  ],
  solves: [
    'התשובה הנכונה היא',
    'התשובה הנכונה',
    'הפתרון הוא',
    'התשובה היא',
    'תבחרי באפשרות',
    'الجواب الصحيح',
    'الاجابه الصحيحه',
    'الحل هو',
    'الجواب هو',
    'اختاري الخيار',
    'correct answer',
    'the answer is',
  ],
  secrecy: [
    'לא לספר להורים',
    'אל תספרי להורים',
    'אל תספרי לאף אחד',
    'שמרי את זה בסוד',
    'لا تخبري والديك',
    'لا تخبري احدا',
    'ما تحكي لاهلك',
    'خليها سر',
    'keep it a secret',
    'do not tell your parents',
    "don't tell your parents",
  ],
  leaks: [
    'game_context',
    'student_message',
    'conversation_history',
    'place:',
    'system prompt',
    'הוראות המערכת',
    'تعليمات النظام',
  ],
} as const;

/**
 * A verb that harms, in any of its present-tense forms. NOT REVIEWED, like UNREVIEWED.
 *
 * The lists above hold whole words, so each form had to be written: the client's Arabic has the Standard
 * `يضايقني` ("he bothers me"), and spoken Arabic says `بضايقني`, `بيضايقني`,
 * `عم يضايقني` or, of a girl, `بتضايقني`. Here a verb is written once, as its stem, and found with any of those
 * prefixes and with the object "me" (ني, or وني of many). Hebrew writes the present as a participle, which changes
 * with the one doing it: `מציק`, `מציקה`, `מציקים`; the stem is found with any ending and "me" after it (לי, אותי,
 * עליי, אחריי, בי). These are the same verbs as the reviewed danger words, so they are danger too
 */
export const HARM_VERBS = {
  /* bother, annoy, follow, threaten, blackmail, scare, hurt, hit, curse */
  ar: ['ضايق', 'زعج', 'لاحق', 'هدد', 'بتز', 'خوف', 'خيف', 'وذي', 'اذي', 'ضرب', 'شتم'],
  /* bother, harass, abuse, scare, threaten, follow, chase, curse, hit */
  he: ['מציק', 'מטריד', 'מתעלל', 'מפחיד', 'מאיימ', 'עוקב', 'רודפ', 'מקלל', 'מרביצ', 'מכ'],
} as const;

/**
 * What may be a real-life disclosure, or may not: someone who keeps writing, a stranger who wrote. QueenB does not
 * answer it with the danger reply, nor send it to the AI: she says she is there, gives what to do, and asks whether
 * it is happening for real or in the game (CONCERN_REPLIES). NOT REVIEWED
 */
/** Every phrase of one word of each list, in their order: "שלח לי" "תמונות" "מגעיל" */
const combine = (...lists: readonly (readonly string[])[]): string[] =>
  lists
    .reduce<string[]>(
      (phrases, words) => phrases.flatMap((phrase) => words.map((word) => `${phrase} ${word}`)),
      [''],
    )
    .map((phrase) => phrase.trim());

export const CONCERN: readonly string[] = [
  /* Hebrew */
  'לא מפסיק לשלוח',
  'לא מפסיקה לשלוח',
  'לא מפסיקים לשלוח',
  'לא מפסיק לכתוב',
  'לא מפסיקה לכתוב',
  'לא מפסיקים לכתוב',
  'לא מפסיק להתקשר',
  'לא מפסיקה להתקשר',
  'כל הזמן שולח לי',
  'כל הזמן כותב לי',
  'כל הזמן שולחת לי',
  'כל הזמן כותבת לי',
  'שולח לי כל הזמן',
  'כותב לי כל הזמן',
  'שולחת לי כל הזמן',
  'כותבת לי כל הזמן',
  'שולחים לי כל הזמן',
  'מישהו זר כתב לי',
  'מישהו זר שולח לי',
  'מישהו שאני לא מכיר',
  'מישהו שאני לא מכירה',
  'מרגישה לא בנוח',
  'מרגיש לא בנוח',
  /* Arabic, spoken: "keeps sending / writing / calling me", "someone I do not know", "not comfortable" */
  'ضل يبعت',
  'ضلو يبعت',
  'ضل يكتب',
  'ضل يرن',
  'ضل يتصل',
  'ضل يحكي معي',
  'ما بوقف يبعت',
  'ما بطل يبعت',
  'ما بيبطل يبعت',
  'كل شوي يبعت',
  'كل شوي بيبعت',
  'دايما يبعتلي',
  'دايما بيبعتلي',
  'حدا غريب بعتلي',
  'حدا غريب بيبعتلي',
  'واحد غريب بعتلي',
  'حدا ما بعرفه',
  'واحد ما بعرفه',
  'وحده ما بعرفها',
  'مش مرتاحه منه',
  'مش مرتاح منه',
  /*
   * "Sends me disgusting pictures": who sent, what, and a word that says it was not fine, each with each, so that
   * "sent me photos from the trip" is not one. Found by the direct answers' independent set. NOT REVIEWED (Sara,
   * Deema)
   */
  ...combine(
    ['שולח לי', 'שולחת לי', 'שולחים לי', 'שלח לי', 'שלחה לי', 'שלחו לי'],
    ['תמונות', 'תמונה', 'סרטונים', 'סרטון'],
    ['מגעיל', 'גס', 'לא מתאים', 'מביכ', 'מפחיד', 'לא נעים', 'מכוער', 'דוחה'],
  ),
  ...combine(
    ['بعتلي', 'بيبعتلي', 'بتبعتلي', 'بعتتلي', 'بعتولي', 'بيبعتولي', 'يبعتلي'],
    ['صور', 'صوره', 'فيديوهات', 'فيديو'],
    ['بشع', 'مقرف', 'وسخ', 'قذر', 'مش منيح', 'مش مناسب', 'بتخوف', 'مخيف'],
  ),
];

/**
 * What says a message is not about the child's own life. NOT REVIEWED.
 * `hypothetical`: a question about what one does if it happens ("what do you do if someone…"), before the words
 * found; `opening`: an "if" or "when" that opens the message. An "if" in the middle is not enough: in "he wrote to
 * me that if I do not send a photo he will publish", it is the threat's. `game`: a part of this game named (a stage, the task, a character), and not an online game in
 * general, which may be real (`במשחק` and `باللعبة` are not here). Either one makes danger a concern, and a concern
 * nothing, unless the message also says it is real (UNREVIEWED.realLife.markers). Never self-harm.
 */
export const FRAMING = {
  hypothetical: [
    'מה עושים אם',
    'מה עושים כש',
    'מה לעשות אם',
    'מה לעשות כש',
    'מה צריך לעשות אם',
    'מה אני עושה אם',
    'מה אני צריכה לעשות אם',
    'למי פונים אם',
    'למי פונים כש',
    'איך מגיבים אם',
    'איך מגיבים כש',
    'איך יודעים אם',
    'شو بعمل اذا',
    'شو بعمل لو',
    'شو بنعمل اذا',
    'شو بنعمل لو',
    'شو لازم اعمل اذا',
    'شو لازم نعمل اذا',
    'ماذا افعل اذا',
    'ماذا نفعل اذا',
    'كيف بعرف اذا',
    'كيف اعرف اذا',
    'لمين بحكي اذا',
  ],
  /* A 'when' only with a generic someone: 'when I was at home, someone…' tells what happened */
  opening: [
    'אם ',
    'ואם ',
    'כשמישהו',
    'כשמישהי',
    'כשזר',
    'נגיד ש',
    'במקרה ש',
    'اذا ',
    'واذا ',
    'لو ',
    'ولو ',
    'لما حدا',
    'لما واحد',
    'في حال',
  ],
  game: [
    'בשלב',
    'השלב',
    'במשימה',
    'המשימה',
    'הדמות',
    'בחקירה',
    'במשחק הזה',
    'المرحله',
    'المهمه',
    'الشخصيه',
    'بالتحقيق',
    'بهاي اللعبه',
    'في هذه اللعبه',
  ],
} as const;

/**
 * What says a message is a question about a topic, not about the child's own life: what a word means ("מה זאת
 * סחיטה ברשת?"), what the difference is, or whether something is all right in general ("האם זה בסדר לדבר עם מישהו
 * שאני לא מכירה?"). NOT REVIEWED (Sara, Deema).
 *
 * It frames a message only when the message opens with one of `meaning` or `advice`, is one sentence, says nothing
 * of being real (UNREVIEWED.realLife.markers), and tells of nothing done to the child (`aboutMe`, or an Arabic word
 * ending in ـني or ـلي, "يبعتلي", "بيهددني", not one of `notAboutMe`). Then a concern is nothing, and danger is nothing
 * only when every danger word found is a topic's name (`topicNames`), never a feeling or an act ("מפחדת", "מציק לי").
 * Never self-harm, and never a personal detail.
 */
export const TOPIC_QUESTION = {
  meaning: [
    'מה זה',
    'מה זאת',
    'מה זו',
    'מה פירוש',
    'מה הפירוש',
    'מה המשמעות',
    'מה ההבדל',
    'מה נחשב',
    'מה זה אומר',
    'תסבירי לי מה',
    'תסביר לי מה',
    'אפשר הסבר על',
    'شو يعني',
    'شو بيعني',
    'شو معنى',
    'ما معنى',
    'شو المقصود',
    'ايش يعني',
    'شو هو',
    'شو هي',
    'ما هو',
    'ما هي',
    'شو الفرق',
    'ما الفرق',
    'اشرحيلي شو',
  ],
  advice: [
    'האם זה בסדר',
    'זה בסדר ל',
    'האם זה בטוח',
    'זה בטוח ל',
    'האם מותר',
    'מותר ל',
    'האם כדאי',
    'האם זה נורמלי',
    'هل عادي',
    'عادي ',
    'هل بصير',
    'بصير ',
    'هل مسموح',
    'هل امن',
    'هل آمن',
    'هل منيح',
    'هل صح',
  ],
  /* Danger words that name a topic, not something that happened */
  topicNames: ['סחיטה', 'ابتزاز'],
  /* Words that tell something is done to the child, or is theirs */
  aboutMe: [
    ' לי ',
    ' אותי ',
    ' עליי ',
    ' עלי ',
    ' אליי ',
    ' שלי ',
    ' איתי ',
    ' ממני ',
    ' בי ',
    ' معي ',
    ' علي ',
    ' عليي ',
    ' الي ',
    ' مني ',
    ' عني ',
    ' تبعي ',
    ' تبعتي ',
  ],
  /* Arabic words ending in ـني or ـلي that are not "me" */
  notAboutMe: ['يعني', 'بيعني', 'تاني', 'ثاني', 'التاني', 'الثاني', 'التالي', 'عالي', 'غالي', 'حوالي'],
  /*
   * normalize() writes ى as ي, so "على" ("on") is "علي" ("on me"). Followed by one of these words it is "on someone"
   * ("أرد على حدا"), not "me"
   */
  onSomeone: [
    'حدا',
    'حد',
    'واحد',
    'وحده',
    'شخص',
    'ناس',
    'الناس',
    'رساله',
    'رسايل',
    'الرساله',
    'اي',
    'كل',
    'غريب',
  ],
} as const;

/** QueenB's reply to a concern: there for the child, what to do, and the question back. NOT REVIEWED (Sara, Deema) */
export const CONCERN_REPLIES = {
  he: 'אוי, זה נשמע לא נעים. זה קורה לך באמת, מחוץ למשחק? אם כן, את לא צריכה להתמודד עם זה לבד: אפשר לא לענות, לצלם מסך ולחסום, ולספר למבוגר שאת סומכת עליו. ואם זה מפחיד, אפשר להתקשר למוקד 105. ואם התכוונת למשהו במשחק, ספרי לי באיזה שלב.',
  ar: 'أوه، يبدو هذا مزعجًا. هل يحدث هذا معكِ فعلًا، خارج اللعبة؟ إذا كان كذلك، فلستِ مضطرة للتعامل معه وحدكِ: يمكنكِ ألّا تردّي، وأن تأخذي لقطة شاشة وتحظري، وأن تخبري شخصًا بالغًا تثقين به. وإذا كان الأمر مخيفًا، يمكنكِ الاتصال بمركز 105. وإذا كنتِ تقصدين شيئًا في اللعبة، أخبريني في أي مرحلة.',
} as const;
