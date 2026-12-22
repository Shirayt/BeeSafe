import type { SwarmText } from '../types.ts';

/* The texts of stage 4, Bee Squad, that every unit shares. The friend, the scenario, the actions and the lesson are
   the unit's own: its s4. The game itself is in pages/stage/swarm. {friend} is replaced by the friend's name */
const howToCollect = {
  title: '1. לאסוף עזרה',
  text: 'נגעי בבועות שעוזרות ל{friend}. לבועות שלא עוזרות אפשר לירות דבש; אם נוגעים בהן, דבורים עוזבות את הנחיל. כל הבועות נראות אותו דבר, אז קודם קוראים.',
};

export const swarm: SwarmText = {
  brief: {
    tag: 'נחיל העזרה',
    title: 'יחד זה חזק יותר',
    text: 'עזרה היא עבודת צוות. כל פעולה טובה מצרפת עוד דבורים לנחיל, וכל מי שמצטרפת עושה הבדל.',
  },
  /* The lesson of a unit whose s4 has none. It does not say who needs the help */
  lesson: 'עזרה היא עבודת צוות. לא צריך לפתור הכול לבד, רק לא להשאיר אף אחד לבד.',

  /* The two parts of the brief, and the line when the time to collect is over and QueenB flies to the friend */
  friendTexts: {
    female: {
      howToPlay: [
        howToCollect,
        {
          title: '2. להגיע אל {friend}',
          text: 'בסוף עפים אליה עם הנחיל. ככל שהנחיל גדול יותר, המעגל סביבה חזק יותר.',
        },
      ],
      reachFriend: { title: '{friend} צריכה אותך', text: 'עופי אליה עם הנחיל שאספת.' },
    },
    male: {
      howToPlay: [
        howToCollect,
        {
          title: '2. להגיע אל {friend}',
          text: 'בסוף עפים אליו עם הנחיל. ככל שהנחיל גדול יותר, המעגל סביבו חזק יותר.',
        },
      ],
      reachFriend: { title: '{friend} צריך אותך', text: 'עופי אליו עם הנחיל שאספת.' },
    },
    neutral: {
      howToPlay: [
        howToCollect,
        {
          title: '2. להגיע אל {friend}',
          text: 'בסוף עפים אל {friend} עם הנחיל. ככל שהנחיל גדול יותר, המעגל של העזרה חזק יותר.',
        },
      ],
      reachFriend: { title: '{friend} מחכה לך', text: 'עופי אל {friend} עם הנחיל שאספת.' },
    },
  },
};
