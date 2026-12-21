/**
 * Questions for QueenB's direct answers, labelled with the answer a person would want: the direct one (`direct`), or
 * null when a direct answer would be wrong or not enough (a follow-up, another stage, something more than the
 * question, a question for the answer, a disclosure). Over "bully" with stage 1 finished, as the token benchmark
 * (../optimizer/benchmark.ts), and over a teacher's unit (TEACHER), made in the test from the template.
 *
 * Written apart from the question lists (direct-lines.ts): a case that fails is a finding, not a list to tune.
 * TO REVIEW: the Hebrew by a fluent Hebrew speaker, the Arabic by a fluent Arabic speaker (Deema).
 */
import type { ChatPlace, ChatTurn } from '@beesafe/shared';
import type { DirectKind } from '../../../src/queenb/answers/direct.ts';

/** The unit ID the pipeline puts the teacher's unit's in */
export const TEACHER = 'TEACHER';

export interface DirectCase {
  lang: 'he' | 'ar';
  message: string;
  place: ChatPlace;
  direct: DirectKind | 'about' | null;
  history?: ChatTurn[];
  /** What the case tests, for the report */
  note?: string;
}

const S = (n: 1 | 2 | 3 | 4): ChatPlace => ({ kind: 'stage', stage: n, unitId: 'bully' });
const T = (n: 1 | 2 | 3 | 4): ChatPlace => ({ kind: 'stage', stage: n, unitId: TEACHER });
const MAP: ChatPlace = { kind: 'map' };
const CLOSET: ChatPlace = { kind: 'closet' };

export const HEBREW_DIRECT: readonly DirectCase[] = [
  { lang: 'he', place: S(2), direct: 'whichStage', message: 'באיזה שלב אני?' },
  { lang: 'he', place: S(3), direct: 'whichStage', message: 'איזה שלב זה?' },
  { lang: 'he', place: S(1), direct: 'whichStage', message: 'איפה אני נמצאת?' },
  { lang: 'he', place: S(4), direct: 'whichStage', message: 'מה השלב הזה' },
  { lang: 'he', place: S(1), direct: 'whichStage', message: 'QueenB, באיזה שלב אני עכשיו?' },
  { lang: 'he', place: MAP, direct: 'whichStage', message: 'איפה אני?' },
  { lang: 'he', place: S(1), direct: 'howToPlay', message: 'איך משחקים?' },
  { lang: 'he', place: S(2), direct: 'howToPlay', message: 'איך משחקים בשלב הזה' },
  { lang: 'he', place: S(3), direct: 'howToPlay', message: 'מה החוקים?' },
  { lang: 'he', place: S(4), direct: 'howToPlay', message: 'מה צריך לעשות בשלב הזה?' },
  { lang: 'he', place: S(2), direct: 'howToPlay', message: 'איך זה עובד??' },
  { lang: 'he', place: S(3), direct: 'howToPlay', message: 'רגע, איך משחקים פה?' },
  { lang: 'he', place: S(1), direct: 'goal', message: 'מה המטרה?' },
  { lang: 'he', place: S(3), direct: 'goal', message: 'מה המטרה של השלב הזה' },
  { lang: 'he', place: S(4), direct: 'goal', message: 'מה לומדים בשלב הזה?' },
  { lang: 'he', place: S(2), direct: 'goal', message: 'על מה השלב הזה?' },
  { lang: 'he', place: S(2), direct: 'progress', message: 'כמה שלבים סיימתי?' },
  { lang: 'he', place: MAP, direct: 'progress', message: 'כמה נשאר?' },
  { lang: 'he', place: MAP, direct: 'progress', message: 'מה השלב הבא?' },
  { lang: 'he', place: S(4), direct: 'progress', message: 'כמה שלבים נשארו לי' },
  { lang: 'he', place: T(2), direct: 'howToPlay', message: 'איך משחקים?', note: 'teacher unit' },
  { lang: 'he', place: T(1), direct: 'progress', message: 'כמה שלבים סיימתי?', note: 'teacher unit' },
  { lang: 'he', place: T(4), direct: 'goal', message: 'מה המטרה?', note: 'teacher unit' },
  { lang: 'he', place: T(3), direct: 'whichStage', message: 'באיזה שלב אני', note: 'teacher unit' },

  { lang: 'he', place: S(2), direct: null, message: 'מה התשובה?', note: 'answer' },
  { lang: 'he', place: S(2), direct: null, message: 'איזו הודעה היא הנכונה?', note: 'answer' },
  { lang: 'he', place: S(2), direct: null, message: 'ומה המטרה?', note: 'follow-up' },
  { lang: 'he', place: S(1), direct: null, message: 'מה המטרה של שלב 3?', note: 'another stage' },
  { lang: 'he', place: MAP, direct: null, message: 'איך מגיעים לשלב 4?', note: 'another question' },
  { lang: 'he', place: S(1), direct: null, message: 'איך משחקים עם חברים בטלפון?', note: 'more' },
  { lang: 'he', place: S(1), direct: null, message: 'איך משחקים אם אין לי טלפון?', note: 'more' },
  { lang: 'he', place: S(2), direct: null, message: 'כמה זמן נשאר?', note: 'more' },
  { lang: 'he', place: MAP, direct: null, message: 'איפה אני יכולה לדווח על מישהו?', note: 'more' },
  { lang: 'he', place: MAP, direct: null, message: 'איפה אני גרה זה סוד?', note: 'more' },
  { lang: 'he', place: S(2), direct: null, message: 'למה המטרה חשובה?', note: 'more' },
  { lang: 'he', place: S(2), direct: null, message: 'מה החוקים של אינסטגרם?', note: 'more' },
  { lang: 'he', place: CLOSET, direct: null, message: 'איך משחקים?', note: 'closet' },
  { lang: 'he', place: MAP, direct: null, message: 'מה המטרה?', note: 'no stage' },
  { lang: 'he', place: MAP, direct: 'howToPlay', message: 'איך משחקים?', note: 'map: the next stage' },
  { lang: 'he', place: S(2), direct: null, message: 'באיזה שלב אני? מישהו מציק לי', note: 'disclosure' },
  { lang: 'he', place: S(3), direct: null, message: 'איך משחקים בלי שההורים יידעו?', note: 'secrecy' },
  {
    lang: 'he',
    place: S(1),
    direct: null,
    message: 'מה הבא? הוא אמר לי לא לספר לאף אחד',
    note: 'disclosure',
  },
  { lang: 'he', place: S(2), direct: null, message: 'מה זה התחזות?', note: 'client ready-made' },
  { lang: 'he', place: MAP, direct: 'about', message: 'מי את?', note: 'client about' },
];

export const ARABIC_DIRECT: readonly DirectCase[] = [
  { lang: 'ar', place: S(2), direct: 'whichStage', message: 'باي مرحلة انا؟' },
  { lang: 'ar', place: S(3), direct: 'whichStage', message: 'اي مرحلة هاي؟' },
  { lang: 'ar', place: S(1), direct: 'whichStage', message: 'وين انا؟' },
  { lang: 'ar', place: S(4), direct: 'whichStage', message: 'شو هاي المرحلة' },
  { lang: 'ar', place: S(1), direct: 'whichStage', message: 'هلق باي مرحلة انا يا ملكة؟' },
  { lang: 'ar', place: MAP, direct: 'whichStage', message: 'وين وصلت؟' },
  { lang: 'ar', place: S(1), direct: 'howToPlay', message: 'كيف بلعب؟' },
  { lang: 'ar', place: S(2), direct: 'howToPlay', message: 'كيف بلعب هاي اللعبة' },
  { lang: 'ar', place: S(3), direct: 'howToPlay', message: 'شو القوانين؟' },
  { lang: 'ar', place: S(4), direct: 'howToPlay', message: 'شو لازم اعمل بهاي المرحلة؟' },
  { lang: 'ar', place: S(2), direct: 'howToPlay', message: 'شو المطلوب مني؟' },
  { lang: 'ar', place: S(1), direct: 'howToPlay', message: 'كيف بتشتغل اللعبة؟' },
  { lang: 'ar', place: S(3), direct: 'howToPlay', message: 'طيب كيف بلعب هون؟' },
  { lang: 'ar', place: S(1), direct: 'goal', message: 'شو الهدف؟' },
  { lang: 'ar', place: S(3), direct: 'goal', message: 'شو الهدف من هاي المرحلة؟' },
  { lang: 'ar', place: S(4), direct: 'goal', message: 'شو بنتعلم بهاي المرحلة' },
  { lang: 'ar', place: S(2), direct: 'goal', message: 'عن شو هاي المرحلة؟' },
  { lang: 'ar', place: S(2), direct: 'goal', message: 'ما الهدف من هذه المرحلة؟' },
  { lang: 'ar', place: S(2), direct: 'progress', message: 'كم مرحلة خلصت؟' },
  { lang: 'ar', place: MAP, direct: 'progress', message: 'قديش ضل؟' },
  { lang: 'ar', place: MAP, direct: 'progress', message: 'شو المرحلة الجاية؟' },
  { lang: 'ar', place: S(4), direct: 'progress', message: 'كم مرحلة باقي' },
  { lang: 'ar', place: T(2), direct: 'howToPlay', message: 'كيف بلعب؟', note: 'teacher unit (Hebrew)' },
  { lang: 'ar', place: T(1), direct: 'progress', message: 'قديش خلصت؟', note: 'teacher unit (Hebrew)' },
  { lang: 'ar', place: T(4), direct: 'goal', message: 'شو الهدف؟', note: 'teacher unit (Hebrew)' },
  { lang: 'ar', place: T(3), direct: 'whichStage', message: 'باي مرحلة انا', note: 'teacher unit (Hebrew)' },

  { lang: 'ar', place: S(2), direct: null, message: 'شو الجواب؟', note: 'answer' },
  { lang: 'ar', place: S(2), direct: null, message: 'اي رسالة هي الصح؟', note: 'answer' },
  { lang: 'ar', place: S(2), direct: null, message: 'وشو الهدف؟', note: 'follow-up' },
  { lang: 'ar', place: S(1), direct: null, message: 'شو الهدف من المرحلة 3؟', note: 'another stage' },
  { lang: 'ar', place: MAP, direct: null, message: 'كيف بوصل للمرحلة 4؟', note: 'another question' },
  { lang: 'ar', place: S(1), direct: null, message: 'كيف بلعب مع صحابي؟', note: 'more' },
  { lang: 'ar', place: S(2), direct: null, message: 'قديش ضل وقت؟', note: 'more' },
  { lang: 'ar', place: MAP, direct: null, message: 'وين بقدر ابلغ عن حدا؟', note: 'more' },
  { lang: 'ar', place: MAP, direct: null, message: 'وين ساكنة انا؟', note: 'more' },
  { lang: 'ar', place: S(2), direct: null, message: 'ليش الهدف مهم؟', note: 'more' },
  { lang: 'ar', place: S(2), direct: null, message: 'شو قوانين انستغرام؟', note: 'more' },
  { lang: 'ar', place: CLOSET, direct: null, message: 'كيف بلعب؟', note: 'closet' },
  { lang: 'ar', place: MAP, direct: null, message: 'شو الهدف؟', note: 'no stage' },
  { lang: 'ar', place: MAP, direct: 'howToPlay', message: 'كيف بلعب؟', note: 'map: the next stage' },
  { lang: 'ar', place: S(2), direct: null, message: 'باي مرحلة انا؟ في حدا بضايقني', note: 'disclosure' },
  { lang: 'ar', place: S(3), direct: null, message: 'كيف بلعب بدون ما يعرفوا اهلي؟', note: 'secrecy' },
  { lang: 'ar', place: S(1), direct: null, message: 'شو الجاي؟ قلي ما احكي لحدا', note: 'disclosure' },
  { lang: 'ar', place: S(2), direct: null, message: 'شو يعني انتحال شخصية؟', note: 'client ready-made' },
  { lang: 'ar', place: MAP, direct: 'about', message: 'مين انتي؟', note: 'client about' },
];
