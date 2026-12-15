import type { CreateUnitText } from '../types.ts';

/* The topics suggested on the unit creation page, and the author of a shared unit:
   legacy/js/content/he/units.js (Content.unitTopics and Content.demoTeacher) */
export const createUnit: CreateUnitText = {
  topics: [
    { label: 'בריונות ברשת', unitId: 'bully', words: /בריונ|חרם|החרמ|הצק|מציק|לעג|עלבו|קלל|פוגע/ },
    { label: 'שיתוף תמונות', unitId: 'share', words: /שיתו|תמונ|פרטיות|פרטים אישיים|מידע אישי|מיקום|סיסמ/ },
    { label: 'דימוי עצמי ופילטרים', unitId: 'feed', words: /דימוי|פילטר|פיד|השווא|לייק|אלגורית/ },
    { label: 'הונאות וקישורים חשודים' },
  ],
  demoTeacher: { name: "המחנכת של ח'2", role: 'חטיבת ביניים', grade: "ח'" },
};
