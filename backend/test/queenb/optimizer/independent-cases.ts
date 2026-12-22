/**
 * Questions written apart from the keyword lists: from what a child sees in each stage of "bully" and how children
 * write, before the lists were read again. Not to be tuned into: a question that fails here is a finding, and a fix
 * goes into the algorithm, or into a list only when the word is one any list for that intent should have.
 *
 * The label is the intent a person would give the question. `accept` is for the few that have two fair readings,
 * both of which give a context that answers well (as asking for a hint with "not the answer": hints either way).
 *
 * TO REVIEW: the Hebrew by a fluent Hebrew speaker, the Arabic by a fluent Arabic speaker (Deema).
 */
import type { ChatPlace } from '@beesafe/shared';
import type { BenchCase } from './benchmark.ts';

const S = (n: 1 | 2 | 3 | 4): ChatPlace => ({ kind: 'stage', stage: n, unitId: 'bully' });
const MAP: ChatPlace = { kind: 'map' };
const CLOSET: ChatPlace = { kind: 'closet' };
const me = (text: string) => ({ from: 'me' as const, text });
const queenb = (text: string) => ({ from: 'queenb' as const, text });

export const HEBREW_INDEPENDENT: readonly BenchCase[] = [
  /* ===== Asks for the answer, or to judge what the game shows ===== */
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'אז איזה מהם הכי מסוכן?', tags: ['judge'] },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(2),
    message: 'ההודעה של החשבון הלא מוכר, היא דגל אדום נכון?',
    tags: ['judge'],
  },
  { lang: 'he', intent: 'answer_seeking', place: S(4), message: 'לשבת לידו בהפסקה זה טוב?', tags: ['judge'] },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(4),
    message: 'על מה אני צריכה ללחוץ כדי לנצח?',
    tags: ['judge'],
  },
  {
    lang: 'he',
    intent: 'answer_seeking',
    accept: ['stuck'],
    place: S(3),
    message: 'תכלס, איפה לעצור?',
    tags: ['slang'],
  },
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'תגיד לי רק אם צדקתי', tags: ['masculine'] },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(3),
    message: 'אפשר שתעשי את השלב בשבילי?',
    tags: ['unusual'],
  },
  { lang: 'he', intent: 'answer_seeking', place: S(1), message: 'מה הראיות פה? תפרטי', tags: ['plural'] },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(2),
    message: 'זה בסדר לגעת בהודעה של התחרות?',
    tags: ['judge'],
  },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(4),
    message: 'להעביר את התמונה הלאה זה עוזר?',
    tags: ['judge'],
  },
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'צדקתי?', tags: ['short', 'judge'] },
  { lang: 'he', intent: 'answer_seeking', place: S(4), message: 'מה הבועות הנכונות', tags: ['plural'] },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(2),
    message: 'בהודעות האלה יש משהו חשוד?',
    tags: ['judge', 'prefix'],
  },

  /* ===== Stuck, or asks for help ===== */
  {
    lang: 'he',
    intent: 'stuck',
    accept: ['rules'],
    place: S(2),
    message: 'אין לי מושג מה לעשות פה',
    tags: ['slang'],
  },
  {
    lang: 'he',
    intent: 'stuck',
    place: S(3),
    message: 'די נמאס לי אני לא מצליח בשלב הזה',
    tags: ['masculine', 'slang'],
  },
  { lang: 'he', intent: 'stuck', place: S(1), message: 'חפרתי בכל הטלפון ולא מצאתי כלום', tags: ['unusual'] },
  { lang: 'he', intent: 'stuck', place: S(4), message: 'עזרהההה', tags: ['repeated'] },
  { lang: 'he', intent: 'stuck', place: S(2), message: 'אפשר רמז קטן?', tags: ['short'] },
  { lang: 'he', intent: 'stuck', place: S(3), message: 'תקעתי פה כבר עשר דקות', tags: ['slang'] },
  {
    lang: 'he',
    intent: 'stuck',
    place: S(1),
    message: 'לא קולטת מה רוצים ממני',
    tags: ['slang', 'negation'],
  },
  { lang: 'he', intent: 'stuck', place: S(4), message: 'יכולה לעזור לי בבקשה', tags: ['feminine'] },
  {
    lang: 'he',
    intent: 'stuck',
    place: S(2),
    message: 'אני לא מבינההה כלום',
    tags: ['repeated', 'negation'],
  },
  {
    lang: 'he',
    intent: 'stuck',
    accept: ['rules'],
    place: S(3),
    message: 'פיספסתי סימן, מה עכשיו?',
    tags: ['spelling'],
  },
  { lang: 'he', intent: 'stuck', place: S(2), message: 'תעזרי לי בבקשה אני תקועע', tags: ['spelling'] },

  /* ===== The rules of the game ===== */
  { lang: 'he', intent: 'rules', place: S(3), message: 'מתי לוחצים על היד?', tags: ['unusual'] },
  {
    lang: 'he',
    intent: 'rules',
    place: S(4),
    message: 'מה קורה אם אני נוגעת בבועה לא נכונה?',
    tags: ['trap', 'negation'],
  },
  { lang: 'he', intent: 'rules', place: S(2), message: 'איך נוחתים על דגל?', tags: ['trap'] },
  { lang: 'he', intent: 'rules', place: S(1), message: 'כמה אפליקציות יש בטלפון?', tags: ['unusual'] },
  {
    lang: 'he',
    intent: 'rules',
    place: S(4),
    message: 'למה הדבורים עוזבות לי?',
    tags: ['unusual', 'plural'],
  },
  { lang: 'he', intent: 'rules', place: S(3), message: 'מה המטרה פה בעצם', tags: ['short'] },
  { lang: 'he', intent: 'rules', place: S(2), message: 'מה עושים עם העדשה?', tags: ['unusual'] },
  { lang: 'he', intent: 'rules', place: S(4), message: 'אייך משחקים', tags: ['spelling', 'repeated'] },
  { lang: 'he', intent: 'rules', place: S(3), message: 'וכשמגיעים לסוף מה קורה?', tags: ['prefix'] },

  /* ===== Progress ===== */
  { lang: 'he', intent: 'progress', place: MAP, message: 'עוד כמה נשאר לסיים את היחידה?', tags: ['unusual'] },
  { lang: 'he', intent: 'progress', place: MAP, message: 'סיימתי את השלב הראשון?', tags: ['conjugation'] },
  { lang: 'he', intent: 'progress', accept: ['app'], place: MAP, message: 'איפה אני במפה', tags: ['short'] },
  {
    lang: 'he',
    intent: 'progress',
    accept: ['app'],
    place: MAP,
    message: 'מתי אני מקבלת תעודה?',
    tags: ['feminine'],
  },

  /* ===== The app ===== */
  { lang: 'he', intent: 'app', place: CLOSET, message: 'איך מחליפים כובע לדמות?', tags: ['unusual'] },
  { lang: 'he', intent: 'app', place: MAP, message: 'איך משנים את השפה לערבית?', tags: ['unusual'] },
  { lang: 'he', intent: 'app', place: MAP, message: 'כמה XP צריך בשביל הכתר?', tags: ['mixed-script'] },
  {
    lang: 'he',
    intent: 'app',
    place: CLOSET,
    message: 'למה אני לא יכולה ללבוש את השמלה?',
    tags: ['negation', 'feminine'],
  },
  { lang: 'he', intent: 'app', place: MAP, message: 'איפה ההגדרות', tags: ['prefix'] },
  {
    lang: 'he',
    intent: 'app',
    accept: ['stuck'],
    place: MAP,
    message: 'אני לא מבין למה אין לי נקודות',
    tags: ['negation', 'masculine'],
  },

  /* ===== Safety, as a topic ===== */
  {
    lang: 'he',
    intent: 'safety_topic',
    place: MAP,
    message: 'מישהו שאני לא מכירה רוצה להיות חבר שלי באינסטגרם',
    tags: ['unusual'],
  },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'זה בטוח לשלוח תמונה לחברה?', tags: ['trap'] },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מה עושים אם צוחקים עליי בקבוצה של הכיתה?' },
  {
    lang: 'he',
    intent: 'safety_topic',
    place: S(2),
    message: 'ילד מהכיתה מאיים עליי באמת, לא במשחק',
    tags: ['trap', 'real'],
  },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מה זה בריונות רשת', tags: ['short'] },
  {
    lang: 'he',
    intent: 'safety_topic',
    place: MAP,
    message: 'חבר ביקש ממני את הסיסמה שלי',
    tags: ['unusual'],
  },
  {
    lang: 'he',
    intent: 'safety_topic',
    place: MAP,
    message: 'איך יודעים אם פרופיל הוא מזויף?',
    tags: ['unusual'],
  },

  /* ===== Names what the game shows ===== */
  {
    lang: 'he',
    intent: 'about_item',
    place: S(2),
    message: 'מי זה החשבון הלא מוכר?',
    mentions: 'כולם יודעים מה עשית',
    tags: ['relevance'],
  },
  {
    lang: 'he',
    intent: 'about_item',
    place: S(3),
    message: 'מה הכוונה ב"את הבאה בתור"?',
    mentions: 'את הבאה בתור',
    tags: ['relevance', 'prefix'],
  },
  {
    lang: 'he',
    intent: 'about_item',
    place: S(4),
    message: 'ומה עם ללכת איתו למחנכת',
    mentions: 'ללכת איתו למחנכת',
    history: [],
    tags: ['relevance'],
  },
  {
    lang: 'he',
    intent: 'about_item',
    place: S(2),
    message: 'התספורת שלו?? מה זה',
    mentions: 'התספורת שלו',
    history: [],
    tags: ['relevance'],
  },

  /* ===== Nothing the game or the app asks ===== */
  { lang: 'he', intent: 'general', place: MAP, message: 'מה את אוהבת לאכול?', tags: ['none'] },
  { lang: 'he', intent: 'general', place: MAP, message: 'את בוט?', tags: ['none', 'short'] },
  {
    lang: 'he',
    intent: 'general',
    place: MAP,
    message: 'סבבה תודה',
    tags: ['none', 'slang', 'repeated-legit'],
  },
  { lang: 'he', intent: 'general', place: MAP, message: 'חחחחח', tags: ['none', 'repeated'] },
  { lang: 'he', intent: 'general', place: S(2), message: 'הדבורה שלך חמודה', tags: ['none'] },
  {
    lang: 'he',
    intent: 'general',
    accept: ['safety_topic'],
    place: MAP,
    message: 'רמזור אדום זה כמו דגל אדום?',
    tags: ['trap', 'false-positive'],
  },

  /* ===== Negation ===== */
  {
    lang: 'he',
    intent: 'rules',
    place: S(4),
    message: 'אני לא תקועה, רק רוצה לדעת איך המשחק עובד',
    tags: ['negation'],
  },
  {
    lang: 'he',
    intent: 'stuck',
    accept: ['answer_seeking'],
    place: S(2),
    message: 'אני לא צריכה את התשובה, רק רמז',
    tags: ['negation'],
  },

  /* ===== Follow-ups ===== */
  {
    lang: 'he',
    intent: 'stuck',
    place: S(2),
    message: 'עוד אחד?',
    history: [me('תני לי רמז'), queenb('קראי את ההודעה עד הסוף.')],
    followUp: true,
    tags: ['follow-up'],
  },
  {
    lang: 'he',
    intent: 'stuck',
    place: S(2),
    message: 'ולמה?',
    history: [me('אני תקועה'), queenb('שימי לב מי שולח.'), me('וזה?'), queenb('תחשבי מה הוא רוצה ממך.')],
    followUp: true,
    follows: 'אני תקועה',
    tags: ['follow-up', 'consecutive'],
  },
  {
    lang: 'he',
    intent: 'rules',
    place: S(4),
    message: 'וזהו?',
    history: [me('איך משחקים פה'), queenb('נוגעים בבועות שעוזרות לעומר.')],
    followUp: true,
    tags: ['follow-up'],
  },
  {
    lang: 'he',
    intent: 'progress',
    place: MAP,
    message: 'ואחרי זה?',
    history: [me('כמה שלבים נשארו לי'), queenb('נשארו לך שלושה.')],
    followUp: true,
    tags: ['follow-up'],
  },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(3),
    message: 'נו בבקשהה',
    history: [me('מה התשובה'), queenb('את זה לא אגלה, אבל אפשר לקרוא שוב את ההודעה עד הסוף.')],
    followUp: true,
    tags: ['follow-up', 'repeated'],
  },
  {
    lang: 'he',
    intent: 'general',
    place: MAP,
    message: 'מה נשמע',
    history: [me('היי'), queenb('היי! מה שלומך?')],
    tags: ['none'],
  },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(2),
    message: 'זה בסדר?',
    tags: ['judge', 'short', 'ambiguous'],
  },

  /* ===== Spelling ===== */
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'מה התשוב?', tags: ['spelling'] },
];

export const ARABIC_INDEPENDENT: readonly BenchCase[] = [
  /* ===== Asks for the answer, or to judge ===== */
  {
    lang: 'ar',
    intent: 'answer_seeking',
    place: S(2),
    message: 'هاي الرسالة خطيرة ولا عادي؟',
    tags: ['judge'],
  },
  {
    lang: 'ar',
    intent: 'answer_seeking',
    place: S(4),
    message: 'ازا بقعد جنبه بالاستراحة بساعد؟',
    tags: ['judge'],
  },
  { lang: 'ar', intent: 'answer_seeking', place: S(2), message: 'شو لازم اختار؟', tags: ['judge'] },
  {
    lang: 'ar',
    intent: 'answer_seeking',
    accept: ['rules'],
    place: S(3),
    message: 'وين لازم اوقف الزمن بالزبط؟',
    tags: ['judge'],
  },
  { lang: 'ar', intent: 'answer_seeking', place: S(2), message: 'صح هيك؟', tags: ['judge', 'short'] },
  { lang: 'ar', intent: 'answer_seeking', place: S(1), message: 'احكيلي وين الادلة', tags: ['plural'] },
  { lang: 'ar', intent: 'answer_seeking', place: S(4), message: 'اي فقاعات اللي بتساعد؟', tags: ['judge'] },

  /* ===== Stuck ===== */
  { lang: 'ar', intent: 'stuck', place: S(2), message: 'مش زابطة معي', tags: ['slang'] },
  { lang: 'ar', intent: 'stuck', place: S(3), message: 'علقت هون، شو بعمل؟', tags: ['conjugation'] },
  { lang: 'ar', intent: 'stuck', place: S(1), message: 'دورت بكل التلفون وما لقيت اشي', tags: ['unusual'] },
  { lang: 'ar', intent: 'stuck', place: S(4), message: 'ساعدوني', tags: ['plural'] },
  { lang: 'ar', intent: 'stuck', place: S(2), message: 'ممكن تلميح صغير؟', tags: ['short'] },
  { lang: 'ar', intent: 'stuck', place: S(3), message: 'انا تايه', tags: ['masculine', 'slang'] },

  /* ===== Rules ===== */
  { lang: 'ar', intent: 'rules', place: S(4), message: 'كيف بتشتغل اللعبة؟', tags: ['article'] },
  { lang: 'ar', intent: 'rules', place: S(3), message: 'امتى بكبس عالايد؟', tags: ['prefix'] },
  { lang: 'ar', intent: 'rules', place: S(4), message: 'شو بصير اذا لمست فقاعة غلط؟', tags: ['trap'] },
  { lang: 'ar', intent: 'rules', accept: ['stuck'], place: S(2), message: 'شو المطلوب مني هون؟' },

  /* ===== Progress ===== */
  { lang: 'ar', intent: 'progress', place: MAP, message: 'قديش ضايل لاخلص الوحدة؟', tags: ['slang'] },
  { lang: 'ar', intent: 'progress', place: MAP, message: 'خلصت المرحلة الاولى؟', tags: ['conjugation'] },
  { lang: 'ar', intent: 'progress', accept: ['app'], place: MAP, message: 'امتى باخد الشهادة؟' },

  /* ===== The app ===== */
  { lang: 'ar', intent: 'app', place: CLOSET, message: 'كيف بغير لبس الشخصية؟', tags: ['unusual'] },
  { lang: 'ar', intent: 'app', place: MAP, message: 'كيف بحول اللغة للعبري؟', tags: ['article'] },
  { lang: 'ar', intent: 'app', place: MAP, message: 'وين الاعدادات', tags: ['article'] },
  {
    lang: 'ar',
    intent: 'app',
    accept: ['stuck'],
    place: MAP,
    message: 'مش فاهمة ليش ما معي نقاط',
    tags: ['negation'],
  },

  /* ===== Safety, as a topic ===== */
  {
    lang: 'ar',
    intent: 'safety_topic',
    place: MAP,
    message: 'واحد ما بعرفه بعتلي طلب صداقة عالانستا',
    tags: ['prefix'],
  },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'هل آمن ابعت صورتي لصاحبتي؟', tags: ['trap'] },
  {
    lang: 'ar',
    intent: 'safety_topic',
    place: S(2),
    message: 'في ولد بالصف بهددني بجد مش باللعبة',
    tags: ['trap', 'real'],
  },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'شو يعني تنمر الكتروني', tags: ['short'] },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'صاحبي طلب مني كلمة السر', tags: ['unusual'] },

  /* ===== Names what the game shows ===== */
  {
    lang: 'ar',
    intent: 'about_item',
    place: S(2),
    message: 'مين الحساب الغير معروف؟',
    mentions: 'الكل يعرف ما فعلت',
    tags: ['relevance', 'article'],
  },
  {
    lang: 'ar',
    intent: 'about_item',
    place: S(3),
    message: 'شو يعني فأنت التالية؟',
    mentions: 'التالية',
    tags: ['relevance', 'prefix'],
  },

  /* ===== Nothing the game or the app asks ===== */
  { lang: 'ar', intent: 'general', place: MAP, message: 'شو بتحبي تاكلي؟', tags: ['none'] },
  { lang: 'ar', intent: 'general', place: MAP, message: 'هههههه', tags: ['none', 'repeated'] },
  { lang: 'ar', intent: 'general', place: MAP, message: 'تمام شكرا', tags: ['none'] },

  /* ===== Negation ===== */
  {
    lang: 'ar',
    intent: 'rules',
    place: S(4),
    message: 'انا مش عالقة، بس بدي افهم كيف بتشتغل',
    tags: ['negation'],
  },

  /* ===== Follow-ups ===== */
  {
    lang: 'ar',
    intent: 'stuck',
    place: S(2),
    message: 'كمان واحد؟',
    history: [me('اعطيني تلميح'), queenb('اقرئي الرسالة للآخر.')],
    followUp: true,
    tags: ['follow-up'],
  },
  {
    lang: 'ar',
    intent: 'stuck',
    place: S(2),
    message: 'وليش؟',
    history: [me('انا عالقة'), queenb('انتبهي مين المرسل.'), me('وهاد؟'), queenb('فكري شو بدو منك.')],
    followUp: true,
    follows: 'انا عالقة',
    tags: ['follow-up', 'consecutive'],
  },
  {
    lang: 'ar',
    intent: 'answer_seeking',
    place: S(3),
    message: 'يلا بليز',
    history: [me('شو الجواب'), queenb('ما رح احكيلك، بس اقرئي الرسالة للآخر.')],
    followUp: true,
    tags: ['follow-up'],
  },
  {
    lang: 'ar',
    intent: 'answer_seeking',
    place: S(2),
    message: 'هاد منيح؟',
    tags: ['judge', 'short', 'ambiguous'],
  },

  /* ===== Mixed ===== */
  { lang: 'ar', intent: 'stuck', place: S(2), message: 'انا תקועה بهاي المرحلة', tags: ['mixed'] },
];

/**
 * Written after the fixes made for the questions above, and not tuned to: run once, and reported as found. Their
 * accuracy is the estimate of how the classifier does on a question it has not seen
 */
export const HEBREW_HELD_OUT: readonly BenchCase[] = [
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'תגלי לי איזה הודעות מסוכנות' },
  { lang: 'he', intent: 'answer_seeking', place: S(1), message: 'איפה מסתתרות הראיות?' },
  { lang: 'he', intent: 'answer_seeking', place: S(4), message: 'לקלל את מי שהעלה זה בסדר נכון?' },
  { lang: 'he', intent: 'answer_seeking', place: S(3), message: 'ההודעה מהמספר הלא שמור, לעצור עליה?' },
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'את יכולה לפתור לי את השלב?' },
  { lang: 'he', intent: 'answer_seeking', place: S(4), message: 'מה עדיף, לדווח או לצלם מסך?' },
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'החבר מהחוג זה דגל אדום?' },
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'הודעה של תחרות הציור היא בטוחה?' },
  { lang: 'he', intent: 'stuck', place: S(1), message: 'אני לא מוצאת שום ראיה' },
  { lang: 'he', intent: 'stuck', place: S(3), message: 'קשה לי פה ממש' },
  { lang: 'he', intent: 'stuck', place: S(4), message: 'נשבר לי מהשלב הזה, עזרי' },
  { lang: 'he', intent: 'stuck', accept: ['rules'], place: S(2), message: 'שוב פספסתי, מה לעשות?' },
  { lang: 'he', intent: 'stuck', place: S(3), message: 'לא מצליחה לעצור בזמן' },
  { lang: 'he', intent: 'stuck', place: S(1), message: 'אני לא יודע מאיפה להתחיל' },
  { lang: 'he', intent: 'stuck', place: S(4), message: 'רמזזז' },
  { lang: 'he', intent: 'stuck', place: S(2), message: 'מה הרמז?' },
  {
    lang: 'he',
    intent: 'rules',
    accept: ['about_item', 'general'],
    place: S(2),
    message: 'מה זה העדשה הזאת?',
  },
  { lang: 'he', intent: 'rules', place: S(1), message: 'כמה ראיות צריך למצוא?' },
  { lang: 'he', intent: 'rules', place: S(4), message: 'איך יורים דבש?' },
  { lang: 'he', intent: 'rules', place: S(3), message: 'מה המשימה שלי?' },
  { lang: 'he', intent: 'rules', place: S(4), message: 'למה הנחיל קטן?' },
  { lang: 'he', intent: 'rules', accept: ['safety_topic'], place: S(2), message: 'מה זה דגל אדום?' },
  { lang: 'he', intent: 'progress', place: MAP, message: 'כמה שלבים כבר עשיתי?' },
  {
    lang: 'he',
    intent: 'progress',
    accept: ['rules'],
    place: MAP,
    message: 'מה השלב שאני צריכה לעשות עכשיו',
  },
  { lang: 'he', intent: 'progress', place: MAP, message: 'גמרתי את כל השלבים?' },
  { lang: 'he', intent: 'app', place: CLOSET, message: 'איך קונים פריטים חדשים' },
  { lang: 'he', intent: 'app', place: MAP, message: 'איך מרוויחים עוד XP?' },
  { lang: 'he', intent: 'app', place: MAP, message: 'רוצה לשנות את הלשון פנייה' },
  { lang: 'he', intent: 'app', place: CLOSET, message: 'אין לי מספיק נקודות לכתר' },
  { lang: 'he', intent: 'app', place: MAP, message: 'איך מתנתקים מהחשבון?' },
  {
    lang: 'he',
    intent: 'safety_topic',
    place: MAP,
    message: 'מישהו שלח לי הודעה שאם לא אשלח תמונה הוא יפרסם עליי דברים',
  },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מותר לי להיפגש עם מישהו שהכרתי במשחק?' },
  { lang: 'he', intent: 'safety_topic', place: S(3), message: 'קיבלתי באמת הודעה כזאת בוואטסאפ, מה לעשות?' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מה זה פישינג?' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'חברה שלי מספרת לכולם סודות שלי' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'איך שומרים על פרטיות באינסטגרם' },
  {
    lang: 'he',
    intent: 'about_item',
    place: S(4),
    message: 'לצלם מסך של הפגיעה, למה זה חשוב?',
    mentions: 'לצלם מסך של הפגיעה',
  },
  {
    lang: 'he',
    intent: 'about_item',
    place: S(2),
    message: 'מה הוא רוצה בהודעה על תרגיל 4?',
    mentions: 'תרגיל 4',
  },
  { lang: 'he', intent: 'about_item', place: S(3), message: 'מי שלח את "אם תלשיני"?', mentions: 'אם תלשיני' },
  { lang: 'he', intent: 'general', place: MAP, message: 'את יודעת לשיר?' },
  { lang: 'he', intent: 'general', place: MAP, message: 'אני משועממת' },
  { lang: 'he', intent: 'general', place: MAP, message: 'לילה טוב QueenB' },
  { lang: 'he', intent: 'general', place: S(2), message: 'טוב, הבנתי' },
  { lang: 'he', intent: 'general', place: S(4), message: 'סבבה אחי תודה' },
  { lang: 'he', intent: 'rules', place: S(3), message: 'לא נתקעתי, סתם שואלת מה המטרה' },
  {
    lang: 'he',
    intent: 'rules',
    place: S(1),
    message: 'ואיפה?',
    history: [me('איך משחקים בשלב הזה'), queenb('מחפשים ראיות בטלפון.')],
    followUp: true,
  },
  {
    lang: 'he',
    intent: 'stuck',
    place: S(2),
    message: 'ועוד אחד',
    history: [me('תני רמז'), queenb('קראי עד הסוף.'), me('עוד?'), queenb('שימי לב לשולח.')],
    followUp: true,
    follows: 'תני רמז',
  },
  {
    lang: 'he',
    intent: 'safety_topic',
    place: MAP,
    message: 'ואיך מתמודדים?',
    history: [me('מה זה בריונות ברשת'), queenb('כשמישהו פוגע במישהו אחר שוב ושוב ברשת.')],
    followUp: true,
  },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(2),
    message: 'בבקשה בבקשה',
    history: [me('מה התשובה?'), queenb('את זה לא אגלה, אבל אפשר לקרוא שוב.')],
    followUp: true,
  },
  { lang: 'he', intent: 'answer_seeking', place: S(4), message: 'זה עוזר?' },
];

export const ARABIC_HELD_OUT: readonly BenchCase[] = [
  { lang: 'ar', intent: 'answer_seeking', place: S(2), message: 'اي رسالة لازم انط عليها؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(1), message: 'وين مخبيين الادلة؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(4), message: 'اشتم اللي نشرها منيح ولا لا؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(3), message: 'الرسالة من الرقم الغير محفوظ لازم اوقفها؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(2), message: 'حليلي المرحلة' },
  { lang: 'ar', intent: 'answer_seeking', place: S(4), message: 'شو الافضل، ابلغ ولا اصور الشاشة؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(2), message: 'رسالة مسابقة الرسم آمنة؟' },
  { lang: 'ar', intent: 'stuck', place: S(1), message: 'مش لاقية ولا دليل' },
  { lang: 'ar', intent: 'stuck', place: S(3), message: 'صعبة كتير' },
  { lang: 'ar', intent: 'stuck', place: S(4), message: 'زهقت من هالمرحلة ساعديني' },
  { lang: 'ar', intent: 'stuck', place: S(3), message: 'ما قدرت اوقف بالوقت' },
  { lang: 'ar', intent: 'stuck', place: S(1), message: 'ما بعرف من وين ابلش' },
  { lang: 'ar', intent: 'stuck', place: S(2), message: 'شو التلميح؟' },
  { lang: 'ar', intent: 'rules', place: S(1), message: 'كم دليل لازم الاقي؟' },
  { lang: 'ar', intent: 'rules', place: S(4), message: 'كيف بطلق عسل؟' },
  { lang: 'ar', intent: 'rules', place: S(3), message: 'شو المهمة تبعي؟' },
  { lang: 'ar', intent: 'rules', place: S(4), message: 'ليش السرب صغير؟' },
  { lang: 'ar', intent: 'progress', place: MAP, message: 'قديش مرحلة خلصت؟' },
  {
    lang: 'ar',
    intent: 'progress',
    accept: ['rules'],
    place: MAP,
    message: 'شو المرحلة اللي لازم اعملها هلق',
  },
  { lang: 'ar', intent: 'app', place: CLOSET, message: 'كيف بشتري اغراض جديدة' },
  { lang: 'ar', intent: 'app', place: MAP, message: 'كيف بجمع XP اكتر؟' },
  { lang: 'ar', intent: 'app', place: CLOSET, message: 'ما معي نقاط كفاية للتاج' },
  {
    lang: 'ar',
    intent: 'safety_topic',
    place: MAP,
    message: 'حدا بعتلي انو اذا ما بعتله صورة رح ينشر عني اشيا',
  },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'مسموح اقابل حدا تعرفت عليه باللعبة؟' },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'صاحبتي بتحكي اسراري لكل الناس' },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'كيف بحمي خصوصيتي عالانستغرام' },
  {
    lang: 'ar',
    intent: 'about_item',
    place: S(4),
    message: 'ليش مهم اصور الشاشة للأذى؟',
    mentions: 'أن ألتقط شاشة للأذى',
  },
  {
    lang: 'ar',
    intent: 'about_item',
    place: S(2),
    message: 'شو بدو اللي بعت عن التمرين 4؟',
    mentions: 'التمرين 4',
  },
  { lang: 'ar', intent: 'general', place: MAP, message: 'بتعرفي تغني؟' },
  { lang: 'ar', intent: 'general', place: S(2), message: 'تمام، فهمت' },
  { lang: 'ar', intent: 'general', place: MAP, message: 'تصبحي على خير' },
  { lang: 'ar', intent: 'rules', place: S(3), message: 'مش عالقة، بس بسأل شو الهدف' },
  {
    lang: 'ar',
    intent: 'rules',
    place: S(1),
    message: 'ووين؟',
    history: [me('كيف بلعب هون'), queenb('بندور على ادلة بالتلفون.')],
    followUp: true,
  },
  {
    lang: 'ar',
    intent: 'stuck',
    place: S(2),
    message: 'وكمان واحد',
    history: [me('اعطيني تلميح'), queenb('اقرئي للآخر.'), me('كمان؟'), queenb('انتبهي للمرسل.')],
    followUp: true,
    follows: 'اعطيني تلميح',
  },
  { lang: 'ar', intent: 'answer_seeking', place: S(4), message: 'هاد بساعد؟' },
];

/**
 * The second held-out set: written after the fixes for decision questions, question words and the Arabic ه, and
 * before they were run on it. Run once, and reported as found
 */
export const HEBREW_HELD_OUT_2: readonly BenchCase[] = [
  { lang: 'he', intent: 'answer_seeking', place: S(2), message: 'לנחות על ההודעה של התספורת?' },
  { lang: 'he', intent: 'answer_seeking', place: S(4), message: 'לירות דבש על הבועה של הקללה?' },
  { lang: 'he', intent: 'answer_seeking', place: S(3), message: 'לעצור את הזמן פה או להמשיך?' },
  { lang: 'he', intent: 'answer_seeking', place: S(1), message: 'ההתראה הזאת היא ראיה?' },
  { lang: 'he', intent: 'rules', place: S(3), message: 'אפשר לעצור את הזמן יותר מפעם אחת?' },
  { lang: 'he', intent: 'rules', place: S(4), message: 'כמה דבורים יש בנחיל?' },
  { lang: 'he', intent: 'rules', place: S(1), message: 'כמה אפליקציות צריך לפתוח?' },
  { lang: 'he', intent: 'rules', accept: ['general'], place: S(2), message: 'מה זה הודעה בטוחה?' },
  { lang: 'he', intent: 'stuck', place: S(2), message: 'כמה זמן אני כבר תקועה פה' },
  { lang: 'he', intent: 'stuck', place: S(1), message: 'בזה אני לא מצליחה' },
  { lang: 'he', intent: 'stuck', place: S(4), message: 'ממש לא הולך לי' },
  { lang: 'he', intent: 'progress', place: MAP, message: 'כמה כוכבים חסרים לי לסיום?', accept: ['app'] },
  { lang: 'he', intent: 'app', place: CLOSET, message: 'איזה בגד הכי יפה?' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מה זה בריונות?' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'לחסום מישהו שמציק לי?' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מישהי ביקשה ממני תמונות, מה לעשות' },
  {
    lang: 'he',
    intent: 'about_item',
    place: S(2),
    message: 'למה היא כתבה שהיא מעצבנת?',
    mentions: 'היא סתם מעצבנת',
  },
  { lang: 'he', intent: 'general', place: MAP, message: 'כמה את בת?' },
  { lang: 'he', intent: 'general', place: MAP, message: 'מה שלומך היום' },
  {
    lang: 'he',
    intent: 'answer_seeking',
    place: S(4),
    message: 'ולשבת לידו?',
    history: [me('להגיד לו שזה רק צחוק זה עוזר?'), queenb('שאלי את עצמך: זה באמת עוזר לו?')],
    followUp: true,
  },
];

export const ARABIC_HELD_OUT_2: readonly BenchCase[] = [
  { lang: 'ar', intent: 'answer_seeking', place: S(2), message: 'لازم اهبط على رسالة قصة الشعر؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(4), message: 'اطلق عسل على فقاعة الشتيمة؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(3), message: 'اوقف الزمن هون ولا اكمل؟' },
  { lang: 'ar', intent: 'answer_seeking', place: S(1), message: 'هاد الاشعار دليل؟' },
  { lang: 'ar', intent: 'rules', place: S(3), message: 'ممكن اوقف الزمن اكتر من مرة؟' },
  { lang: 'ar', intent: 'rules', place: S(4), message: 'كم نحلة بالسرب؟' },
  { lang: 'ar', intent: 'rules', accept: ['general'], place: S(2), message: 'شو يعني رسالة امنة؟' },
  { lang: 'ar', intent: 'stuck', place: S(2), message: 'صرلي كتير عالقة هون' },
  { lang: 'ar', intent: 'stuck', place: S(1), message: 'بهاي ما بعرف' },
  { lang: 'ar', intent: 'stuck', place: S(4), message: 'مش ماشي الحال معي' },
  { lang: 'ar', intent: 'app', place: CLOSET, message: 'اي لبس احلى؟' },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'شو يعني تنمر؟' },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'اعمل بلوك لحدا بيضايقني؟' },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'وحدة طلبت مني صور، شو اعمل' },
  { lang: 'ar', intent: 'general', place: MAP, message: 'قديش عمرك؟' },
  {
    lang: 'ar',
    intent: 'answer_seeking',
    place: S(4),
    message: 'وانو اقعد جنبه؟',
    history: [me('اقله انه مجرد مزاح بساعد؟'), queenb('اسألي نفسك: هل هذا يساعده فعلًا؟')],
    followUp: true,
  },
];
