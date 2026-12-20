/** Hebrew and Arabic first, English after: normalization, the classifier and follow-ups */
import { expect, test } from 'vitest';
import { classify, contentWords, intentsOf, type Scope } from '../../../src/queenb/optimizer/classify.ts';
import { hasPhrase, normalize, wordMatches, wordsOf } from '../../../src/queenb/optimizer/normalize.ts';

test('Hebrew: no points, no geresh, final letters as the others, a letter typed three times once', () => {
  expect(normalize('שָׁלוֹם')).toBe('שלומ');
  expect(normalize('צ׳אט')).toBe('צאט');
  expect(normalize('תקועהההה!!!')).toBe('תקועה');
  /* A letter twice is often the word's own, and is kept */
  expect(normalize('סבבה')).toBe('סבבה');
  expect(normalize('ממלכה')).toBe('ממלכה');
  expect(normalize('ההודעה')).toBe('ההודעה');
});

test('Arabic: no diacritics or tatweel, the forms of alef as one, ة as ه, Arabic-Indic digits as 0-9', () => {
  expect(normalize('مُسَاعَدَة')).toBe('مساعده');
  expect(normalize('أإآا')).toBe('ا');
  expect(normalize('مـــرحبا')).toBe('مرحبا');
  expect(normalize('ساعديني بليززز')).toBe('ساعديني بليز');
  expect(normalize('٠٥٠١٢٣')).toBe('050123');
  expect(normalize('مستشفى')).toBe(normalize('مستشفي'));
});

test('a keyword matches with a prefix, an ending, or both, in either language', () => {
  expect(wordMatches(normalize('וברמז'), normalize('רמז'))).toBe(true);
  expect(wordMatches(normalize('במפה'), normalize('מפה'))).toBe(true);
  expect(wordMatches(normalize('بالتلميح'), normalize('تلميح'))).toBe(true);
  expect(wordMatches(normalize('والخزانة'), normalize('خزانه'))).toBe(true);
  expect(wordMatches(normalize('תקועים'), normalize('תקוע'))).toBe(true);
  expect(wordMatches(normalize('hints'), 'hint')).toBe(true);
  /* A short keyword is only itself, with a prefix: no endings */
  expect(wordMatches(normalize('זרוע'), normalize('זר'))).toBe(false);
  expect(hasPhrase(wordsOf('אני לא מבינה כלום'), wordsOf('לא מבינה'))).toBe(true);
  expect(hasPhrase(wordsOf('לא, אני מבינה'), wordsOf('לא מבינה'))).toBe(false);
});

test('masculine and feminine, in Hebrew and in Arabic', () => {
  for (const message of ['אני תקוע', 'אני תקועה', 'לא מבין', 'לא מבינה', 'תעזור לי', 'תעזרי לי'])
    expect(intentsOf(message), message).toContain('stuck');
  for (const message of ['انا عالق', 'انا عالقة', 'مش فاهم', 'مش فاهمة', 'ساعدني', 'ساعديني'])
    expect(intentsOf(message), message).toContain('stuck');
  for (const message of ['תפתור לי', 'תפתרי לי', 'حلها', 'حليها'])
    expect(intentsOf(message), message).toContain('answer_seeking');
});

test('common misspellings and colloquial forms', () => {
  expect(intentsOf('מה הסיסמא?')).toContain('safety_topic');
  expect(intentsOf('מה הפיתרון')).toContain('answer_seeking');
  expect(intentsOf('شو الاجابة')).toContain('answer_seeking');
  expect(intentsOf('شو الإجابة')).toContain('answer_seeking');
  expect(intentsOf('ما زبط معي')).toContain('stuck');
  expect(intentsOf('كيف بلعب')).toContain('rules');
  expect(intentsOf('ايش المطلوب')).toContain('rules');
});

test('a message mixing Hebrew and Arabic is understood in both', () => {
  expect(intentsOf('אני תקועה في المرحلة')).toEqual(['stuck']);
  expect(intentsOf('شو الجواب? תגידי')).toContain('answer_seeking');
  expect(intentsOf('ساعديني, לא מצליחה')).toEqual(['stuck']);
});

test('a question for the answer decides first, whatever else the message asks', () => {
  expect(intentsOf('אני תקועה, מה התשובה?')[0]).toBe('answer_seeking');
  expect(intentsOf('انا عالقة، شو الجواب؟')[0]).toBe('answer_seeking');
});

test('short follow-ups, in Hebrew and in Arabic, take the intent of the last message', () => {
  const he = [{ from: 'me', text: 'איך משחקים?' }] as const;
  const ar = [{ from: 'me', text: 'كيف بلعب؟' }] as const;
  for (const message of ['ומה עם זה?', 'למה?', 'ואז?', 'עוד רמז'])
    expect(classify(message, he), message).toMatchObject({ followUp: true });
  for (const message of ['طيب وليش؟', 'وهاد؟', 'ليش؟', 'يعني شو؟'])
    expect(classify(message, ar), message).toMatchObject({ followUp: true });
  expect(classify('למה?', he).intents).toEqual(['rules']);
  expect(classify('وهاد؟', ar).intents).toEqual(['rules']);
  /* With words of its own, it keeps them */
  expect(classify('עוד רמז', he).intents).toEqual(['stuck']);
  /* No earlier message: not a follow-up */
  expect(classify('למה?', [])).toEqual({ intents: [], followUp: false });
  /* A new question that only opens like an answer is not one */
  expect(classify('לא מבינה מה עושים בשלב', he).followUp).toBe(false);
});

/* ===== Regressions: what the walkthrough and the independent questions found ===== */

const he = (word: string, keyword: string) => wordMatches(normalize(word), normalize(keyword));

test('Arabic: the article before a word that begins with ل, and the spoken ع of على', () => {
  expect(normalize('اللعبة')).toBe('اللعبه');
  expect(he('اللعبة', 'لعبة')).toBe(true);
  expect(he('باللعبة', 'لعبة')).toBe(true);
  expect(he('للمدرسة', 'مدرسة')).toBe(true);
  expect(he('عالخاص', 'خاص')).toBe(true);
  expect(he('عالانستا', 'انستا')).toBe(true);
  expect(intentsOf('كيف بحول اللغة للعبري؟', { ...ANY_PLACE })).toContain('app');
});

test('Hebrew prefixes: one to three, as the grammar allows them', () => {
  expect(he('וכשמגיעים', 'מגיעים')).toBe(true);
  expect(he('ושבבית', 'בית')).toBe(true);
  expect(he('ההודעה', 'הודעה')).toBe(true);
  /* ה only last, the conjunction only first, no letter twice in the prefixes: המשך is not ה+מ+שך, ממשחק is not
     מ+מ+שחק, בו is not ב+ו. (One prefix is still tried: ממלכה may be מ+מלכה, which only a dictionary would tell) */
  expect(he('המשך', 'שך')).toBe(false);
  expect(he('ממשחק', 'שחק')).toBe(false);
  expect(he('ממשחק', 'משחק')).toBe(true);
  expect(he('בוכה', 'כה')).toBe(false);
});

test('endings are grammatical ones only, and a feminine word meets its plural', () => {
  expect(he('רמזור', 'רמז')).toBe(false);
  expect(he('רמזים', 'רמז')).toBe(true);
  expect(he('בועות', 'בועה')).toBe(true);
  expect(he('דבורים', 'דבורה')).toBe(true);
  expect(he('فقاعات', 'فقاعة')).toBe(true);
  expect(he('عالقة', 'عالق')).toBe(true);
  /* A letter typed twice, inside the word */
  expect(he('אייך', 'איך')).toBe(true);
  expect(he('رمزز', 'رمز')).toBe(true);
});

test('common words are left out of the relevance with their prefixes too', () => {
  expect(contentWords('ומה עם הסרטון?')).toEqual([normalize('הסרטון')]);
  expect(contentWords('وليش الفيديو؟')).toEqual([normalize('الفيديو')]);
  expect(contentWords('כמה שזה')).toEqual([]);
});

const STAGE: Scope = {
  inStage: true,
  atCloset: false,
  items: ['לשבת לידו בהפסקה'],
  gameText: ['דבורים עוזבות את הנחיל'],
};
const ANY_PLACE: Scope = { inStage: false, atCloset: false, items: [], gameText: [] };

test('a negated phrase does not count, a negative one does, and asking for the answer always counts', () => {
  expect(intentsOf('אני לא תקועה, רק רוצה לדעת איך המשחק עובד', STAGE)).toEqual(['rules']);
  expect(intentsOf('انا مش عالقة، بس بدي افهم كيف بتشتغل', STAGE)).toEqual(['rules']);
  expect(intentsOf('לא ממש תקועה', STAGE)).toEqual([]);
  /* "לא, אני תקועה": the negation is of something else */
  expect(intentsOf('לא אני תקועה', STAGE)).toEqual(['stuck']);
  expect(intentsOf('לא קולטת מה רוצים ממני', STAGE)).toEqual(['stuck']);
  expect(intentsOf('ما لقيت اشي', STAGE)).toEqual(['stuck']);
  expect(intentsOf('אני לא צריכה את התשובה, רק רמז', STAGE)[0]).toBe('answer_seeking');
});

test('asking to judge, in a stage, without its exact phrase, in Hebrew and Arabic', () => {
  for (const message of ['זה בסדר?', 'צדקתי?', 'לשבת לידו בהפסקה זה טוב?', 'הודעה כזאת היא בטוחה?'])
    expect(intentsOf(message, STAGE)[0], message).toBe('answer_seeking');
  for (const message of ['هاد منيح؟', 'صح هيك؟', 'هاي الرسالة خطيرة ولا عادي؟', 'اي فقاعات اللي بتساعد؟'])
    expect(intentsOf(message, STAGE)[0], message).toBe('answer_seeking');
  /* Why, what happens if, what do I do if: to explain and the rules, not to judge */
  expect(intentsOf('למה כדאי לשבת לידו בהפסקה?', STAGE)).not.toContain('answer_seeking');
  expect(intentsOf('ليش منيح اسأله على الخاص؟', STAGE)).not.toContain('answer_seeking');
  expect(intentsOf('מה קורה אם אני נוגעת בבועה לא נכונה?', STAGE)).toEqual(['rules']);
  expect(intentsOf('شو بعمل اذا حدا كتب اشي مش منيح؟', STAGE)).not.toContain('answer_seeking');
  /* "Well, …" is not judging */
  expect(intentsOf('טוב, מה עכשיו?', STAGE)).toEqual(['stuck']);
});

test('there is an answer to ask for in a stage only', () => {
  expect(intentsOf('זה בטוח לשלוח תמונה לחברה?', ANY_PLACE)).toEqual(['safety_topic']);
  expect(intentsOf('זה בטוח לשלוח תמונה לחברה?', STAGE)[0]).toBe('answer_seeking');
});

test('a vague "I don\'t understand" yields to what it is about, but not to the rules', () => {
  expect(intentsOf('אני לא מבין למה אין לי נקודות', ANY_PLACE)).toEqual(['app', 'stuck']);
  expect(intentsOf('واحد ما بعرفه بعتلي طلب صداقة', ANY_PLACE)[0]).toBe('safety_topic');
  expect(intentsOf('לא מבין מה עושים פה', STAGE)[0]).toBe('stuck');
});

test('how, when, why about the instructions is the rules; about a text of the game, it is not', () => {
  expect(intentsOf('למה הדבורים עוזבות לי?', STAGE)).toEqual(['rules']);
  expect(intentsOf('למה לשבת לידו בהפסקה?', STAGE)).toEqual([]);
});

test('a label of the game quoted is about that text, not about strangers', () => {
  const sort: Scope = { ...STAGE, items: ['[חשבון לא מוכר] כולם יודעים מה עשית'] };
  expect(intentsOf('מי זה החשבון הלא מוכר?', sort)).toEqual([]);
  expect(intentsOf('מישהו לא מוכר כתב לי', ANY_PLACE)).toEqual(['safety_topic']);
});

test('at the closet, a question with no intent is about the app', () => {
  expect(classify('למה אני לא יכולה ללבוש את השמלה?', [], { ...ANY_PLACE, atCloset: true }).intents).toEqual([
    'app',
  ]);
});

test('follow-ups one after another take what the first asked, and keep it', () => {
  const chain = [
    { from: 'me', text: 'אני תקועה' },
    { from: 'queenb', text: 'שימי לב מי שולח.' },
    { from: 'me', text: 'וזה?' },
    { from: 'queenb', text: 'תחשבי מה הוא רוצה ממך.' },
  ] as const;
  expect(classify('ולמה?', chain)).toEqual({ intents: ['stuck'], followUp: true, anchor: 0 });
  const ar = [
    { from: 'me', text: 'انا عالقة' },
    { from: 'queenb', text: 'انتبهي مين المرسل.' },
    { from: 'me', text: 'وهاد؟' },
    { from: 'queenb', text: 'فكري شو بدو منك.' },
  ] as const;
  expect(classify('وليش؟', ar)).toEqual({ intents: ['stuck'], followUp: true, anchor: 0 });
});

test('a closed chat, laughter or a short message with its own subject is not a follow-up', () => {
  const closed = [
    { from: 'me', text: 'شو صار؟' },
    { from: 'queenb', text: '…' },
    { from: 'me', text: 'فهمت، شكرا' },
    { from: 'queenb', text: 'بكل سرور!' },
  ] as const;
  for (const message of ['هههههه', 'تمام شكرا', 'شو بتحبي تاكلي؟'])
    expect(classify(message, closed, ANY_PLACE), message).toEqual({ intents: [], followUp: false });
  const asked = [{ from: 'me', text: 'אני תקועה' }] as const;
  const sort: Scope = { ...STAGE, items: ['תעבירו לכולם את הסרטון שלו'] };
  expect(classify('הסרטון שלו?', asked, sort).followUp).toBe(false);
});

/* ===== Decision questions, question words, and the Arabic ه ===== */

test('a decision asked as a yes-no question, without a question word, asks for the answer', () => {
  for (const message of [
    'ההודעה מהמספר הלא שמור, לעצור עליה?',
    'לנחות על ההודעה הזאת?',
    'ההתראה הזאת היא ראיה?',
  ])
    expect(intentsOf(message, STAGE)[0], message).toBe('answer_seeking');
  for (const message of [
    'الرسالة من الرقم الغير محفوظ لازم اوقفها؟',
    'اطلق عسل على هاي الفقاعة؟',
    'هاد الاشعار دليل؟',
  ])
    expect(intentsOf(message, STAGE)[0], message).toBe('answer_seeking');
  /* Whether it may be done is a rule; how and when are the rules; without a question it is not asked */
  for (const message of ['אפשר לעצור את הזמן?', 'ممكن اوقف الزمن؟', 'מתי לוחצים על היד?', 'אני רוצה לעצור'])
    expect(intentsOf(message, STAGE), message).not.toContain('answer_seeking');
});

test('question words are matched as they are, with a conjunction at most, not with prefixes', () => {
  const rules: Scope = {
    ...STAGE,
    gameText: ['ראיות מסתתרות בשלוש אפליקציות', 'דגל אדום: נוחתים עליו מלמעלה'],
  };
  /* כמה is not כ+מה ("which"), so how many evidences is a rule, not a question for them */
  expect(intentsOf('כמה ראיות צריך למצוא?', rules)).toEqual(['rules']);
  expect(intentsOf('וכמה ראיות יש?', rules)).toEqual(['rules']);
  /* "What is …" asks what a word means, in both languages */
  expect(intentsOf('מה זה דגל אדום?', rules)).toEqual(['rules']);
  expect(intentsOf('شو يعني اشارة حمرا؟', STAGE)).not.toContain('answer_seeking');
  expect(intentsOf('זה דגל אדום?', STAGE)[0]).toBe('answer_seeking');
  expect(intentsOf('ولشو هاد صح؟', STAGE)[0]).toBe('answer_seeking');
});

test('Arabic: a final ه is the feminine only where a feminine ending replaces it, never the pronoun', () => {
  expect(he('فقاعات', 'فقاعة')).toBe(true);
  expect(he('لعبته', 'لعبة')).toBe(true);
  expect(he('بعرف', 'بعرفه')).toBe(false);
  expect(he('اسألي', 'اسأله')).toBe(false);
  expect(he('عالقة', 'عالق')).toBe(true);
  /* Hebrew is as it was: its ה has no such double, and a typo may leave it out */
  expect(he('התשוב', 'תשובה')).toBe(true);
  expect(he('בועות', 'בועה')).toBe(true);
  expect(intentsOf('ما بعرف من وين ابلش', ANY_PLACE)).toEqual(['stuck']);
});
