import type { BeeKingdomText } from '../types.ts';

/* The texts of stage 2, The Bee Kingdom, that every unit shares. The messages, and the lens's marks, are the unit's own.
   The game itself is in pages/stage/bee-kingdom */
export const beeKingdom: BeeKingdomText = {
  /* The four worlds, in order. name = on the map · intro = the line on entering the world (a unit's s2 may replace its
     text) · completed = the title at its end. The messages are the unit's: its s2 (docs/phone-catalog.md) */
  worlds: [
    {
      name: 'גן הפרחים',
      intro: {
        title: 'עדשת האמת',
        text: 'מה שחמוד מבחוץ לא מספר מה בפנים. הזיזי את העכבר: העדשה סורקת את העולם ואת ההודעות. החצים מזיזים את הדבורה.',
      },
      completed: 'הגעת לכוורת!',
    },
    {
      name: 'העיר',
      intro: {
        title: 'העיר',
        text: 'בעיר יש מתחזות. שם מוכר לא מבטיח שזו באמת היא, אז העבירי את העדשה על השולח. רכבל ומעלית יעבירו אותך בין הגגות.',
      },
      completed: 'הגעת לכוורת שעל הגג!',
    },
    {
      name: 'הכוורת בלילה',
      intro: {
        title: 'הכוורת בלילה',
        text: 'בלילה הכול חשוך, ורוב המבוגרים כבר ישנים. העדשה היא הפנס שלך: האירי את ההודעות כדי לקרוא אותן. פטריות זוהרות מקפיצות גבוה.',
      },
      completed: 'הגעת הביתה בשלום!',
    },
    /* The boss cloud rains messages from every world, so it has none of its own */
    {
      name: 'ענן הבוס',
      intro: {
        title: 'ענן הבוס',
        text: 'ענן ההודעות ממטיר עלייך הודעות מכל העולמות. כל החלטה נכונה מחלישה אותו, וכל טעות מחזקת אותו. היזהרי מהברקים!',
      },
      completed: 'ניצחת את ענן ההודעות!',
    },
  ],
  /* The sign shown when a dangerous account pretends to be someone else (realSender) */
  impersonationSign: 'התחזות',
  boss: {
    stronger: { title: 'הענן התחזק', text: 'טעות מזינה אותו. נסי שוב בהודעה הבאה.' },
    secondPhase: { title: 'הענן כועס!', text: 'עכשיו הוא גם יורה ברקים. שימי לב לעיגול הצהוב על הקרקע.' },
    lastPhase: { title: 'שלב אחרון!', text: 'הוא ממהר. קראי כל הודעה עד הסוף.' },
  },

  /* ===== The brief and the end ===== */
  brief: {
    tag: 'ממלכת הדבורה',
    title: 'הדבורה יוצאת למסע',
    text: 'הדבורה של QueenB עפה דרך ממלכת הפרחים. בדרך פוגשות אותה דמויות, וכל אחת מביאה הודעה. אל תסמכי על איך שהן נראות. רק ההודעה קובעת.',
  },
  /* key = the sentence to remember, at the end, for a unit whose s2 has no lesson of its own */
  end: { key: 'אל תסמכי על איך שזה נראה. רק ההודעה קובעת.' },

  /* The city's opening when no account the city plays pretends (realFrom), instead of the one about accounts that
     pretend. A unit's s2 may have its own opening for any world */
  cityIntro: {
    title: 'העיר',
    text: 'בעיר מגיעות הודעות מהרבה כיוונים. העבירי את העדשה על כל הודעה לפני שמחליטים. רכבל ומעלית יעבירו אותך בין הגגות.',
  },
};
