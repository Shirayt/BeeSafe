import type { Stage5Text } from '../types.ts';

/* The texts of stage 5, the summary and the certificate (legacy/js/content/he/stage-5.js). A unit in the template
   plays its own s5.pairs, and its s5.skills or the skills of otherUnits */
export const stage5: Stage5Text = {
  /* The memory game's pairs: situation = the "situation" card, response = the "what to do" card. lesson = the line
     added to the list when the pair is found, stage = where it was learned, hardOnly = the challenging level only */
  pairs: [
    {
      situation: '"שיהיה סוד בינינו"',
      response: 'סוד מסוכן לא שומרים. מספרים למבוגר',
      stage: 1,
      lesson: 'בקשה לסודיות היא סימן לעצור ולספר.',
    },
    {
      situation: '"בואי נעבור לטלגרם"',
      response: 'נשארים במקום שיש בו השגחה',
      stage: 2,
      lesson: 'מעבר לאפליקציה אחרת מרחיק מכל השגחה.',
    },
    {
      situation: '"באיזה בית ספר את?"',
      response: 'לא משתפים פרטים אישיים',
      stage: 1,
      lesson: 'כל פרט קטן מצמצם את הדרך אלייך.',
    },
    {
      situation: 'מאיים לפרסם שיחות',
      response: 'צילום מסך, חסימה, דיווח',
      stage: 3,
      lesson: 'קודם ראיות, אחר כך חסימה ודיווח.',
    },
    {
      situation: 'חברה מתרחקת ושותקת',
      response: 'פונים אליה בפרטי ובעדינות',
      stage: 4,
      lesson: 'חברות רואות ראשונות. פונים בעדינות, לא מול כולם.',
    },
    {
      situation: 'חשבון חדש, אפס חברים',
      response: 'בודקים לפני שמאשרים',
      stage: 1,
      lesson: 'חשבון ריק וחדש הוא סימן נפוץ לזיוף.',
    },
    {
      situation: '"שלחתי מתנה, את חייבת לי"',
      response: 'על מתנה לא חייבים כלום',
      stage: 2,
      lesson: 'מתנה שהופכת לחוב היא דרך ללחוץ.',
      hardOnly: true,
    },
    {
      situation: '"תעני תוך 5 דקות!"',
      response: 'מותר לא לענות. לחץ זה סימן לעצור',
      stage: 3,
      lesson: 'לחץ זמן נועד למנוע ממך לחשוב.',
      hardOnly: true,
    },
  ],
  /* What the certificate says she can do */
  skills: ['מזהה סימני אזהרה', 'לא משתפת פרטים', 'יודעת לצאת משיחה', 'לא משאירה חברה לבד'],
  otherUnits: { skills: ['מזהה סימני אזהרה', 'יודעת מה לעשות', 'לא נשארת לבד', 'עוזרת לחברים'] },

  brief: {
    tag: 'סיכום היחידה',
    title: 'כל מה שלמדת, על לוח אחד',
    text: 'מאחורי הקלפים מסתתרים מצבים מכל ארבעת השלבים, ולכל מצב יש תגובה נכונה. הפכי שני קלפים בכל פעם ומצאי את הזוגות לפני שהזמן נגמר.',
  },
};
