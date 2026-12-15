import type { QueenBLines } from '../types.ts';

/* What QueenB says on the map, in the closet and in the stages: legacy/js/content/he/queenb-lines.js. Her lines
   in the chat come with it (docs/fullstack-plan.md, phase 7) */
export const queenb: QueenBLines = {
  /* The line next to the next stage on the map, in stage order */
  mapLines: [
    'בואי נתחיל בחקירה!',
    'קדימה לממלכה שלי!',
    'מכונת הזמן מחכה לך',
    'חברה צריכה אותך',
    'עוד שלב אחד לתעודה!',
  ],
  unitFinished: 'סיימת את כל היחידה!',
  /* The first visit: say = what she says · kind = what is chosen · expression = her face · next = the button */
  onboarding: [
    { say: 'היי! אני QueenB. אני אלווה אותך לאורך כל המסע ברשת.', expression: 'joy', next: 'נעים להכיר' },
    { say: 'רוצה לבחור לי צבע? אפשר לשנות את הסטייל שלי בכל זמן!', kind: 'color' },
    { say: 'ומה אני חובשת על הראש?', kind: 'head', expression: 'think' },
    { say: 'ואביזר אחד אחרון. מה מתאים לי?', kind: 'neck' },
    { say: 'מושלם! ככה אני מוכנה לצאת איתך לדרך.', expression: 'joy', next: 'יוצאות לדרך' },
  ],
  /* What she says about an item she was dressed in, by slot */
  closet: {
    color: ['צבע חדש, אני מרגישה חדשה!', 'איזה יופי של צבע', 'מתאים לי, נכון?'],
    eyes: ['עכשיו אני רואה הכול בבירור', 'מה דעתך על המבט?'],
    lashes: ['מצמוץ!', 'ריסים חדשים!'],
    cheeks: ['אני מסמיקה', 'חמוד, נכון?'],
    head: ['איך אני נראית?', 'זה בדיוק הסגנון שלי', 'מוכנה לכל חקירה'],
    face: ['סטייל!', 'רואה הכול'],
    ear: ['מנצנץ!', 'איזה עגילים יפים'],
    neck: ['מושלם לדרך', 'גיבורה של ממש'],
    wings: ['עכשיו אני עפה יותר מהר', 'בזזזז!'],
    tips: ['המחושים שלי קולטים הכול', 'ביפ ביפ'],
    stripes: ['פסים חדשים!', 'מתאים לי'],
    shoes: ['נעליים חדשות!', 'מוכנה לרוץ'],
  },
  /* At the top of each stage's brief */
  stageOpenings: {
    1: 'בואי נחקור יחד את הטלפון. כל רמז חשוב!',
    2: 'ברוכה הבאה לממלכה שלי! עזרי לי לזהות מי שולח מה.',
    3: 'מכונת הזמן מוכנה. בואי נתפוס את סימני האזהרה בזמן!',
    4: 'חברה צריכה אותך. עיניים פתוחות!',
    5: 'עוד רגע תעודה! בואי נראה מה זכרת.',
  },
  /* At the end of a stage, by its stars. A stage without stars uses twoStars */
  stageEndings: {
    threeStars: ['וואו! זה היה מושלם', 'אני כל כך גאה בך!', 'את אלופה של זיהוי'],
    twoStars: ['עבודה טובה!', 'למדת משהו חשוב היום', 'כל שלב מחזק אותך'],
    oneStar: ['זה בסדר לטעות, ככה לומדים', 'בפעם הבאה זה יהיה עוד יותר טוב', 'נסי שוב, אני איתך'],
  },
  /* For a unit in the template */
  otherUnits: {
    stageOpenings: { 4: 'מישהו מהכיתה צריך עזרה. עיניים פתוחות!' },
  },
};
