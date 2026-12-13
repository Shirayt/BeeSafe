/* שפת האתר. נטען בראש כל דף, אחרי i18next ו־locales/*.js ולפני כל שאר הסקריפטים,
   כדי שהכיוון של הדף (rtl/ltr) ייקבע לפני שהוא מצויר.

   הבחירה, לפי הסדר: ?lang= בכתובת (נשמר, כדי שיישאר גם בדפים הבאים) ← הבחירה השמורה (sqLang)
   ← שפות הדפדפן ← עברית. שפה שאין לה קובץ ב־locales הופכת לעברית.

   ?lang=en-XA היא שפת בדיקה (pseudo-localization): כל טקסט עברי הופך לאותיות לטיניות, ארוך ב־30%
   ובתוך [ ], והדף משמאל לימין. כך רואים טקסט שנשאר בקוד, טקסט שנחתך ופריסה שלא מתהפכת.

   בדפים: I18n.t('map.reset'), I18n.t('createUnit.classes', { count }) ובתוך HTML data-i18n (ראו page-text.js).
   טקסט עם הדגשה באמצע משפט: מפתח שנגמר ב־Html (closet.nextHtml) ו־I18n.tHtml.
   כללים לטקסטים: README, "Languages". */
(() => {
  'use strict';

  const DEFAULT_LANG = 'he';
  const PSEUDO_LANG = 'en-XA';
  const STORAGE_KEY = 'sqLang';

  const locales = window.Locales ?? {};
  const supported = [...Object.keys(locales), PSEUDO_LANG];

  /* תג שפה (BCP 47) → שפה נתמכת: התאמה מלאה, ואחר כך לפי השפה בלבד (he-IL → he) */
  function match(tag) {
    if (typeof tag !== 'string' || !tag) return null;
    const lower = tag.toLowerCase();
    return (
      supported.find((lang) => lang.toLowerCase() === lower) ??
      supported.find((lang) => lang === lower.split('-')[0]) ??
      null
    );
  }

  /* localStorage יכול להיות חסום (מצב פרטי, הגדרות). אז פשוט לא זוכרים את הבחירה */
  function readStoredLang() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  }
  function storeLang(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lang));
    } catch {
      /* לא נשמר: הבחירה תקפה רק לדף הזה */
    }
  }

  function chooseLang() {
    const fromUrl = match(new URLSearchParams(location.search).get('lang'));
    if (fromUrl) {
      storeLang(fromUrl);
      return fromUrl;
    }
    return match(readStoredLang()) ?? navigator.languages?.map(match).find(Boolean) ?? DEFAULT_LANG;
  }

  /* ===== שפת הבדיקה ===== */
  // prettier-ignore
  const PSEUDO_LETTERS = {
    א: 'a', ב: 'b', ג: 'g', ד: 'd', ה: 'h', ו: 'v', ז: 'z', ח: 'ĥ', ט: 'ŧ', י: 'y', כ: 'k', ך: 'k',
    ל: 'l', מ: 'm', ם: 'm', נ: 'n', ן: 'n', ס: 's', ע: 'ā', פ: 'p', ף: 'f', צ: 'ç', ץ: 'ç', ק: 'q',
    ר: 'r', ש: 'š', ת: 'ţ',
  };
  const HEBREW = /[\u0590-\u05FF]/;
  /* {{ערכים}} ו־$t(...) נשארים כמו שהם, כי i18next ממלא אותם */
  const PLACEHOLDER = /(\{\{[^}]*\}\}|\$t\([^)]*\))/;

  function pseudoText(text) {
    const body = text
      .split(PLACEHOLDER)
      .map((part, i) =>
        i % 2
          ? part
          : part.replace(/[\u0591-\u05C7]/g, '').replace(/[\u05D0-\u05EA]/g, (c) => PSEUDO_LETTERS[c]),
      )
      .join('');
    return `[${body}${'~'.repeat(Math.ceil(body.length * 0.3))}]`;
  }

  /* מחליף כל מחרוזת עם עברית, בכל עומק של מערכים ואובייקטים רגילים. שאר הערכים (מזהים, מספרים, צבעים,
     ביטויים רגולריים) נשארים */
  const isPlainObject = (value) => Object.prototype.toString.call(value) === '[object Object]';
  function pseudoLocalize(value) {
    if (typeof value === 'string') return HEBREW.test(value) ? pseudoText(value) : value;
    if (Array.isArray(value)) return value.map(pseudoLocalize);
    if (isPlainObject(value))
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pseudoLocalize(item)]));
    return value;
  }

  /* ===== הפעלה ===== */
  const lang = chooseLang();
  const resources = Object.fromEntries(
    Object.entries(locales).map(([code, texts]) => [code, { translation: texts }]),
  );
  if (lang === PSEUDO_LANG)
    resources[PSEUDO_LANG] = { translation: pseudoLocalize(locales[DEFAULT_LANG] ?? {}) };

  i18next.init({
    lng: lang,
    fallbackLng: DEFAULT_LANG,
    supportedLngs: supported,
    resources,
    initAsync: false,
    nsSeparator: false,
    /* esc() של הדף מגן על innerHTML. אם גם i18next יברח, יופיע &amp; על המסך */
    interpolation: { escapeValue: false },
    saveMissing: true,
    missingKeyHandler: (langs, namespace, key) =>
      console.error(`i18n: no text for "${key}" (${langs.join(', ')})`),
  });

  const dir = i18next.dir(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;

  /* חצים לפי כיוון הקריאה: next מצביע לסוף השורה, back לתחילתה. ‹ › « » מתהפכים לבד עם הכיוון,
     אבל ← → ◀ ▶ לא, ולכן הם נבחרים כאן. key = מקש החץ שהולך לאותו כיוון */
  const arrows = Object.freeze(
    dir === 'rtl'
      ? {
          next: '←',
          back: '→',
          nextTriangle: '◀',
          backTriangle: '▶',
          nextKey: 'ArrowLeft',
          backKey: 'ArrowRight',
        }
      : {
          next: '→',
          back: '←',
          nextTriangle: '▶',
          backTriangle: '◀',
          nextKey: 'ArrowRight',
          backKey: 'ArrowLeft',
        },
  );

  /* Intl לא מכיר את שפת הבדיקה; תאריכים ומספרים בה יוצאים באנגלית */
  const intlLocale = lang === PSEUDO_LANG ? 'en' : lang;
  /* מיון וחיפוש לפי השפה: numeric = "תלמיד 2" לפני "תלמיד 10". base = בלי הבדל בין אות גדולה לקטנה ובלי ניקוד וסימנים */
  const collator = new Intl.Collator(intlLocale, { numeric: true });
  const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(intlLocale);

  /* קטע בשפה אחרת מהדף (תוכן שאין לו עדיין תרגום, יחידה בעברית בדף באנגלית) מסומן ב־lang ו־dir,
     כדי שקורא מסך יקרא אותו בשפה הנכונה והטקסט ייכתב בכיוון שלו (WCAG 3.1.2).
     בשפת הבדיקה כל התוכן עובר localize, ולכן אין מה לסמן */
  const otherLang = (partLang) => Boolean(partLang) && partLang !== lang && lang !== PSEUDO_LANG;
  function markLang(element, partLang) {
    if (otherLang(partLang)) {
      element.lang = partLang;
      element.dir = i18next.dir(partLang);
    } else {
      element.removeAttribute('lang');
      element.removeAttribute('dir');
    }
  }
  /* אותו דבר ל־HTML שנבנה כמחרוזת: מחזיר ' lang="he" dir="rtl"' או '' */
  const langAttrs = (partLang) =>
    otherLang(partLang) ? ` lang="${partLang}" dir="${i18next.dir(partLang)}"` : '';

  window.I18n = Object.freeze({
    DEFAULT_LANG,
    PSEUDO_LANG,
    lang,
    dir,
    arrows,
    t: (key, options) => i18next.t(key, options),
    /* טקסט עם תגיות פשוטות (<b>), להכנסה ל־innerHTML. רק למפתחות שנגמרים ב־Html; הערכים עוברים escape */
    tHtml: (key, options) => i18next.t(key, { ...options, interpolation: { escapeValue: true } }),
    /* תוכן (js/content, יחידות) עובר דרך כאן: בשפת הבדיקה גם הוא מוחלף, ובשאר השפות הוא חוזר כמו שהוא */
    localize: (value) => (lang === PSEUDO_LANG ? pseudoLocalize(value) : value),
    formatDate: (date, options) => new Intl.DateTimeFormat(intlLocale, options).format(date),
    formatNumber: (number, options) => new Intl.NumberFormat(intlLocale, options).format(number),
    formatList: (items, options) => new Intl.ListFormat(intlLocale, options).format(items),
    compare: collator.compare,
    markLang,
    langAttrs,
    /* האם query מופיע בתוך text, בלי תלות באות גדולה/קטנה, בניקוד ובצורה של התווים (NFC/NFD) */
    matches: (text, query) => fold(text).includes(fold(query)),
  });
})();
