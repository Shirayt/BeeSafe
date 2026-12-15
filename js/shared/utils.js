/* כלי עזר קטנים שכל הדפים משתמשים בהם. נטען ראשון, לפני שאר הקבצים המשותפים. */
(() => {
  'use strict';

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const CONFETTI_COLORS = ['#8A6EE8', '#26A396', '#3FC0B2', '#FFD95A', '#fff'];
  const CONFETTI_LIFE_MS = 4500;
  const BUMP_MS = 220;

  const $ = (selector) => document.querySelector(selector);

  /* טקסט שנכנס ל-innerHTML חייב לעבור כאן */
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);

  /* מחזיר עותק מעורבב (Fisher-Yates: לכל סדר יש אותו סיכוי) */
  function shuffle(list) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /* ===== חיבור ל-Claude ===== */
  /* capability: 'sample' (כתיבת טקסט) או 'downloads' (הורדת קבצים).
     מחזיר null כשאין חיבור, או כשעבר timeoutMs בלי תשובה. */
  async function connectClaude(capability, timeoutMs) {
    if (!window.claude?.use) return null;
    try {
      const connection = window.claude.use(capability);
      if (!timeoutMs) return await connection;
      const timeout = new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs));
      return await Promise.race([connection, timeout]);
    } catch (error) {
      console.warn(`Claude (${capability}) is not available:`, error);
      return null;
    }
  }

  /* ===== שמירה בדפדפן ===== */
  const failedReads = new Set();

  /* מחזיר null כשאין ערך שמור, או כשאי אפשר לקרוא אותו */
  function readSaved(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      /* יש ערכים שנקראים בכל ציור של המסך, ולכן כל מפתח מדווח פעם אחת */
      if (!failedReads.has(key)) console.error(`Could not read ${key}:`, error);
      failedReads.add(key);
      return null;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Could not save ${key}:`, error);
    }
  }

  function removeSaved(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Could not remove ${key}:`, error);
    }
  }

  /* ההתקדמות של התלמידה: ניקוד לפי יחידה ושלב, רצף ימים והיחידה הנוכחית */
  const readProgress = () => readSaved('sq') || {};
  const saveProgress = (progress) => save('sq', progress);

  /* ===== הודעה קופצת (#toast) ===== */
  let toastTimer;

  /* content: טקסט, אלמנט, או מערך של שניהם */
  function showToast(content, { good = false, duration = 2600 } = {}) {
    const toast = $('#toast');
    toast.replaceChildren(...[content].flat());
    toast.classList.toggle('good', good);
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), duration);
  }

  function showTitledToast(title, body, good = false) {
    const heading = document.createElement('b');
    heading.textContent = title;
    showToast([heading, body], { good, duration: 3800 });
  }

  /* ===== ניקוד (#xp) ===== */
  function showXp(xp) {
    const badge = $('#xp');
    badge.textContent = I18n.t('common.xp', { xp });
    badge.dataset.xp = xp;
    badge.classList.add('bump');
    setTimeout(() => badge.classList.remove('bump'), BUMP_MS);
  }

  /* ===== בחירת רמה ===== */
  /* רק כפתור רמה אחד לחוץ בכל רגע. onPick מקבל את ה-data-mode שלו. */
  function setUpModeButtons(onPick) {
    const buttons = document.querySelectorAll('[data-mode]');
    buttons.forEach((button) =>
      button.addEventListener('click', () => {
        buttons.forEach((other) => other.setAttribute('aria-pressed', other === button));
        onPick(button.dataset.mode);
      }),
    );
  }

  /* ===== קונפטי (העיצוב ב-css/shared/effects.css) ===== */
  function throwConfetti({ count = 70, maxDelay = 0.6, rounded = true } = {}) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti';
      piece.style.left = `${Math.random() * 100}vw`;
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.animationDuration = `${1.8 + Math.random() * 1.8}s`;
      piece.style.animationDelay = `${Math.random() * maxDelay}s`;
      if (rounded) piece.style.borderRadius = i % 3 ? '3px' : '50%';
      document.body.append(piece);
      setTimeout(() => piece.remove(), CONFETTI_LIFE_MS);
    }
  }

  /* תמונות הטלפון: הבאקט הציבורי phone-images בפרויקט Supabase של beesafe (קריאה בלבד).
     path = הנתיב בתוך הבאקט, למשל 'home/cat.jpg' */
  const IMAGE_BASE = 'https://uzqhvcmexrfgzkeggygg.supabase.co/storage/v1/object/public/phone-images/';
  const imageUrl = (path) => IMAGE_BASE + path.split('/').map(encodeURIComponent).join('/');

  window.Utils = {
    $,
    esc,
    imageUrl,
    shuffle,
    connectClaude,
    readSaved,
    save,
    removeSaved,
    readProgress,
    saveProgress,
    showToast,
    showTitledToast,
    showXp,
    setUpModeButtons,
    throwConfetti,
  };
})();
