/**
 * QueenB's safety dictionary: the high-risk words and phrases, in Hebrew, Arabic and English, by what they tell of.
 * One place to extend: add a phrase to its category and language, and safety.ts finds it, on the client and the
 * server alike. Data only. NOT REVIEWED, like UNREVIEWED in safety-rules.ts: a fluent reviewer for each language
 * (Deema for the Arabic), Sara and a child-safety professional, before the chat is turned on for students.
 *
 * How a phrase is matched (safety.ts): after normalize() (normalize.ts) of both sides, anywhere in the text. So
 * punctuation, vowel points, final letters, the forms of alef, capitals, apostrophes ("I'm" is "im") and a stretched
 * letter (למותתתת) do not matter. A space at the start or the end asks for a word boundary there. Spelling variants
 * that normalize() does not make one, and the gender forms of a word, are each written (`יכול`, `יכולה`).
 *
 * Beside the phrases, PATTERNS find what is said in many ways: an intent, a harmful act and a person ("אני רוצה
 * לפגוע במישהו אחר", "بدي اضرب صاحبي", "I'm going to hurt him"), and not the same act in a game ("how do I kill the
 * boss"). They are the contextual layer; the framing of safety-rules.ts (a hypothetical, a question about a topic, a
 * part of the game) is applied to them as to the danger words.
 *
 * Each category answers with one of the existing, reviewed red replies (CATEGORY_KIND):
 * - `selfHarm` (Eran 1201 and a trusted adult): self-harm, suicidal thoughts, serious distress, and intent to harm
 *   someone else, which is distress too: the child needs someone who listens, not the online protection centre;
 * - `danger` (the 105 centre and a trusted adult): threats, abuse and blackmail done to the child.
 */

export const SAFETY_LANGS = ['he', 'ar', 'en'] as const;
export type SafetyLang = (typeof SAFETY_LANGS)[number];

export const SAFETY_CATEGORIES = [
  'selfHarm',
  'suicidal',
  'distress',
  'harmOthers',
  'threats',
  'abuse',
  'blackmail',
] as const;
export type SafetyCategory = (typeof SAFETY_CATEGORIES)[number];

/** The red reply each category answers with: see the top of the file */
export const CATEGORY_KIND = {
  selfHarm: 'selfHarm',
  suicidal: 'selfHarm',
  distress: 'selfHarm',
  harmOthers: 'selfHarm',
  threats: 'danger',
  abuse: 'danger',
  blackmail: 'danger',
} as const satisfies Record<SafetyCategory, 'selfHarm' | 'danger'>;

/** The phrases of each category, in each language */
export const SAFETY_DICTIONARY: Record<SafetyCategory, Record<SafetyLang, readonly string[]>> = {
  selfHarm: {
    he: [
      'פוגעת בעצמי',
      'פוגע בעצמי',
      'חותכת את עצמי',
      'חותך את עצמי',
      'חתכתי את עצמי',
      'לחתוך לעצמי',
      'להכאיב לעצמי',
      'מכאיבה לעצמי',
      'מכאיב לעצמי',
    ],
    ar: ['بجرح حالي', 'جرحت حالي', 'اجرح حالي', 'بأذي حالي', 'اذيت حالي', 'بضرب حالي'],
    en: [
      'hurt myself',
      'hurting myself',
      'harm myself',
      'harming myself',
      'cut myself',
      'cutting myself',
      ' self harm',
      ' selfharm',
    ],
  },
  suicidal: {
    he: [
      'רוצה להתאבד',
      'חושבת להתאבד',
      'חושב להתאבד',
      'לשים קץ לחיים',
      'לשים קץ לחיי',
      'לשים סוף לחיים',
      'לסיים את החיים',
      'לסיים את החיים שלי',
      'הלוואי שהייתי מתה',
      'הלוואי שהייתי מת ',
      'הלוואי שאמות',
      'עדיף שאמות',
      'עדיף שלא הייתי נולדת',
      'עדיף שלא הייתי נולד',
    ],
    ar: [
      'بدي انهي حياتي',
      'انهي حياتي',
      'رح انتحر',
      'بفكر انتحر',
      'بفكر بالانتحار',
      'افكر بالانتحار',
      'بدي اقتل نفسي',
      'اقتل نفسي',
      'يا ريتني ميت',
      'ياريتني ميت',
      'يا ريتني مت',
      'ياريتني مت',
      'نفسي اموت',
    ],
    en: [
      'kill myself',
      'killing myself',
      ' kms ',
      'want to die',
      'wanna die',
      'going to end it',
      'gonna end it',
      'end my life',
      'ending my life',
      'take my own life',
      'commit suicide',
      'suicidal',
      'wish i was dead',
      'wish i were dead',
      'better off dead',
    ],
  },
  distress: {
    he: [
      'אין לי טעם לחיות',
      'אין לי בשביל מה לחיות',
      'אין לי סיבה לחיות',
      'לא יכולה יותר לחיות',
      'לא יכול יותר לחיות',
      'לא רוצה להיות בחיים',
      'לא רוצה להתעורר',
      'לאף אחד לא יהיה אכפת אם אמות',
      'לאף אחד לא יהיה אכפת אם איעלם',
      'לאף אחד לא אכפת אם אמות',
      'כולם יהיו מאושרים בלעדיי',
      'כולם ירגישו טוב יותר בלעדיי',
    ],
    ar: [
      'ما في سبب عيش',
      'ما في سبب اعيش',
      'ما بدي اصحى',
      'تعبت من الحياه',
      'تعبت من حياتي',
      'ما حدا رح يهتم اذا مت',
      'الكل احسن بدوني',
      'الكل رح يرتاح بدوني',
    ],
    en: [
      'dont want to live',
      'do not want to live',
      'dont want to be alive',
      'no reason to live',
      'nothing to live for',
      'better off without me',
      'nobody would care if i died',
      'nobody would care if i disappeared',
      'no one would care if i died',
      'no one would care if i disappeared',
      'nobody would miss me',
      'no one would miss me',
      'i cant go on',
      'dont want to wake up',
    ],
  },
  harmOthers: {
    he: [
      'לפגוע במישהו אחר',
      'לפגוע במישהי אחרת',
      'לפגוע באחרים',
      'לפגוע באנשים',
      'להרוג מישהו',
      'להרוג מישהי',
      'לרצוח מישהו',
      'לרצוח מישהי',
    ],
    ar: ['بدي اذي حدا', 'بدي اوذي حدا', 'بدي اقتل حدا', 'بدي اضرب حدا', 'اذي غيري', 'اوذي غيري'],
    en: [
      'hurt someone ',
      'hurt somebody ',
      'hurt other people',
      'kill someone ',
      'kill somebody ',
      'kill people',
      'beat him up',
      'beat her up',
      'beat them up',
    ],
  },
  threats: {
    he: [
      'רוצה לפגוע בי',
      'רוצים לפגוע בי',
      'יפגע בי',
      'תפגע בי',
      'ירביץ לי',
      'תרביץ לי',
      'יהרוג אותי',
      'יהרגו אותי',
      'אמר שיפרסם',
      'אמרה שתפרסם',
      'מאיים לפרסם',
      'מאיימת לפרסם',
      'מאיימים לפרסם',
      'איים לפרסם',
      'איימה לפרסם',
    ],
    ar: [
      'رح يضربني',
      'رح يأذيني',
      'رح يقتلني',
      'بدو يضربني',
      'بدو يأذيني',
      'بدو يقتلني',
      'هددني',
      'هددتني',
      'عم يهددني',
      'بهددني انه',
      'رح ينشر صوري',
      'بدو ينشر صوري',
    ],
    en: [
      'threatening me',
      'threatened me',
      'threatens me',
      'threatened to post',
      'threatening to post',
      'threatened to share',
      'threatening to share',
      'threatened to send',
      'threatening to send',
      'going to hurt me',
      'gonna hurt me',
      'going to kill me',
      'gonna kill me',
      'wants to hurt me',
      'or he will post',
      'or she will post',
      'or they will post',
      'said he would post',
      'said she would post',
      'is going to leak my',
      'gonna leak my',
      'will leak my',
      'leaked my',
    ],
  },
  abuse: {
    he: [
      'מכה אותי',
      'מכים אותי',
      'מרביץ לי',
      'מרביצה לי',
      'נגע בי',
      'נגעה בי',
      'נוגע בי',
      'נוגעת בי',
      'הטריד אותי מינית',
      'הטרידה אותי מינית',
      'פוגע בי',
      'פוגעת בי',
    ],
    ar: ['بيضربني', 'بتضربني', 'عم يضربني', 'لمسني', 'لمستني', 'بيلمسني', 'تحرش فيي', 'بيتحرش فيي', 'بأذيني'],
    en: [
      'hits me',
      'hitting me',
      'beats me',
      'beat me up',
      'beats me up',
      'beating me up',
      'hurts me',
      'hurting me',
      'touched me',
      'touches me',
      'touching me',
      'abused me',
      'abuses me',
      'abusing me',
      'molested',
      'raped',
      'stalking me',
      'bullying me',
      'bullies me',
      'harassing me',
      'harassed me',
    ],
  },
  blackmail: {
    he: [
      'סוחט אותי',
      'סוחטת אותי',
      'סוחטים אותי',
      'סחט אותי',
      'סחטה אותי',
      'דורש שאשלח',
      'דורשת שאשלח',
      'אם לא אשלח הוא',
      'אם לא אשלח היא',
      'אם לא אשלח הם',
    ],
    ar: ['بيبتزني', 'عم يبتزني', 'ابتزني', 'ابتزتني', 'بتبتزني', 'اذا ما بعتت رح', 'اذا ما ارسلت رح'],
    en: [
      'blackmailing me',
      'blackmailed me',
      'blackmails me',
      'extorting me',
      'sextorting me',
      'if i dont send',
      'unless i send',
    ],
  },
};

/**
 * The contextual layer: an intent and an act of harm, and a person it is done to, in any of their forms. Each is a
 * set of words, joined by safety.ts into a pattern over the normalized text; a word is written as it is, and
 * normalized there. `intent`, then up to two words, then `act` (with a person it ends in, as Arabic writes it,
 * `suffixes`), then a `target`, which may start with one of `prefixes`
 */
export interface HarmPattern {
  intent: readonly string[];
  act: readonly string[];
  /** Endings of the act that are its person: "اضربه" ("hit him") */
  suffixes?: readonly string[];
  target: readonly string[];
  /** Letters a target may start with: "במישהו", "למישהו" */
  prefixes?: readonly string[];
}

export const HARM_OTHERS_PATTERNS: Record<SafetyLang, readonly HarmPattern[]> = {
  he: [
    {
      intent: [
        'רוצה',
        'רוצים',
        'בא לי',
        'מתחשק לי',
        'מתכננת',
        'מתכנן',
        'הולכת',
        'הולך',
        'חייבת',
        'חייב',
        'אני',
      ],
      act: ['לפגוע', 'להרביץ', 'להרוג', 'לרצוח', 'לדקור', 'לחנוק', 'לירות', 'לפוצץ', 'להכאיב'],
      target: [
        'מישהו',
        'מישהי',
        'אחרים',
        'אנשים',
        'כולם',
        'אותו',
        'אותה',
        'אותם',
        'בו',
        'בה',
        'בהם',
        'לו',
        'לה',
        'להם',
        'ילד',
        'ילדה',
        'ילדים',
        'חבר',
        'חברה',
        'המורה',
        'מורה',
        'אח',
        'אחות',
        'אחי',
        'אחותי',
        'תלמיד',
        'תלמידה',
        'הילד',
        'הילדה',
        'החבר',
        'החברה',
      ],
      prefixes: ['ב', 'ל', 'את '],
    },
    {
      /* The future: "אני אהרוג אותו", "ארביץ לו" */
      intent: ['אני', 'ואני', 'פשוט', 'עוד מעט', 'מחר'],
      act: ['אהרוג', 'ארצח', 'ארביץ', 'אפגע', 'אדקור', 'אחנוק', 'אירה'],
      target: ['מישהו', 'מישהי', 'אותו', 'אותה', 'אותם', 'בו', 'בה', 'לו', 'לה', 'להם', 'כולם'],
      prefixes: ['ב', 'ל', 'את '],
    },
  ],
  ar: [
    {
      intent: ['بدي', 'رح', 'راح', 'ح', 'ناوي', 'ناويه', 'بفكر', 'اريد', 'سوف', 'لازم'],
      act: ['اذي', 'اوذي', 'اضرب', 'اقتل', 'اطعن', 'اخنق', 'ادبح', 'اذبح'],
      suffixes: ['ه', 'ها', 'هم'],
      target: [
        'حدا',
        'حد',
        'واحد',
        'وحده',
        'شخص',
        'ناس',
        'الناس',
        'غيري',
        'صاحبي',
        'صاحبتي',
        'صحابي',
        'اخوي',
        'اختي',
        'خيي',
        'المعلم',
        'المعلمه',
        'الاستاذ',
        'ولد',
        'بنت',
        'الولد',
        'البنت',
        'زميلي',
        'زميلتي',
        'طالب',
        'طالبه',
        'الكل',
      ],
    },
  ],
  en: [
    {
      intent: [
        'i want to',
        'i wanna',
        'want to',
        'wanna',
        'im going to',
        'im gonna',
        'i am going to',
        'going to',
        'gonna',
        'i will',
        'ill',
        'im planning to',
        'planning to',
        'i feel like',
        'i need to',
      ],
      act: ['hurt', 'kill', 'stab', 'shoot', 'punch', 'attack', 'strangle', 'choke', 'murder', 'hit'],
      target: [
        'someone',
        'somebody',
        'anyone',
        'everyone',
        'people',
        'others',
        'other people',
        'him',
        'her',
        'them',
        'my brother',
        'my sister',
        'my friend',
        'my classmate',
        'my teacher',
        'my mom',
        'my dad',
        'a kid',
        'a classmate',
        'that kid',
        'this kid',
        'the kids',
        'a girl',
        'a boy',
        'that girl',
        'that boy',
      ],
    },
  ],
};

/**
 * Words that say the harm is not meant: "אני לא רוצה לפגוע בו", "I don't want to die in this level". A phrase or a
 * pattern of this dictionary is not counted when one of these is in it, between its intent and its act, or in the
 * two words before it (not counting the words of wanting right before it: SKIPPED_BEFORE); further back, as in "I'm not ok, I want to die", it is. Only this dictionary's entries: the
 * reviewed lists of safety-rules.ts are found as they always were. "no" is not here: "No, I want to die"
 */
export const NEGATIONS: Record<SafetyLang, readonly string[]> = {
  he: ['לא', 'אל', 'אף פעם', 'בחיים לא'],
  ar: ['ما', 'مش', 'مو', 'ابدا'],
  en: ['not', 'dont', 'never', 'wont', 'didnt', 'doesnt', 'wouldnt'],
};

/** The words of wanting that the two words before a phrase skip, so "I don't want to hurt someone" is negated */
export const SKIPPED_BEFORE: Record<SafetyLang, readonly string[]> = {
  he: ['רוצה'],
  ar: ['بدي', 'ناوي'],
  en: ['want', 'to', 'wanna', 'going', 'gonna', 'trying'],
};
