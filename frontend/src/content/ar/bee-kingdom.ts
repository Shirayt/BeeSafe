import { GAME_GUIDES } from '@beesafe/shared';
import type { BeeKingdomText } from '../types.ts';

/* The texts of stage 2, The Bee Kingdom, in Arabic: the same as in ../he/bee-kingdom.ts */
export const beeKingdom: BeeKingdomText = {
  worlds: [
    {
      name: 'حديقة الزهور',
      intro: {
        title: 'عدسة الحقيقة',
        text: 'ما يبدو لطيفًا من الخارج لا يخبرنا بما في الداخل. حرّكي الفأرة: العدسة تفحص العالم والرسائل. الأسهم تحرّك النحلة.',
      },
      completed: 'وصلتِ إلى الخلية!',
    },
    {
      name: 'المدينة',
      intro: {
        title: 'المدينة',
        text: 'في المدينة منتحلات. الاسم المعروف لا يضمن أنها هي فعلًا، لذلك مرّري العدسة على المرسِل. التلفريك والمصعد ينقلانكِ بين الأسطح.',
      },
      completed: 'وصلتِ إلى الخلية فوق السطح!',
    },
    {
      name: 'الخلية في الليل',
      intro: {
        title: 'الخلية في الليل',
        text: 'في الليل كل شيء مظلم، ومعظم الكبار نائمون. العدسة هي مصباحكِ: سلّطي الضوء على الرسائل لتقرئيها. الفطر المضيء يقفز بكِ عاليًا.',
      },
      completed: 'وصلتِ إلى البيت بسلام!',
    },
    {
      name: 'سحابة الزعيم',
      intro: {
        title: 'سحابة الزعيم',
        text: 'سحابة الرسائل تمطر عليكِ رسائل من كل العوالم. كل قرار صحيح يُضعفها، وكل خطأ يقوّيها. احذري البرق!',
      },
      completed: 'هزمتِ سحابة الرسائل!',
    },
  ],
  impersonationSign: 'انتحال الشخصية',
  boss: {
    stronger: { title: 'السحابة ازدادت قوة', text: 'الخطأ يغذّيها. حاولي مجددًا في الرسالة التالية.' },
    secondPhase: { title: 'السحابة غاضبة!', text: 'الآن تطلق البرق أيضًا. انتبهي للدائرة الصفراء على الأرض.' },
    lastPhase: { title: 'المرحلة الأخيرة!', text: 'إنها مستعجلة. اقرئي كل رسالة حتى النهاية.' },
  },

  /* ===== The brief and the end ===== */
  brief: {
    tag: 'مملكة النحلة',
    ...GAME_GUIDES.ar.games.sort.brief,
  },
  end: { key: 'لا تثقي بالمظهر. الرسالة وحدها هي ما يحدّد.' },

  /* The city's opening when no account the city plays pretends (realFrom), instead of the one about accounts that
     pretend. A unit's s2 may have its own opening for any world */
  cityIntro: {
    title: 'المدينة',
    text: 'في المدينة تصل الرسائل من اتجاهات كثيرة. مرّري العدسة على كل رسالة قبل أن تقرّري. التلفريك والمصعد ينقلانكِ بين الأسطح.',
  },
};
