import type { PhoneGenericText } from '../types.ts';

/* The texts of stage 1 for a unit in the template. The clues come from the
   unit's s1. */
export const phoneGeneric: PhoneGenericText = {
  brief: { tag: 'תיק חקירה 01' },
  /* The instructions in the brief, the mission next to the number of clues, and the title and line at the end.
     The line to remember at the end is the unit's s1.lesson, or its summary */
  otherUnits: {
    instructions: 'ראיות מסתתרות בשלוש אפליקציות בטלפון. לא כל הודעה היא ראיה.',
    mission: "ראיות מסתתרות בצ'אט, בקבוצה ובהתראות. לחצי על כל דבר שנראה לך חשוד.",
    endingTitle: 'זה הדפוס',
    endingText: 'כל ראיה לבד נראית קטנה. כשמחברים אותן, רואים את התמונה המלאה:',
  },
};
