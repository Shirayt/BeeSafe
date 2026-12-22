import type { SwarmText } from '../types.ts';

/* The texts of stage 4, Bee Squad, in Arabic: the same as in ../he/swarm.ts. {friend} is replaced by the friend's name */
const howToCollect = {
  title: '1. اجمعي المساعدة',
  text: 'المسي الفقاعات التي تساعد {friend}. الفقاعات التي لا تساعد يمكن إطلاق العسل عليها؛ وإذا لمستِها، تغادر نحلات السرب. كل الفقاعات تبدو متشابهة، لذلك نقرأ أولًا.',
};

export const swarm: SwarmText = {
  brief: {
    tag: 'سرب المساعدة',
    title: 'معًا نحن أقوى',
    text: 'المساعدة عمل جماعي. كل خطوة جيدة تضمّ نحلات أخرى إلى السرب، وكل من تنضم تُحدث فرقًا.',
  },
  lesson: 'المساعدة عمل جماعي. لسنا مضطرين لحلّ كل شيء وحدنا، فقط ألّا نترك أحدًا وحده.',

  friendTexts: {
    female: {
      howToPlay: [
        howToCollect,
        {
          title: '2. صلي إلى {friend}',
          text: 'في النهاية نطير إليها مع السرب. كلما كان السرب أكبر، كانت الدائرة حولها أقوى.',
        },
      ],
      reachFriend: { title: '{friend} تحتاج إليكِ', text: 'طيري إليها مع السرب الذي جمعتِه.' },
    },
    male: {
      howToPlay: [
        howToCollect,
        {
          title: '2. صلي إلى {friend}',
          text: 'في النهاية نطير إليه مع السرب. كلما كان السرب أكبر، كانت الدائرة حوله أقوى.',
        },
      ],
      reachFriend: { title: '{friend} يحتاج إليكِ', text: 'طيري إليه مع السرب الذي جمعتِه.' },
    },
    neutral: {
      howToPlay: [
        howToCollect,
        {
          title: '2. صلي إلى {friend}',
          text: 'في النهاية نطير إلى {friend} مع السرب. كلما كان السرب أكبر، كانت دائرة المساعدة أقوى.',
        },
      ],
      reachFriend: { title: '{friend} بانتظارك', text: 'طيري إلى {friend} مع السرب الذي جمعتِه.' },
    },
  },
};
