import { GAME_GUIDES } from '@beesafe/shared';
import type { TimeMachineText } from '../types.ts';

/* The texts of stage 3, the time machine, in Arabic. The levels, the days, the times, the warning signs (f) and the
   decoys (d) are the same as in ../he/time-machine.ts. Names: Noa → ليان, Talia → سارة, Michal → ملك.
   The microphone listens in Arabic (speechLang) for the stop words, written without diacritics as the browser's
   recognition writes them */
export const timeMachine: TimeMachineText = {
  brief: GAME_GUIDES.ar.games['time-machine'].brief,
  plea: 'مرحبًا. هذه أنا، QueenB، من بعد شهر. هذا الأسبوع وصلتني رسائل كثيرة، وبين الرسائل العادية اختبأت علامات تحذير لم أنتبه إليها. هل تساعدونني على الإمساك بها؟',
  thanks:
    'شكرًا. مستقبلي تغيّر. في الحياة الحقيقية لا توجد آلة زمن، لكنكم الآن تعرفون كيف تتعرّفون على العلامات في الوقت المناسب، حتى عندما تختبئ بين رسائل كثيرة.',
  whySendBack: {
    title: 'لماذا نرسل هذا إلى الماضي؟',
    text: 'QueenB في ذلك الوقت لم تكن تعرف بعد كيف تتعرّف على هذه العلامات. عندما تُديرين عجلة الزمن إلى الوراء، سيصلها كل ما أمسكتِه قبل أن تُرسَل الرسائل، وستستطيع أن تتعرّف عليها بنفسها وأن تتصرف بشكل مختلف.',
  },
  tour: [
    {
      target: '#scr',
      title: '1 · نشاهد',
      text: 'الكاميرا تُظهر كل الرسائل التي وصلت QueenB خلال الأسبوع، يومًا بعد يوم.',
    },
    {
      target: '#micw',
      title: '2 · نتوقف',
      text: 'ترين رسالة خطيرة؟ اضغطي على ✋، أو اصرخي "توقّف!" إذا كان الميكروفون يعمل. عند الرسالة العادية لا نتوقف.',
    },
    {
      target: '#dialw',
      title: '3 · نرسل إلى الماضي',
      text: 'في النهاية ستضيء العجلة. نُديرها إلى الوراء، فتتلقى QueenB كل ما أمسكتِه.',
    },
  ],
  speechLang: 'ar-IL',
  stopWords: ['توقف', 'توقفي', 'ستوب', 'stop', 'لحظة لحظة'],
  levels: [
    {
      type: 'dm',
      title: 'دردشة خاصة',
      sub: 'رسالة خاصة',
      day: 1,
      min: 1330,
      dwell: 2500,
    },
    {
      type: 'group',
      title: 'دردشة جماعية',
      sub: '7 مشاركين',
      day: 3,
      min: 1020,
      dwell: 2400,
    },
    {
      type: 'notify',
      title: 'كل شيء معًا',
      sub: 'عدة تطبيقات',
      day: 5,
      min: 1170,
      dwell: 2300,
    },
  ],
  images: {
    'stage-3/star-gamer12-headset.jpg': 'شاب مبتسم يضع سماعات ألعاب',
    'stage-3/free-skins.jpg': 'معاينة رابط: أزياء مجانية للعبة',
    'stage-3/coins-card.jpg': 'بطاقة هدية فيها 1,000 قطعة نقدية للعبة',
  },
  otherUnits: {
    defaults: {
      from: '??',
      app: 'رسالة',
    },
    chatName: 'دردشة خاصة',
    groupName: 'مجموعة الصف',
    story: {
      alerts: ['مرحبًا، هل من جديد؟', 'هل رأيت ما أرسلته؟'],
      afterReplay: 'هذه المرة تعرّفت على كل علامة بنفسي، وعرفت ماذا أفعل.',
      captions: [
        'وحدنا مع القلق',
        'نبدأ بالانتباه',
        'نتوقف في الوقت المناسب',
        'نعرف ماذا نفعل',
        'مع من يهتمّون بنا',
      ],
    },
    lesson:
      'عندما تظهر علامة تحذير، نتوقف في الوقت المناسب ونخبر شخصًا بالغًا. ليست كل رسالة مقلقة علامة، لذلك نقرأ حتى النهاية.',
    chat: {
      before: ['مرحبًا، ما الأخبار؟', 'هل رأيت ما حدث اليوم؟', 'هههه صحيح'],
      after: ['حسنًا، نتحدث لاحقًا', 'باي'],
    },
    group: {
      before: [
        { from: 'ليان', t: 'من حلّ الواجب؟' },
        { from: 'سارة', t: 'أنا! سأرسله غدًا' },
        { from: 'آدم', t: 'هل رأيتم التحديث؟' },
      ],
      after: [
        { from: 'ليان', t: 'هههه' },
        { from: 'سارة', t: 'باي، ذاهبة لآكل' },
      ],
    },
    alerts: {
      before: [{ app: 'مجموعة الصف', from: 'ليان', t: 'غدًا نحضر ملابس رياضة' }],
      after: [{ app: 'العائلة', from: 'أخي', t: 'من أخذ شاحني؟' }],
    },
  },
};
