import type { TimeMachineText } from '../types.ts';

/* The texts of stage 3, the time machine, and the messages of the week. The game
   itself is in pages/stage/time-machine. The first level is a private chat, the second a group, the third the
   notifications of several apps (shira's game: PR #5) */
export const timeMachine: TimeMachineText = {
  brief: {
    title: 'לעצור בזמן',
    text: 'QueenB קיבלה השבוע המון הודעות, ובין הרגילות מסתתרים סימני אזהרה. כשמופיע סימן כזה, עצרי את הזמן עם ✋. בסוף תשלחי את הסימנים לעבר, ו־QueenB תלמד לזהות אותם.',
  },
  plea: 'היי. זו אני, QueenB, מעוד חודש. השבוע קיבלתי המון הודעות, ובין הרגילות הסתתרו סימני אזהרה שלא שמתי לב אליהם. תעזרו לי לתפוס אותם?',
  thanks:
    'תודה. העתיד שלי השתנה. בחיים האמיתיים אין מכונת זמן, אבל עכשיו אתם יודעים לזהות את הסימנים בזמן, גם כשהם מסתתרים בין הרבה הודעות.',
  whySendBack: {
    title: 'למה לשלוח את זה לעבר?',
    text: 'QueenB של אז עוד לא ידעה לזהות את הסימנים האלה. כשתסובבי את גלגל הזמן אחורה, כל מה שתפסת יגיע אליה לפני שההודעות נשלחו, והיא תוכל לזהות אותן בעצמה ולהגיב אחרת.',
  },
  tour: [
    {
      target: '#scr',
      title: '1 · צופים',
      text: 'המצלמה מראה את כל ההודעות ש־QueenB קיבלה במשך השבוע, יום אחרי יום.',
    },
    {
      target: '#micw',
      title: '2 · עוצרים',
      text: 'רואה הודעה מסוכנת? לחצי על ✋, או צעקי "עצור!" אם המיקרופון פועל. על הודעה רגילה לא עוצרים.',
    },
    {
      target: '#dialw',
      title: '3 · שולחים לעבר',
      text: 'בסוף, הגלגל יזהר. מסובבים אותו אחורה, ו־QueenB מקבלת את כל מה שתפסת.',
    },
  ],
  speechLang: 'he-IL',
  stopWords: ['עצור', 'עצרי', 'תעצור', 'תעצרי', 'עצרו', 'סטופ', 'stop', 'רגע רגע'],
  levels: [
    {
      type: 'dm',
      title: "צ'אט אישי",
      sub: 'הודעה פרטית',
      day: 1,
      min: 1330,
      dwell: 2500,
    },
    {
      type: 'group',
      title: "צ'אט קבוצתי",
      sub: '7 משתתפים',
      day: 3,
      min: 1020,
      dwell: 2400,
    },
    {
      type: 'notify',
      title: 'הכול ביחד',
      sub: 'כמה אפליקציות',
      day: 5,
      min: 1170,
      dwell: 2300,
    },
  ],
  images: {
    'stage-3/star-gamer12-headset.jpg': 'נער מחייך עם אוזניות גיימינג',
    'stage-3/free-skins.jpg': 'תצוגה מקדימה של קישור: סקינים בחינם',
    'stage-3/coins-card.jpg': 'כרטיס מתנה של 1,000 מטבעות משחק',
  },
  otherUnits: {
    defaults: {
      from: '??',
      app: 'הודעה',
    },
    chatName: "צ'אט פרטי",
    groupName: 'קבוצת הכיתה',
    story: {
      alerts: ['היי, מה נשמע?', 'ראית מה שלחתי?'],
      afterReplay: 'הפעם זיהיתי כל סימן בעצמי, וידעתי מה לעשות.',
      captions: ['לבד עם הדאגה', 'מתחילים לשים לב', 'עוצרים בזמן', 'יודעים מה לעשות', 'יחד עם מי שאכפת לו'],
    },
    lesson: 'כשמופיע סימן אזהרה, עוצרים בזמן ומספרים למבוגר. לא כל הודעה מלחיצה היא סימן, אז קוראים עד הסוף.',
    chat: {
      before: ['היי, מה קורה?', 'ראית מה היה היום?', 'חח נכון'],
      after: ['טוב, נדבר אחר כך', 'ביי'],
    },
    group: {
      before: [
        {
          from: 'נועה',
          t: 'מי עשה שיעורים?',
        },
        {
          from: 'טליה',
          t: 'אני! אשלח מחר',
        },
        {
          from: 'איתי',
          t: 'ראיתם את העדכון?',
        },
      ],
      after: [
        {
          from: 'נועה',
          t: 'חחח',
        },
        {
          from: 'טליה',
          t: 'ביי, הולכת לאכול',
        },
      ],
    },
    alerts: {
      before: [
        {
          app: 'קבוצת הכיתה',
          from: 'נועה',
          t: 'מחר מביאים בגדי ספורט',
        },
      ],
      after: [
        {
          app: 'משפחה',
          from: 'אחי',
          t: 'מי לקח את המטען שלי?',
        },
      ],
    },
  },
};
