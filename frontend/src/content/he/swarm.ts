import type { SwarmText } from '../types.ts';

/* The texts of stage 4, Bee Squad, that every unit shares. The friend, the scenario, the actions and the lesson are
   the unit's own: its s4. The game itself is in pages/stage/swarm. {friend} is replaced by the friend's name */
export const swarm: SwarmText = {
  title: 'נחיל העזרה',
  /* The lesson of a unit whose s4 has none. It does not say who needs the help */
  lesson: 'עזרה היא עבודת צוות. לא צריך לפתור הכול לבד, רק לא להשאיר אף אחד לבד.',

  /* The line when the time to collect is over and QueenB flies to the friend */
  friendTexts: {
    female: {
      reachFriend: { title: '{friend} צריכה אותך', text: 'עופי אליה עם הנחיל שאספת.' },
    },
    male: {
      reachFriend: { title: '{friend} צריך אותך', text: 'עופי אליו עם הנחיל שאספת.' },
    },
    neutral: {
      reachFriend: { title: '{friend} מחכה לך', text: 'עופי אל {friend} עם הנחיל שאספת.' },
    },
  },
};
