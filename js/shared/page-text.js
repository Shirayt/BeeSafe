/* ממלא בדף את הטקסטים שכתובים ב־js/content, כדי שכל התוכן של היחידה יישב במקום אחד.
   data-text="stage1.brief.title" = הטקסט מהנתיב הזה ב־Content
   data-text="unit.title" = שם היחידה הפעילה
   data-text-list="stage1.brief.steps" = רשימה: כל פריט במערך הופך ל־<li>
   הסקריפט נטען בסוף הדף, לפני הסקריפט של הדף עצמו. */
(() => {
  function read(element, attribute) {
    const path = element.getAttribute(attribute);
    const root = path.startsWith('unit.') ? { unit: SQU.cur } : Content;
    const value = path.split('.').reduce((node, key) => node?.[key], root);
    if (value === undefined) console.error(`page-text.js: no text at "${path}"`);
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
