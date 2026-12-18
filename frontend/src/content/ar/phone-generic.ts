import type { PhoneGenericText } from '../types.ts';

/* The texts of stage 1 for a unit in the template, in Arabic. The clues come from the unit's s1 */
export const phoneGeneric: PhoneGenericText = {
  brief: { tag: 'ملف تحقيق 01' },
  otherUnits: {
    instructions: 'الأدلة مخبأة في ثلاثة تطبيقات في الهاتف. ليست كل رسالة دليلًا.',
    mission: 'الأدلة مخبأة في الدردشة وفي المجموعة وفي الإشعارات. اضغطي على كل شيء يبدو لكِ مريبًا.',
    endingTitle: 'هذا هو النمط',
    endingText: 'كل دليل وحده يبدو صغيرًا. عندما نربط بينها، نرى الصورة كاملة:',
  },
};
