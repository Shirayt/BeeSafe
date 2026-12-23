import type { SwarmText } from '../types.ts';

/* The texts of stage 4, Bee Squad, in Arabic: the same as in ../he/swarm.ts. {friend} is replaced by the friend's name */
export const swarm: SwarmText = {
  title: 'سرب المساعدة',
  lesson: 'المساعدة عمل جماعي. لسنا مضطرين لحلّ كل شيء وحدنا، فقط ألّا نترك أحدًا وحده.',

  friendTexts: {
    female: {
      reachFriend: { title: '{friend} تحتاج إليكِ', text: 'طيري إليها مع السرب الذي جمعتِه.' },
    },
    male: {
      reachFriend: { title: '{friend} يحتاج إليكِ', text: 'طيري إليه مع السرب الذي جمعتِه.' },
    },
    neutral: {
      reachFriend: { title: '{friend} بانتظارك', text: 'طيري إلى {friend} مع السرب الذي جمعتِه.' },
    },
  },
};
