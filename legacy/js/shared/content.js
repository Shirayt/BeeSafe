/* תוכן הלימוד לפי שפה: הסיפורים, הדמויות, היחידות המוכנות ונתוני הדמו. טקסטי הממשק נמצאים ב־locales.
   כל קובץ ב־js/content/<שפה>/ רושם חלק אחד: Content.add('he', 'stage2', {...}).
   Content.stage2 מחזיר את החלק בשפה הפעילה (I18n.lang), ואם אין חלק כזה בשפה הזו, את החלק בעברית.
   החלק מוחלף שלם, כך שסיפור לא מערבב שתי שפות. בשפת הבדיקה (en-XA) הטקסטים עוברים I18n.localize.
   נטען אחרי js/shared/i18n.js ולפני קובצי התוכן. */
(() => {
  'use strict';

  /* section → (שפה → התוכן) */
  const sections = new Map();
  /* section → { lang, data } שנבחרו. נבחר פעם אחת, כדי שכל הקוד יקבל את אותו אובייקט */
  const chosen = new Map();

  function choose(section) {
    const byLang = sections.get(section);
    const lang = byLang.has(I18n.lang) ? I18n.lang : I18n.DEFAULT_LANG;
    if (!byLang.has(lang))
      throw new Error(`content.js: "${section}" has no content in ${I18n.lang} or ${I18n.DEFAULT_LANG}`);
    return { lang, data: I18n.localize(byLang.get(lang)) };
  }
  function chosenFor(section) {
    if (!chosen.has(section)) chosen.set(section, choose(section));
    return chosen.get(section);
  }

  function add(lang, section, data) {
    if (!sections.has(section)) {
      sections.set(section, new Map());
      Object.defineProperty(Content, section, {
        enumerable: true,
        get: () => chosenFor(section).data,
      });
    }
    sections.get(section).set(lang, data);
    chosen.delete(section);
  }

  /* באיזו שפה התוכן של החלק: השפה הפעילה, או עברית כשאין לו תרגום. לסימון lang/dir (I18n.markLang) */
  const langOf = (section) => (sections.has(section) ? chosenFor(section).lang : undefined);

  const Content = Object.defineProperties({}, { add: { value: add }, langOf: { value: langOf } });
  window.Content = Content;
})();
