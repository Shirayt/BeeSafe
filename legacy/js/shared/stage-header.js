/* הסרגל העליון של השלבים, כרכיב: <stage-header></stage-header>
   מצייר קישור למפה, שם היחידה, "שלב N מתוך 5" והמטרה, נקודות ההתקדמות, ה־XP (#xp) וכפתור השתקה (#snd).
   with-stage-name = גם שורה עם שם השלב, מעל שם היחידה (שלב 4)
   אלמנטים בתוך <stage-header> = כפתורים נוספים של הדף, לפני כפתור ההשתקה (שלב 4: כפתור המראה)
   הטקסטים ממולאים אחר כך על ידי page-text.js, לפי data-i18n ו־data-stage-text. המראה: css/shared/stage-header.css
   נטען אחרי <stage-header> בדף ולפני page-text.js וסקריפט הדף, כדי שהסרגל יהיה מוכן כשהם רצים.
   בלי Shadow DOM: ה־CSS של הדף והסקריפטים המשותפים רואים את מה שבתוכו. */
(() => {
  'use strict';

  const ROOT = new URL('../../', document.currentScript.src).href;

  const MAP_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>';
  const SOUND_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="sound-waves" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';

  class StageHeader extends HTMLElement {
    #built = false;

    /* נקרא כשהאלמנט נכנס לדף. בונים פעם אחת: גם אם האלמנט זז, הסרגל נשאר כמו שהוא */
    connectedCallback() {
      if (this.#built) return;
      this.#built = true;
      const extras = [...this.children];
      const header = document.createElement('header');
      header.className = 'top';
      header.innerHTML = `
        <a class="icon-btn back-link" href="${ROOT}index.html" data-i18n-aria-label="common.backToMap" data-i18n-title="common.backToMap">${MAP_ICON}</a>
        <div>
          ${this.hasAttribute('with-stage-name') ? '<span class="brand"><span data-stage-text="name"></span> ✿</span>' : ''}
          <h1 data-unit-heading></h1>
          <div class="sub">
            <span data-stage-text="of"></span> · <span data-stage-text="goal"></span>
            <span class="demo" data-i18n="stage.demoContent"></span>
          </div>
        </div>
        <div class="path" role="img" data-stage-path></div>
        <div class="xp" id="xp" dir="ltr" data-i18n="common.xp" data-i18n-options='{"xp":0}'></div>
        <button type="button" class="icon-btn" id="snd" data-i18n-aria-label="stage.mute" aria-pressed="false">${SOUND_ICON}</button>`;
      header.querySelector('#snd').before(...extras);
      this.replaceChildren(header);
    }
  }

  customElements.define('stage-header', StageHeader);
})();
