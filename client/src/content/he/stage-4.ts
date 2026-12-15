import type { Stage4Text } from '../types.ts';

/* The texts of stage 4, Bee Squad (legacy/js/content/he/stage-4.js). The game itself is in
   pages/stage/stage-4. The active unit's actions are in its s4; here is only what completes them */
export const stage4: Stage4Text = {
  /* Played only when a unit has no s4, or not enough actions in it. The same shape as s4 */
  generalSquad: {
    scenario: 'חברה מהכיתה עוברת תקופה קשה ברשת, ונראה שהיא נסגרת. מה יעזור לה?',
    friend: 'החברה',
    helpful: [
      { text: 'לשאול מה שלומה, בפרטי', why: 'שאלה עדינה בפרטי פותחת דלת.' },
      { text: 'להקשיב בלי לשפוט', why: 'כשמקשיבים בלי לבקר, קל יותר לספר.' },
      { text: 'להגיד: אני פה בשבילך', why: 'ככה היא יודעת שיש לה על מי לסמוך.' },
      { text: 'לספר למבוגר שסומכים עליו', why: 'מבוגר יכול לעזור באמת.' },
      { text: 'ללכת איתה יחד ליועצת', why: 'ביחד פחות מפחיד.' },
      { text: 'להזמין אותה להפסקה יחד', why: 'הזמנה קטנה מזכירה לה שהיא לא לבד.' },
    ],
    harmful: [
      { text: 'לשמור את זה בסוד', why: 'סוד שמשאיר מישהי לבד לא שומרים. מספרים למבוגר.' },
      { text: 'לשאול אותה מול כל הכיתה', why: 'עדיף לפנות אליה בפרטי.' },
      { text: 'להעביר צילום מסך לקבוצה', why: 'צילום מסך מראים למבוגר, לא לכולם.' },
      { text: 'לא להתערב, זה לא שלי', why: 'מספיק לשים לב ולא להשאיר אותה לבד.' },
    ],
  },
  /* The explanation of an action written without a "why" */
  defaultWhy: {
    helpful: 'זה עוזר לה להרגיש שהיא לא לבד.',
    harmful: 'כדאי להימנע מזה. עדיף לפנות אליה בעדינות ולספר למבוגר.',
  },

  /* ===== The brief and the end ===== */
  /* howToPlay = the brief's two parts. {friend} is replaced by the friend's name (s4.friend) */
  brief: {
    tag: 'נחיל העזרה',
    title: 'יחד זה חזק יותר',
    text: 'עזרה היא עבודת צוות. כל פעולה טובה מצרפת עוד דבורים לנחיל, וכל מי שמצטרפת עושה הבדל.',
    howToPlay: [
      {
        title: '1. לאסוף עזרה',
        text: 'נגעי בבועות שעוזרות ל{friend}. לבועות שלא עוזרות אפשר לירות דבש; אם נוגעים בהן, דבורים עוזבות את הנחיל. כל הבועות נראות אותו דבר, אז קודם קוראים.',
      },
      {
        title: '2. להגיע אל {friend}',
        text: 'בסוף עפים אליה עם הנחיל. ככל שהנחיל גדול יותר, המעגל סביבה חזק יותר.',
      },
    ],
  },
  end: { key: 'עזרה היא עבודת צוות. לא צריך לפתור הכול לבד, רק לא להשאיר אותה לבד.' },
  /* The line when the time to collect is over and QueenB flies to the friend */
  reachFriend: { title: '{friend} צריכה אותך', text: 'עופי אליה עם הנחיל שאספת.' },

  /* ===== Another unit ===== */
  /* A unit in the template brings its own actions and friend in s4. The friend may be a boy or a girl, so these
     texts do not address them as either. lesson = the unit's s4.lesson, and without it this one */
  otherUnits: {
    howToPlay: [
      {
        title: '1. לאסוף עזרה',
        text: 'נגעי בבועות שעוזרות ל{friend}. לבועות שלא עוזרות אפשר לירות דבש; אם נוגעים בהן, דבורים עוזבות את הנחיל. כל הבועות נראות אותו דבר, אז קודם קוראים.',
      },
      {
        title: '2. להגיע אל {friend}',
        text: 'בסוף עפים אל {friend} עם הנחיל. ככל שהנחיל גדול יותר, המעגל של העזרה חזק יותר.',
      },
    ],
    reachFriend: { title: '{friend} מחכה לך', text: 'עופי אל {friend} עם הנחיל שאספת.' },
    lesson: 'עזרה היא עבודת צוות. לא צריך לפתור הכול לבד, רק לא להשאיר אף אחד לבד.',
  },
};
