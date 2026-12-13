/* ממלא בדף את הטקסטים מ־locales (טקסטי הממשק) ומ־js/content (התוכן), כדי שלא יהיה טקסט כתוב ב־HTML.
   data-i18n="map.reset" = טקסט הממשק עם המפתח הזה
   data-i18n-placeholder / data-i18n-title / data-i18n-aria-label / data-i18n-alt = אותו דבר, לתכונה
   data-i18n-options='{"n": 1}' = הערכים לטקסטים של האלמנט ({{n}} בטקסט)
   data-text="stage1.brief.title" = הטקסט מהנתיב הזה ב־Content
   data-text="unit.title" = שם היחידה הפעילה
   data-text-list="stage1.brief.steps" = רשימה: כל פריט במערך הופך ל־<li>
   הסקריפט נטען בסוף הדף, לפני הסקריפט של הדף עצמו. */
(() => {
  const I18N_ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt'];

  const options = (element) =>
    element.dataset.i18nOptions ? JSON.parse(element.dataset.i18nOptions) : undefined;

  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = I18n.t(element.dataset.i18n, options(element));
  }
  for (const attribute of I18N_ATTRIBUTES) {
    for (const element of document.querySelectorAll(`[data-i18n-${attribute}]`)) {
      element.setAttribute(
        attribute,
        I18n.t(element.getAttribute(`data-i18n-${attribute}`), options(element)),
      );
    }
  }

  /* קורא את הטקסט ומסמן את האלמנט בשפה שלו, אם היא לא שפת הדף */
  function read(element, attribute) {
    const path = element.getAttribute(attribute);
    const isUnit = path.startsWith('unit.');
    const root = isUnit ? { unit: SQU.cur } : Content;
    const value = path.split('.').reduce((node, key) => node?.[key], root);
    if (value === undefined) console.error(`page-text.js: no text at "${path}"`);
    I18n.markLang(element, isUnit ? SQU.cur.lang : Content.langOf(path.split('.')[0]));
    return value;
  }

  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = read(element, 'data-text') ?? '';
  }
  for (const list of document.querySelectorAll('[data-text-list]')) {
    const items = read(list, 'data-text-list') ?? [];
    list.replaceChildren(
      ...items.map((text) => Object.assign(document.createElement('li'), { textContent: text })),
    );
  }
})();
