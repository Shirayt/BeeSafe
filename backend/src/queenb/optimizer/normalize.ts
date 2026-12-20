/**
 * Text as the classifier and the relevance score compare it, in Hebrew, Arabic and English, also mixed in one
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

/** The words of a text, normalized */
export const wordsOf = (text: string): string[] => normalize(text).split(' ').filter(Boolean);

/* ===== Prefixes ===== */

/*
 * The letters a word may begin with before the word itself, as a grammar, not any letters of the set: one, two or
 * three of them, none twice, the conjunction (ו, و ف) only first, and in Hebrew the article ה only last (וכשה…,
 * ושב…, but not המ… as ה then מ). Two letters or more leave a word of 3 at least, one leaves 2 at least.
 * Arabic adds the article after them (وبال…, لل…), and the spoken ع of على before it (عالخاص)
 */
const HEBREW_PREFIXES = new Set('ובכלמשה');
const ARABIC_PREFIXES = new Set('وفبكل');
const CONJUNCTIONS = new Set('وفו');
const ARABIC_ARTICLES = ['ال', 'لل', 'عال'];

const isPrefixChain = (chain: readonly string[], letters: ReadonlySet<string>): boolean =>
  chain.every(
    (letter, i) =>
      letters.has(letter) &&
      chain.indexOf(letter) === i &&
      (i === 0 || !CONJUNCTIONS.has(letter)) &&
      (letter !== 'ה' || i === chain.length - 1),
  );

/** The word, and the word without each prefix it may have (see above) */
export function stems(word: string): string[] {
  const forms = new Set([word]);
  const chars = Array.from(word);
  for (const letters of [HEBREW_PREFIXES, ARABIC_PREFIXES])
    for (let n = 1; n <= 3 && chars.length - n >= (n === 1 ? 2 : 3); n++)
      if (isPrefixChain(chars.slice(0, n), letters)) forms.add(chars.slice(n).join(''));
  for (const form of [...forms])
    for (const article of ARABIC_ARTICLES)
      if (form.startsWith(article) && form.length - article.length >= (article === 'عال' ? 3 : 2))
        forms.add(form.slice(article.length));
  return [...forms];
}

/* ===== Endings ===== */

/*
 * The endings a word may have after the keyword: the grammatical ones of each language (after final letters as the
 * others), not any letters, so רמזור is not רמז and בועט is not בועה. Up to 3 letters
 */
const ENDINGS = new Set([
  /* Hebrew: feminine, plural, possessive, verb persons */
  ...['ה', 'ת', 'י', 'ו', 'כ', 'מ', 'נ', 'ימ', 'ות', 'ית', 'תי', 'נו', 'תמ', 'תנ', 'כמ', 'כנ', 'המ', 'הנ'],
  ...['יה', 'יו', 'ני', 'יכ', 'תה', 'ינו', 'יכמ', 'יהמ', 'יהנ', 'ותי', 'ותה', 'ותו', 'ותכ'],
  /* Arabic: feminine (ة as ه), plural, dual, pronouns, verb persons */
  ...['ه', 'ا', 'ي', 'ك', 'ت', 'ن', 'و', 'ات', 'ين', 'ون', 'ان', 'ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ني'],
  ...[
    'تي',
    'وا',
    'ته',
    'يه',
    'تك',
    'تم',
    'تها',
    'وني',
    'يني',
    'يها',
    'اته',
    'تين',
    'يات',
    'هما',
    'تنا',
    'كما',
  ],
  /* English */
  ...['s', 'es', 'ed', 'ing', 'er', 'ers', 'd', 'y'],
]);

/*
 * A feminine noun or adjective without its ending: בועה and בועות share בוע, فقاعة and فقاعات share فقاع.
 *
 * In Arabic a final ه is ة (as normalized) or the pronoun "him" (بعرفه, اسأله), which look the same. So an Arabic
 * keyword loses its ه only when a word puts a feminine ending in its place (ات, ته, تين…: فقاعات, لعبته), and never
 * when the word just ends without it (بعرف is not بعرفه, اسألي is not اسأله). Hebrew has no such ending, and its
 * ה may also be left out by a typo (התשוב for התשובה), so a Hebrew keyword loses it either way
 */
const FEMININE = /^(.{3,})[הه]$/u;
const ARABIC_FEMININE_ENDINGS = new Set([
  'ات',
  'اته',
  'اتي',
  'اتك',
  'تين',
  'تي',
  'ته',
  'تها',
  'تك',
  'تنا',
  'تهم',
  'تكم',
]);

/**
 * What a word may be, as a keyword is compared with it: each of its stems as it is (for a keyword of any length),
 * each stem without a grammatical ending, 3 letters left at least (for a keyword of 3 or more), and each without an
 * Arabic feminine ending (for an Arabic keyword without its ه). Made once for a word, so that a keyword is then
 * looked up, not compared letter by letter
 */
interface Forms {
  exact: ReadonlySet<string>;
  long: ReadonlySet<string>;
  feminine: ReadonlySet<string>;
}

function formsOf(word: string): Forms {
  const known = FORMS.get(word);
  if (known) return known;
  const exact = new Set(stems(word));
  const long = new Set<string>();
  const feminine = new Set<string>();
  for (const form of exact) {
    if (form.length >= 3) long.add(form);
    for (let cut = 1; cut <= 3 && form.length - cut >= 3; cut++) {
      const ending = form.slice(-cut);
      if (ENDINGS.has(ending)) long.add(form.slice(0, -cut));
      if (ARABIC_FEMININE_ENDINGS.has(ending)) feminine.add(form.slice(0, -cut));
    }
  }
  const forms = { exact, long, feminine };
  FORMS.set(word, forms);
  return forms;
}

function matchesAsWritten(word: string, keyword: string): boolean {
  const { exact, long, feminine } = formsOf(word);
  if (keyword.length >= 3 ? long.has(keyword) : exact.has(keyword)) return true;
  const base = FEMININE.exec(keyword)?.[1];
  if (!base) return false;
  return keyword.endsWith('ه') ? feminine.has(base) : long.has(base);
}

/* A letter twice, not at the start of the word (where it is a prefix and the word's own letter), as once */
const undouble = (word: string): string => word.slice(0, 1) + word.slice(1).replace(/(\p{L})\1+/gu, '$1');

/**
 * Whether `word` is `keyword` with a prefix (וברמז, بالتلميح, וכשמגיעים), a grammatical ending (תקועה, عالقة,
 * hints, בועות for בועה) or both. Both are normalized. A keyword of 2 letters matches only itself, with a prefix.
 * A letter typed twice inside a word is tried as once too (אייך, רמזז), on both sides
 */
export function wordMatches(word: string, keyword: string): boolean {
  if (matchesAsWritten(word, keyword)) return true;
  const [single, singleKeyword] = [undouble(word), undouble(keyword)];
  return (single !== word || singleKeyword !== keyword) && matchesAsWritten(single, singleKeyword);
}

/*
 * The forms of the words met while one message is optimized: kept for it, since it meets the same words again and
 * again, and forgotten after it (forgetMatches), so that no word of a chat is kept past its request
 */
const FORMS = new Map<string, Forms>();
export const forgetMatches = (): void => {
  FORMS.clear();
};

/* ===== Phrases ===== */

/** A word of a phrase that stands for up to two words of any kind: "איך * עובד" is "איך זה עובד", "איך המשחק עובד" */
export const GAP = '*';
const GAP_WORDS = 2;

/** A phrase as its words are compared: normalized, with its gaps */
export const phraseOf = (text: string): string[] =>
  text
    .split(/\s+/u)
    .flatMap((word) => (word === GAP ? [GAP] : wordsOf(word)))
    .filter(Boolean);

function matchesAt(words: readonly string[], at: number, phrase: readonly string[], part = 0): boolean {
  if (part === phrase.length) return true;
  if (phrase[part] === GAP) {
    for (let skip = 0; skip <= GAP_WORDS && at + skip <= words.length; skip++)
      if (matchesAt(words, at + skip, phrase, part + 1)) return true;
    return false;
  }
  return (
    at < words.length &&
    wordMatches(words[at] ?? '', phrase[part] ?? '') &&
    matchesAt(words, at + 1, phrase, part + 1)
  );
}

/** Where in the words the phrase begins, each time it is there */
export function phraseStarts(words: readonly string[], phrase: readonly string[]): number[] {
  if (phrase.length === 0 || phrase[0] === GAP) return [];
  const starts: number[] = [];
  for (let at = 0; at < words.length; at++) if (matchesAt(words, at, phrase)) starts.push(at);
  return starts;
}

/** Whether the words have the phrase in them, word after word; its words are normalized */
export const hasPhrase = (words: readonly string[], phrase: readonly string[]): boolean =>
  phraseStarts(words, phrase).length > 0;
