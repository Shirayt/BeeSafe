/* ממלא בדף את הטקסטים מ־locales (טקסטי הממשק) ומ־js/content (התוכן), כדי שלא יהיה טקסט כתוב ב־HTML.
   data-i18n="map.reset" = טקסט הממשק עם המפתח הזה
   data-i18n-placeholder / data-i18n-title / data-i18n-aria-label / data-i18n-alt = אותו דבר, לתכונה
   data-i18n-options='{"n": 1}' = הערכים לטקסטים של האלמנט ({{n}} בטקסט)
   data-text="stage1.brief.title" = הטקסט מהנתיב הזה ב־Content
   data-text="unit.title" = שם היחידה הפעילה
   data-text-list="stage1.brief.steps" = רשימה: כל פריט במערך הופך ל־<li>
   בדף של שלב (<html data-stage="3">), מרשימת השלבים (Content.stages):
   data-stage-text="of" / "completed" = "שלב 3 מתוך 5" / "שלב 3 הושלם"
   data-stage-text="goal" / "name" = מה לומדים בשלב / שם השלב
   data-stage-path = נקודות ההתקדמות. לנקודה של השלב הזה יש data-current
   הסקריפט נטען בסוף הדף, לפני הסקריפט של הדף עצמו. */
(() => {
  'use strict';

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

  /* קורא את הטקסט שבנתיב path ומסמן את האלמנט בשפה שלו, אם היא לא שפת הדף */
  function read(element, path) {
    const isUnit = path.startsWith('unit.');
    const root = isUnit ? { unit: SQU.cur } : Content;
    const value = path.split('.').reduce((node, key) => node?.[key], root);
    if (value === undefined) console.error(`page-text.js: no text at "${path}"`);
    I18n.markLang(element, isUnit ? SQU.cur.lang : Content.langOf(path.split('.')[0]));
    return value;
  }

  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = read(element, element.dataset.text) ?? '';
  }
  for (const list of document.querySelectorAll('[data-text-list]')) {
    const items = read(list, list.dataset.textList) ?? [];
    list.replaceChildren(
      ...items.map((text) => Object.assign(document.createElement('li'), { textContent: text })),
    );
  }

  /* ===== הדף של שלב ===== */
  const stageNumber = Number(document.documentElement.dataset.stage);
  if (stageNumber) {
    const numbers = { n: stageNumber, total: SQU.STAGE_COUNT };
    const STAGE_TEXT = {
      of: () => I18n.t('stage.of', numbers),
      completed: () => I18n.t('stage.completed', numbers),
      goal: (element) => read(element, `stages.${stageNumber - 1}.goal`),
      name: (element) => read(element, `stages.${stageNumber - 1}.name`),
    };
    for (const element of document.querySelectorAll('[data-stage-text]')) {
      const text = STAGE_TEXT[element.dataset.stageText];
      if (text) element.textContent = text(element) ?? '';
      else console.error(`page-text.js: no stage text "${element.dataset.stageText}"`);
    }
    for (const path of document.querySelectorAll('[data-stage-path]')) {
      path.setAttribute('aria-label', I18n.t('stage.progress', numbers));
      path.replaceChildren(
        ...SQU.STAGES.map((stage) => {
          const dot = document.createElement('i');
          if (stage.n < stageNumber) dot.className = 'done';
          if (stage.n === stageNumber) {
            dot.className = 'on';
            dot.dataset.current = '';
          }
          return dot;
        }),
      );
    }
  }
})();
