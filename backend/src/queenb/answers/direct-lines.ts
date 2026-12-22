/**
 * Data for QueenB's direct answers (direct.ts): the questions each one answers, and the sentence it is said in. The
 * stage's name, goal, instructions and the progress come from the game context (queenb/context/), never from here.
 *
 * QUESTIONS: how a child asks it, in Hebrew as spoken and in Arabic as spoken and
 * written, in the grammar of @beesafe/shared queenb/questions.ts: `a|b` one of the words, `[a|b]` one or none. Each
 * form is written, since an ending may change the question (هدفه is "his goal"); the fillers around a question, a
 * pronoun at its other end and one typing mistake are the matcher's. A line must be a whole question in any of its
 * forms: "מה צריך לעשות" alone is not one (what must be done, about what?), "מה צריך לעשות בשלב הזה" is.
 *
 * LINES: NOT REVIEWED. The Hebrew needs Sara, the Arabic Deema, before the chat is turned on for students.
 */
import type { DirectKind } from './direct.ts';

export type DirectLang = 'he' | 'ar';

/* Words several lines share */
const HE = {
  which: 'באיזה|באיזו|איזה|איזו',
  we: 'אני|אנחנו',
  there: '[נמצאת|נמצא|נמצאים|נמצאות]',
  thisStage: 'בשלב|במשחק',
  /* "Explain to me", before a question of how or what */
  tell: '[תסבירי|תסביר|תגידי|תגיד|תראי|תראה] [לי]',
};
const AR = {
  which: 'باي|اي|بايه|ايه',
  we: 'انا|احنا|نحن',
  /* "this", before the stage or the game, or the stage or game with it */
  this: '[هاي|هذه|هذي|هاد]',
  thing: 'المرحله|اللعبه',
  inThing: 'بالمرحله|باللعبه|بهالمرحله|بهاللعبه',
  inThis: 'بهاي|بهذه|بهذي',
  play: 'بلعب|بنلعب|العب|نلعب|بتنلعب|بتلعب|منلعب|بلعبها|بنلعبها|العبها|نلعبها|بتنلعبها|بتلعبها|منلعبها',
  /* "Tell me", "explain to me", before how */
  tell: '[احكيلي|اشرحيلي|قوليلي|فهميني|خبريني]',
};

export const QUESTIONS: Record<DirectKind, Record<DirectLang, readonly string[]>> = {
  whichStage: {
    he: [
      `${HE.which} שלב ${HE.we} ${HE.there}`,
      `${HE.which} שלב זה`,
      `${HE.which} שלב הגעתי|הגענו`,
      'לאיזה|לאיזו שלב הגעתי|הגענו',
      'מה השלב הזה',
      `איפה ${HE.we} ${HE.there}`,
    ],
    ar: [
      `[في] ${AR.which} مرحله ${AR.we} [الان|هلا]`,
      `${AR.which} مرحله صرت|وصلت|صرنا|وصلنا`,
      `اي|شو مرحله هاي|هذه|هذي`,
      'شو|ما [هي] هاي|هذه|هذي المرحله',
      'شو المرحله هاي',
      `وين ${AR.we}`,
      'وين|لوين صرت|وصلت|صرنا|وصلنا',
    ],
  },
  howToPlay: {
    he: [
      `${HE.tell} איך משחקים [בזה|בו|בה|כאן|פה]`,
      `${HE.tell} איך משחקים ${HE.thisStage} [הזה]`,
      `${HE.tell} איך משחקים את המשחק|השלב [הזה]`,
      `${HE.tell} איך משחקים את זה`,
      'איך המשחק|השלב|זה עובד',
      'איך עובד המשחק|השלב [הזה]',
      'מה החוקים',
      'מה החוקים של המשחק|השלב [הזה]',
      `מה החוקים ${HE.thisStage} [הזה]`,
      `מה עושים ${HE.thisStage} הזה`,
      `מה [אני] צריכה|צריך|אמורה|אמור לעשות ${HE.thisStage} הזה`,
      'מה [אני] צריכה|צריך|אמורה|אמור לעשות פה|כאן',
    ],
    ar: [
      `${AR.tell} كيف ${AR.play} ${AR.this} [${AR.thing}]`,
      `${AR.tell} كيف ${AR.play} هاللعبه|هالمرحله|هون`,
      `كيف بتشتغل|بتمشي|تعمل ${AR.thing} ${AR.this}`,
      `كيف ${AR.thing} بتشتغل|بتمشي`,
      `شو|ما [هي] القوانين|قوانين|القواعد|قواعد ${AR.this} [${AR.thing}]`,
      `شو [لازم|بدي|المفروض] اعمل|بعمل|نعمل|بنعمل ${AR.inThis} ${AR.thing}`,
      `شو [لازم|بدي|المفروض] اعمل|بعمل|نعمل|بنعمل ${AR.inThing}`,
      'شو لازم|المفروض اعمل|نعمل هون',
      `شو|ما المطلوب [مني|منا] [${AR.inThis}] [${AR.thing}]`,
      `شو|ما المطلوب [مني|منا] ${AR.inThing}`,
      `ماذا افعل|نفعل في|ب هذه ${AR.thing}`,
      `كيف العب|نلعب في|ب هذه ${AR.thing}`,
    ],
  },
  goal: {
    he: [
      `${HE.tell} מה המטרה`,
      `${HE.tell} מה המטרה של השלב|המשחק [הזה]`,
      `${HE.tell} מה המטרה ${HE.thisStage} [הזה]`,
      'מה המטרה של זה|פה|כאן',
      `מה לומדים ${HE.thisStage} [הזה]`,
      'מה לומדים [פה|כאן]',
      'על מה השלב|המשחק [הזה]',
      'מה [אני] אמורה|צריכה|אמור|צריך ללמוד פה|כאן',
      `מה [אני] אמורה|צריכה|אמור|צריך ללמוד ${HE.thisStage} הזה`,
    ],
    ar: [
      `شو|ما [هو] الهدف [من] ${AR.this} [${AR.thing}]`,
      `شو|ما [هو] هدف ${AR.this} [${AR.thing}]`,
      'شو|ما [هو] الهدف هون',
      `شو هدفها`,
      `شو بنتعلم|منتعلم|بتعلم [${AR.inThis}] [${AR.thing}]`,
      `شو بنتعلم|منتعلم|بتعلم ${AR.inThing}|هون`,
      `شو رح|راح|بدنا نتعلم [${AR.inThis}] [${AR.thing}]`,
      `شو رح|راح|بدنا نتعلم ${AR.inThing}|هون`,
      `عن شو ${AR.this} ${AR.thing}`,
      `عن شو ${AR.thing} [هاي]`,
      `ماذا نتعلم في|ب هذه ${AR.thing}`,
    ],
  },
  progress: {
    he: [
      'כמה [שלבים] [כבר] סיימתי|עשיתי|גמרתי|השלמתי|סיימנו',
      'כמה [שלבים] [עוד] נשארו|נשאר|נותרו [לי] [עוד]',
      'כמה שלבים יש [עוד|בכלל] [לי]',
      'כמה עוד שלבים [יש] [לי]',
      'מה [השלב] הבא',
      'מה סיימתי',
      'מה נשאר [לי]',
      'סיימתי [כבר] [את] כל השלבים',
    ],
    ar: [
      'كم|قديش [مرحله|مراحل] خلصت|خلصنا|انهيت|انهينا [مراحل] [لهلق|لهلا]',
      'كم|قديش [مرحله|مراحل] ضل|ضلت|ضلي|ضايل|ضايله|باقي|بقي|متبقي|ظل|ظلت [الي|لي|علي|النا] [مراحل]',
      'كم|قديش مرحله|مراحل في|فيه|بالمجموع',
      'شو [المرحله] الجايه|الجاي|التاليه',
      'شو الجاي|بعد',
      'ما هي المرحله التاليه',
      'شو خلصت',
      'خلصت [كل] المراحل [كلها]',
    ],
  },
};

const quote = (title: string | null, lang: DirectLang): string =>
  title === null ? '' : lang === 'ar' ? ` في وحدة "${title}"` : ` ביחידה "${title}"`;

interface StageLine {
  n: number;
  total: number;
  name: string;
  game: string;
}
interface NextLine {
  n: number;
  name: string;
}

/** NOT REVIEWED: the sentences of the direct answers. `title` is null when the unit is in another language */
export const LINES: Record<
  DirectLang,
  {
    stage: (stage: StageLine) => string;
    mapNext: (next: NextLine, title: string | null) => string;
    allDone: (title: string | null) => string;
    /** On the map, asked how to play: a stage is played inside it */
    mapHowToPlay: (next: NextLine) => string;
    /** In the closet, asked where she is */
    closet: string;
    howToPlay: (instructions: string) => string;
    goal: (stage: StageLine, goal: string) => string;
    progress: (done: number, total: number, title: string | null, next: NextLine | null) => string;
  }
> = {
  he: {
    stage: ({ n, total, name, game }) => `את בשלב ${String(n)} מתוך ${String(total)}: ${name}, ${game}.`,
    mapNext: ({ n, name }, title) =>
      `את במפה. השלב הבא שלך${quote(title, 'he')} הוא שלב ${String(n)}: ${name}.`,
    allDone: (title) => `סיימת את כל השלבים${quote(title, 'he')}. כל הכבוד!`,
    mapHowToPlay: ({ n, name }) =>
      `את במפה. כל שלב הוא משחק אחר: לחצי על שלב ${String(n)}, ${name}, ובתוכו אסביר לך איך משחקים בו.`,
    closet: 'את בארון, ופה אפשר להלביש אותי. כדי להמשיך לשחק, חזרי למפה.',
    howToPlay: (instructions) => `ככה משחקים בשלב הזה: ${instructions}`,
    goal: ({ n, name }, goal) => `בשלב ${String(n)}, ${name}, לומדים: ${goal}.`,
    progress: (done, total, title, next) =>
      `סיימת ${String(done)} מתוך ${String(total)} שלבים${quote(title, 'he')}.` +
      (next ? ` הבא: שלב ${String(next.n)}, ${next.name}.` : ' כל הכבוד, סיימת הכול!'),
  },
  ar: {
    stage: ({ n, total, name, game }) => `أنتِ في المرحلة ${String(n)} من ${String(total)}: ${name}، ${game}.`,
    mapNext: ({ n, name }, title) =>
      `أنتِ في الخريطة. مرحلتكِ التالية${quote(title, 'ar')} هي المرحلة ${String(n)}: ${name}.`,
    allDone: (title) => `أنهيتِ كل المراحل${quote(title, 'ar')}. أحسنتِ!`,
    mapHowToPlay: ({ n, name }) =>
      `أنتِ في الخريطة. كل مرحلة لعبة مختلفة: اضغطي على المرحلة ${String(n)}، ${name}، وفيها أشرح لكِ كيف نلعب.`,
    closet: 'أنتِ في الخزانة، وهنا يمكنكِ أن تُلبسيني. لتكملي اللعب، ارجعي إلى الخريطة.',
    howToPlay: (instructions) => `هكذا نلعب في هذه المرحلة: ${instructions}`,
    goal: ({ n, name }, goal) => `في المرحلة ${String(n)}، ${name}، نتعلّم: ${goal}.`,
    progress: (done, total, title, next) =>
      `أنهيتِ ${String(done)} من ${String(total)} مراحل${quote(title, 'ar')}.` +
      (next ? ` التالي: المرحلة ${String(next.n)}، ${next.name}.` : ' أحسنتِ، أنهيتِ كل شيء!'),
  },
};
