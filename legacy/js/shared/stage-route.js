/* דף של שלב שיש לו דפים אחרים ליחידות בתבנית (templatePages ב־js/content/he/units.js):
   אם היחידה הפעילה משחקת בדף אחר, עוברים אליו לפני שהדף מוצג. נטען ב־<head>, אחרי units.js.
   מספר השלב: <html data-stage> */
(() => {
  'use strict';

  const page = SQU.stagePage(Number(document.documentElement.dataset.stage));
  const here = location.pathname.split('/').pop();
  if (page !== here) location.replace(page + location.search + location.hash);
})();
