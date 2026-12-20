import { GAME_GUIDES } from '@beesafe/shared';
import type { SwarmText } from '../types.ts';

/* The stage names, goals, instructions and hints are shared with the server (@beesafe/shared GAME_GUIDES) */
const guides = GAME_GUIDES.ar;

/* The texts of stage 4, Bee Squad, in Arabic. The active unit's actions are in its s4; here is only what completes
   them. {friend} is replaced by the friend's name (s4.friend) */
export const swarm: SwarmText = {
  generalSquad: {
    scenario: 'صديقة من الصف تمرّ بفترة صعبة على الإنترنت، ويبدو أنها تنطوي على نفسها. ما الذي سيساعدها؟',
    friend: 'الصديقة',
    helpful: [
      { text: 'أن أسألها عن حالها، على الخاص', why: 'السؤال اللطيف على الخاص يفتح الباب.' },
      { text: 'أن أستمع من دون أن أحكم', why: 'عندما نستمع من دون انتقاد، يصبح الكلام أسهل.' },
      { text: 'أن أقول: أنا هنا من أجلك', why: 'هكذا تعرف أن لديها من تعتمد عليه.' },
      { text: 'أن أخبر شخصًا بالغًا أثق به', why: 'الشخص البالغ يستطيع أن يساعد فعلًا.' },
      { text: 'أن أذهب معها إلى المستشارة', why: 'معًا يكون الأمر أقل إخافة.' },
      { text: 'أن أدعوها لنقضي الاستراحة معًا', why: 'دعوة صغيرة تذكّرها بأنها ليست وحدها.' },
    ],
    harmful: [
      { text: 'أن أحتفظ بالأمر سرًّا', why: 'السر الذي يترك أحدًا وحده لا نحفظه. نخبر شخصًا بالغًا.' },
      { text: 'أن أسألها أمام الصف كله', why: 'من الأفضل أن نتوجه إليها على الخاص.' },
      { text: 'أن أنشر لقطة شاشة في المجموعة', why: 'لقطة الشاشة نُريها لشخص بالغ، لا للجميع.' },
      { text: 'ألّا أتدخل، هذا ليس شأني', why: 'يكفي أن ننتبه وألّا نتركها وحدها.' },
    ],
  },
  defaultWhy: {
    helpful: 'هذا يساعدها على الشعور بأنها ليست وحدها.',
    harmful: 'من الأفضل تجنّب هذا. الأفضل أن نتوجه إليها بلطف ونخبر شخصًا بالغًا.',
  },

  /* ===== The brief and the end ===== */
  brief: {
    tag: 'سرب المساعدة',
    title: 'معًا نحن أقوى',
    text: 'المساعدة عمل جماعي. كل خطوة جيدة تضمّ نحلات أخرى إلى السرب، وكل من تنضم تُحدث فرقًا.',
    howToPlay: guides.games.swarm.rich.howToPlay,
  },
  end: { key: 'المساعدة عمل جماعي. لسنا مضطرين لحلّ كل شيء وحدنا، فقط ألّا نتركها وحدها.' },
  reachFriend: { title: '{friend} تحتاج إليكِ', text: 'طيري إليها مع السرب الذي جمعتِه.' },

  /* ===== Another unit ===== */
  /* The friend may be a boy or a girl, so these texts do not address them as either */
  otherUnits: {
    howToPlay: guides.games.swarm.template.howToPlay,
    reachFriend: { title: '{friend} بانتظارك', text: 'طيري إلى {friend} مع السرب الذي جمعتِه.' },
    lesson: 'المساعدة عمل جماعي. لسنا مضطرين لحلّ كل شيء وحدنا، فقط ألّا نترك أحدًا وحده.',
  },
};
