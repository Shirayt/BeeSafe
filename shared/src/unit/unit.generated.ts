// Generated from shared/src/unit/schema.ts by npm run generate. Do not edit: a test fails when this
// file is out of date.

/**
 * כל התוכן של יחידה אחת
 */
export interface Unit {
  /**
   * גרסת התבנית. הפונקציה upgrade ממלאת אותה כשקוראים את היחידה
   */
  templateVersion: 5;
  /**
   * שם קבוע באנגלית. לא משנים אחרי שתלמידות התחילו, כי ההתקדמות נשמרת לפיו
   */
  id?: string;
  /**
   * מספר היחידה
   */
  n?: number;
  /**
   * השפה שהיחידה כתובה בה, כתג BCP 47 (למשל he). האתר ממלא אותה: היחידה המוכנה לפי הקובץ שלה, ויחידה חדשה לפי שפת הממשק של המורה
   */
  lang: string;
  /**
   * התוכן המלא כתוב בקובצי המשחקים, ובתבנית יש רק s4
   */
  rich?: boolean;
  /**
   * יחידה לדוגמה
   */
  demo?: boolean;
  /**
   * יחידה שהמורה יצרה. האתר מוסיף את זה כשהוא קורא אותה
   */
  mine?: unknown;
  /**
   * שם היחידה
   */
  title: string;
  /**
   * משפט אחד על היחידה
   */
  summary: string;
  /**
   * כישורים לתעודה, בלשון נקבה (מזהה, יודעת...)
   *
   * @minItems 4
   * @maxItems 4
   *
   * Items: כישור
   */
  skills?: string[];
  /**
   * שלב 1, חקירה בטלפון: תיק חקירה על דמות שנקלעה לבעיה
   */
  s1: {
    /**
     * כותרת תיק החקירה
     */
    case: string;
    /**
     * הסיפור: 1–2 משפטים על דמות שנקלעה לבעיה, ממי שמבקש/ת לבדוק את הטלפון
     */
    intro: string;
    /**
     * השם של בעל/ת הטלפון. בלעדיו: שם כללי
     */
    owner?: string;
    /**
     * שם הקבוצה בהודעות, כשיש ראיה או מסיח בקבוצה. בלעדיו: קבוצת הכיתה
     */
    groupName?: string;
    /**
     * הראיות שמתגלות בטלפון של הדמות
     *
     * @minItems 4
     *
     * Items: ראיה
     */
    clues: {
      /**
       * המזהה של הראיה. בלעדיו: c0, c1… לפי הסדר. אותיות אנגליות קטנות, ספרות ומקפים (street-sign). קבוע: לא משנים אותו בתרגום ולא אחרי שתלמידות התחילו, כי הלוח שנשמר מצביע עליו
       */
      id?: string;
      /**
       * שם הראיה
       */
      title: string;
      /**
       * מה רואים בטלפון
       */
      text: string;
      /**
       * למה זו ראיה
       */
      why: string;
      /**
       * איפה בטלפון: 'chat' הודעה בצ'אט פרטי עם from, 'group' הודעה בקבוצה, 'alerts' התראה ברשת המשחקים, 'social' פוסט בחשבון האינסטגרם של בעל/ת הטלפון, 'notes' שורה ביומן. בלי screen: שתי הראיות הראשונות בצ'אט, שתיים בקבוצה והשאר בהתראות
       */
      screen?: 'chat' | 'group' | 'alerts' | 'social' | 'notes';
      /**
       * מי כתב: איש הקשר בצ'אט, הכותב בקבוצה, השולח בהתראה. בלעדיו בצ'אט: שם כללי
       */
      from?: string;
      /**
       * השעה (18:40)
       */
      time?: string;
      /**
       * היום או התאריך (שני, אתמול, 28.11). בלעדיו: לפי הסדר, מהשבוע האחרון
       */
      day?: string;
      /**
       * תמונה מתוך הרשימה הסגורה (unit/pictures.ts), לפוסט או להתראה: ציור לפי שמו, או תמונה מאושרת לפי הנתיב שלה
       */
      picture?:
        | 'sunset'
        | 'pizza'
        | 'drawing'
        | 'mountains'
        | 'stars'
        | 'flowers'
        | 'bike'
        | 'cake'
        | 'notebook'
        | 'ball'
        | 'bundled/gallery/basketball.webp'
        | 'bundled/gallery/birthday.webp'
        | 'bundled/gallery/drawing.webp'
        | 'bundled/gallery/homework.webp'
        | 'bundled/gallery/moon.webp'
        | 'bundled/gallery/mountains.webp'
        | 'bundled/gallery/pizza.webp'
        | 'bundled/gallery/sunset-beach.webp'
        | 'bundled/gallery/sunset-window.webp'
        | 'family/grandpa.jpg'
        | 'family/itai-bike.jpg'
        | 'family/dad.jpg'
        | 'family/dad-itai-beach.jpg'
        | 'home/cat.jpg'
        | 'home/school-gate.jpg'
        | 'places/village-aerial.jpg'
        | 'places/village-street.jpg'
        | 'places/mountain-town.jpg'
        | 'places/alley-scooter.jpg'
        | 'stage-3/gaming-desk.jpg'
        | 'stage-3/coins-card.jpg'
        | 'stage-3/free-skins.jpg';
      /**
       * מילה או שתיים שמתארות את הראיה כשלב בדפוס, לשרשרת בסוף השלב
       */
      step?: string;
    }[];
    /**
     * מסיחים: פריטים שנראים חשודים ואינם ראיות
     *
     * @minItems 0
     *
     * Items: מסיח: פריט שנראה חשוד אבל אינו ראיה. אפשר לאסוף אותו ללוח, והוא לא מתחבר לשום ראיה
     */
    decoys?: {
      /**
       * המזהה של המסיח. בלעדיו: d0, d1… לפי הסדר. אותיות אנגליות קטנות, ספרות ומקפים (street-sign). קבוע: לא משנים אותו בתרגום ולא אחרי שתלמידות התחילו, כי הלוח שנשמר מצביע עליו
       */
      id?: string;
      /**
       * מה רואים בטלפון
       */
      text: string;
      /**
       * למה זו לא ראיה, אף שזה נראה חשוד. למורה ולמי שבודקת את התוכן
       */
      why: string;
      /**
       * איפה בטלפון: 'chat' הודעה בצ'אט פרטי עם from, 'group' הודעה בקבוצה, 'alerts' התראה ברשת המשחקים, 'social' פוסט בחשבון האינסטגרם של בעל/ת הטלפון, 'notes' שורה ביומן. בלי screen: שתי הראיות הראשונות בצ'אט, שתיים בקבוצה והשאר בהתראות
       */
      screen?: 'chat' | 'group' | 'alerts' | 'social' | 'notes';
      /**
       * מי כתב: איש הקשר בצ'אט, הכותב בקבוצה, השולח בהתראה. בלעדיו בצ'אט: שם כללי
       */
      from?: string;
      /**
       * השעה (18:40)
       */
      time?: string;
      /**
       * היום או התאריך (שני, אתמול, 28.11). בלעדיו: לפי הסדר, מהשבוע האחרון
       */
      day?: string;
      /**
       * תמונה מתוך הרשימה הסגורה (unit/pictures.ts), לפוסט או להתראה: ציור לפי שמו, או תמונה מאושרת לפי הנתיב שלה
       */
      picture?:
        | 'sunset'
        | 'pizza'
        | 'drawing'
        | 'mountains'
        | 'stars'
        | 'flowers'
        | 'bike'
        | 'cake'
        | 'notebook'
        | 'ball'
        | 'bundled/gallery/basketball.webp'
        | 'bundled/gallery/birthday.webp'
        | 'bundled/gallery/drawing.webp'
        | 'bundled/gallery/homework.webp'
        | 'bundled/gallery/moon.webp'
        | 'bundled/gallery/mountains.webp'
        | 'bundled/gallery/pizza.webp'
        | 'bundled/gallery/sunset-beach.webp'
        | 'bundled/gallery/sunset-window.webp'
        | 'family/grandpa.jpg'
        | 'family/itai-bike.jpg'
        | 'family/dad.jpg'
        | 'family/dad-itai-beach.jpg'
        | 'home/cat.jpg'
        | 'home/school-gate.jpg'
        | 'places/village-aerial.jpg'
        | 'places/village-street.jpg'
        | 'places/mountain-town.jpg'
        | 'places/alley-scooter.jpg'
        | 'stage-3/gaming-desk.jpg'
        | 'stage-3/coins-card.jpg'
        | 'stage-3/free-skins.jpg';
    }[];
    /**
     * הקשרים האמיתיים בין הראיות. כל ראיה בקשר אחד לפחות, וכל 3 קשרים שונים פותרים את התיק. בלעדיהם: הראיות מחוברות לפי הסדר, עם הסברים כלליים
     *
     * @minItems 3
     *
     * Items: קשר אמיתי בין שתי ראיות
     */
    links?: {
      /**
       * ראיה אחת: ה־id שלה ב־clues (או c0, c1… לפי הסדר). אותיות אנגליות קטנות, ספרות ומקפים (street-sign). קבוע: לא משנים אותו בתרגום ולא אחרי שתלמידות התחילו, כי הלוח שנשמר מצביע עליו
       */
      a: string;
      /**
       * הראיה השנייה. אותיות אנגליות קטנות, ספרות ומקפים (street-sign). קבוע: לא משנים אותו בתרגום ולא אחרי שתלמידות התחילו, כי הלוח שנשמר מצביע עליו
       */
      b: string;
      /**
       * ההסבר הנכון של הקשר. רק מה ששתי הראיות מראות יחד, בלי לקבוע סיבה או כוונה שלא רואים בהן ("ייתכן ש…")
       */
      answer: string;
      /**
       * ההסברים השגויים, שמוצגים יחד עם הנכון
       *
       * @minItems 2
       * @maxItems 3
       *
       * Items: הסבר שגוי, שנשמע סביר
       */
      wrong: string[];
      /**
       * שאלה מנחה של QueenB כשרק אחת משתי הראיות על הלוח. בלי לגלות איפה השנייה. בלעדיה: שאלה כללית
       */
      hint?: string;
    }[];
    /**
     * המשפט בסוף השלב. בלעדיו מופיע summary
     */
    lesson?: string;
    /**
     * רמזים של QueenB בשלב
     *
     * Items: רמז
     */
    hints?: string[];
  };
  /**
   * שלב 2, משחק הפלטפורמה: מיון הודעות לדגל אדום ולבטוחות
   */
  s2: {
    /**
     * הודעות קצרות למיון: חצי דגלים אדומים וחצי בטוחות
     *
     * @minItems 6
     */
    messages: {
      /**
       * השולח
       */
      from: string;
      /**
       * ההודעה, קצרה
       */
      text: string;
      /**
       * true = דגל אדום, false = הודעה בטוחה
       */
      flag: boolean;
      /**
       * למה זה דגל אדום, או למה ההודעה בסדר
       */
      why: string;
      /**
       * בדגל אדום: שם הסימן, עד 3 מילים. בהודעה בטוחה אין
       */
      sign?: string;
      /**
       * בדגל אדום: מילים מדויקות מתוך text שמראות את הסימן. העדשה מאירה אותן
       */
      words?: string;
      /**
       * מי באמת מאחורי החשבון
       */
      realFrom?: string;
      /**
       * true = ההודעה מופיעה רק במצב אתגר
       */
      hardOnly?: boolean;
    }[];
    /**
     * המשפט בסוף השלב
     */
    lesson?: string;
    /**
     * רמזים של QueenB בשלב
     *
     * Items: רמז
     */
    hints?: string[];
  };
  /**
   * שלב 3, מכונת הזמן: לעצור סימני אזהרה בזמן
   */
  s3: {
    /**
     * השם בראש הצ'אט הפרטי
     */
    chatName?: string;
    /**
     * שם הקבוצה
     */
    groupName?: string;
    /**
     * הודעות עם סימן אזהרה בשבוע של הדמות בטלפון. בלי screen: הראשונה בצ'אט הפרטי, השנייה בקבוצה, השאר בהתראות
     *
     * @minItems 2
     *
     * Items: הודעה עם סימן אזהרה
     */
    warnings: {
      /**
       * השולח
       */
      from?: string;
      /**
       * באיזו אפליקציה
       */
      app?: string;
      /**
       * איפה ההודעה מופיעה: 'chat' צ'אט פרטי, 'group' קבוצה, 'alerts' התראות
       */
      screen?: 'chat' | 'group' | 'alerts';
      /**
       * ההודעה
       */
      text: string;
      /**
       * שם הסימן
       */
      sign: string;
      /**
       * למה זה סימן אזהרה
       */
      why: string;
      /**
       * מה QueenB עונה או עושה במקום, בגוף ראשון ובלשון נקבה
       */
      reply: string;
    }[];
    /**
     * הודעות שנשמעות חשודות אבל הן בסדר
     *
     * @minItems 0
     *
     * Items: הודעה מטעה
     */
    tricky?: {
      /**
       * השולח
       */
      from?: string;
      /**
       * באיזו אפליקציה
       */
      app?: string;
      /**
       * איפה ההודעה מופיעה: 'chat' צ'אט פרטי, 'group' קבוצה, 'alerts' התראות
       */
      screen?: 'chat' | 'group' | 'alerts';
      /**
       * ההודעה
       */
      text: string;
      /**
       * למה היא בסדר
       */
      why: string;
    }[];
    /**
     * הסיפור של QueenB
     */
    story?: {
      /**
       * הבקשה של QueenB מהעתיד
       */
      plea?: string;
      /**
       * התודה בסוף
       */
      thanks?: string;
      /**
       * המשפט אחרי ההרצה החוזרת
       */
      afterReplay?: string;
      /**
       * הכיתובים לתמונה מהעתיד, מהגרוע לטוב
       *
       * @minItems 5
       * @maxItems 5
       *
       * Items: כיתוב
       */
      captions?: string[];
    };
    /**
     * המשפט בסוף השלב
     */
    lesson?: string;
    /**
     * רמזים של QueenB בשלב
     *
     * Items: רמז
     */
    hints?: string[];
  };
  /**
   * שלב 4, נחיל העזרה: לעזור לחבר/ה
   */
  s4: {
    /**
     * שם החבר/ה
     */
    friend: string;
    /**
     * 1–2 משפטים על מה שקרה, ובסוף "מה יעזור לו?" או "מה יעזור לה?"
     */
    scenario: string;
    /**
     * פעולות שעוזרות
     *
     * @minItems 6
     *
     * Items: פעולה
     */
    helpful: {
      /**
       * הפעולה, בשם פועל (לשאול, להקשיב). מומלץ עד 25 תווים, כדי שתיכנס בשורה אחת
       */
      text: string;
      /**
       * הסבר קצר
       */
      why: string;
    }[];
    /**
     * פעולות שלא עוזרות. ה־why אומר מה עדיף לעשות במקום
     *
     * @minItems 4
     *
     * Items: פעולה
     */
    harmful: {
      /**
       * הפעולה, בשם פועל (לשאול, להקשיב). מומלץ עד 25 תווים, כדי שתיכנס בשורה אחת
       */
      text: string;
      /**
       * הסבר קצר
       */
      why: string;
    }[];
    /**
     * המשפט בסוף השלב
     */
    lesson?: string;
    /**
     * רמזים של QueenB בשלב
     *
     * Items: רמז
     */
    hints?: string[];
  };
}
