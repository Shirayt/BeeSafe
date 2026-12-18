import type { CreateUnitText } from '../types.ts';

/* The topics suggested on the unit creation page, and the author of a shared unit, in Arabic. words = the Arabic
   words in a topic the teacher writes that lead to the same ready-made unit as the Hebrew ones */
export const createUnit: CreateUnitText = {
  topics: [
    {
      label: 'التنمّر على الإنترنت',
      unitId: 'bully',
      words: /تنمّر|تنمر|متنمّر|مقاطعة|إقصاء|مضايق|يضايق|سخرية|إهانة|شتائم|شتم|إيذاء/,
    },
    {
      label: 'مشاركة الصور',
      unitId: 'share',
      words: /مشارك|صور(?!ة الذات)|خصوصي|تفاصيل شخصية|معلومات شخصية|الموقع|كلمة المرور|كلمات المرور/,
    },
    {
      label: 'صورة الذات والفلاتر',
      unitId: 'feed',
      words: /صورة الذات|فلتر|الموجز|فيد|مقارن|إعجاب|لايك|خوارزمي/,
    },
    { label: 'الاحتيال والروابط المريبة' },
  ],
  demoTeacher: { name: 'مربّية صف ثامن 2', role: 'مدرسة إعدادية', grade: 'الثامن' },
};
