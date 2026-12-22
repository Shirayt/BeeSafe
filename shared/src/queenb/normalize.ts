/**
 * Text as QueenB's chat compares it (the safety check, and on the server the classifier and the relevance score), in Hebrew, Arabic and English, also mixed in one
 * message. Only for comparing: what is sent is the text as written. Deterministic, without a dictionary.
 *
 * - every language: NFKC, lower case, Arabic-Indic digits as 0-9, anything but letters and digits is a space
 * - Hebrew: no vowel points or cantillation, no geresh, final letters as the others (ך→כ)
 * - Arabic: no diacritics or tatweel, the forms of alef as ا, ى→ي, ة→ه, ؤ→و, ئ→ي, Persian ک/ی as ك/ي
 * - a letter typed three times or more is one (רמזזז, ساعدنييي, pleeease). A letter twice is kept, since it is often
 *   the word's own (ממלכה, ההודעה, اللعبة, סבבה); wordMatches tries the word without it as well (אייך, רמזז)
 */

/* Hebrew points and cantillation, without the maqaf (U+05BE) and the sof pasuq, which are punctuation */
const HEBREW_POINTS = /[֑-ׇֽֿׁׂׅׄ]/gu;
const HEBREW_FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/gu;
const ARABIC_LETTERS: Record<string, string> = {
  أ: 'ا',
  إ: 'ا',
  آ: 'ا',
  ٱ: 'ا',
  ى: 'ي',
  ة: 'ه',
  ؤ: 'و',
  ئ: 'ي',
  ک: 'ك',
  ی: 'ي',
};

/** Arabic-Indic and Persian digits as 0-9, so a phone number is found in any of them */
export const asciiDigits = (text: string): string =>
  text.replace(/[٠-٩۰-۹]/gu, (digit) =>
    String((digit.codePointAt(0) ?? 0) - (digit >= '۰' ? 0x06f0 : 0x0660)),
  );

/** The text as it is compared: see the top of the file */
export function normalize(text: string): string {
  return asciiDigits(text.normalize('NFKC').toLowerCase())
    .replace(HEBREW_POINTS, '')
    .replace(/[׳״'’"]/gu, '')
    .replace(/[ךםןףץ]/gu, (letter) => HEBREW_FINALS[letter] ?? letter)
    .replace(ARABIC_MARKS, '')
    .replace(/[أإآٱىةؤئکی]/gu, (letter) => ARABIC_LETTERS[letter] ?? letter)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/(\p{L})\1{2,}/gu, '$1')
    .trim();
}
