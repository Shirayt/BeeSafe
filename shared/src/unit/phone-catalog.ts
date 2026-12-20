/**
 * The phone catalog: what a phone case (stage 1 of a unit) may contain. One file, read by the game, the validator,
 * the teacher editor and the AI prompt, so anything that is not here cannot be generated or played.
 * The plan is in docs/phone-catalog.md.
 *
 * - APPS: the phone's 12 apps. The ID never changes; the name is only today's display name, which a story may change.
 * - ITEM_TYPES: every kind of item, and the fields it has.
 * - CATEGORIES: the seven groups the teacher editor shows the apps in.
 * - PICTURES: the approved library. A case names a picture by its ID here, and never by a file.
 * - CONNECTION_RULES: how many connections a case has, and how many win it.
 */
import { deepFreeze } from '../records.ts';

/* ===== The apps ===== */

export const APP_IDS = [
  'messages',
  'instagram',
  'pixo',
  'gallery',
  'notes',
  'mail',
  'calls',
  'browser',
  'image-search',
  'screen-time',
  'calendar',
  'settings',
] as const;
export type AppId = (typeof APP_IDS)[number];

/** The groups of the teacher editor. `none`: ordinary life only (calendar, settings), which the editor does not offer */
export const CATEGORY_IDS = [
  'messages',
  'social',
  'game',
  'photos',
  'notes',
  'notifications',
  'browser',
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const ITEM_TYPE_IDS = [
  'message',
  'draft',
  'post',
  'profile',
  'comment',
  'notification',
  'photo',
  'screenshot',
  'note',
  'email',
  'call',
  'search',
  'result',
  'match',
  'usage',
  'story',
  'event',
  'setting',
] as const;
export type ItemTypeId = (typeof ITEM_TYPE_IDS)[number];

export interface AppSpec {
  /** Today's display name (Hebrew). The story may set another, and the id stays */
  name: string;
  /** The id of this app in the stage 1 code before v5, for moving the units */
  legacyId: string;
  category: CategoryId | 'none';
  /** The item types it accepts */
  types: readonly ItemTypeId[];
}

export const APPS = deepFreeze({
  messages: { name: 'הודעות', legacyId: 'msgs', category: 'messages', types: ['message', 'draft'] },
  instagram: {
    name: 'אינסטגרם',
    legacyId: 'instagram',
    category: 'social',
    types: ['post', 'profile', 'comment', 'story'],
  },
  pixo: { name: 'פיקסו', legacyId: 'pixo', category: 'game', types: ['profile', 'notification'] },
  gallery: { name: 'גלריה', legacyId: 'gallery', category: 'photos', types: ['photo', 'screenshot'] },
  notes: { name: 'פתקים', legacyId: 'notes', category: 'notes', types: ['note'] },
  mail: { name: 'דואר', legacyId: 'mail', category: 'notifications', types: ['email'] },
  calls: { name: 'שיחות', legacyId: 'calls', category: 'notifications', types: ['call'] },
  browser: { name: 'דפדפן', legacyId: 'web', category: 'browser', types: ['search', 'result'] },
  'image-search': { name: 'חיפוש תמונה', legacyId: 'search', category: 'browser', types: ['match'] },
  'screen-time': { name: 'זמן מסך', legacyId: 'time', category: 'notifications', types: ['usage'] },
  calendar: { name: 'לוח שנה', legacyId: 'calendar', category: 'none', types: ['event'] },
  settings: { name: 'הגדרות', legacyId: 'settings', category: 'none', types: ['setting'] },
} as const satisfies Record<AppId, AppSpec>);

export const isAppId = (value: unknown): value is AppId => APP_IDS.some((id) => id === value);
export const isItemTypeId = (value: unknown): value is ItemTypeId => ITEM_TYPE_IDS.some((id) => id === value);

/** The apps of a category, in the order of the phone */
export const appsOfCategory = (category: CategoryId): AppId[] =>
  APP_IDS.filter((id) => APPS[id].category === category);

/* ===== The fields of an item ===== */

/** What a field holds: `text` a string with a visible character, `count` a whole number, `id` a reference or name in English */
export type FieldKind =
  | 'text'
  | 'id'
  | 'picture'
  | 'direction'
  | 'hours'
  | 'clock'
  | 'day'
  | 'flag'
  | 'count'
  | 'color'
  | 'isoDate';

export interface FieldSpec {
  kind: FieldKind;
  /** What it is, for the editor and the AI prompt */
  description: string;
}

export const CALL_DIRECTIONS = ['incoming', 'outgoing', 'missed'] as const;
export type CallDirection = (typeof CALL_DIRECTIONS)[number];

/** Hours in a day: `usage.hours` has one number for each, the use in that hour */
export const HOURS_IN_DAY = 24;

/** Fields every item can have, besides `id`, `app`, `type` and `clue` which it always has */
export const SHARED_FIELDS = deepFreeze({
  from: { kind: 'text', description: 'מי שלח או כתב את זה, כשזה חשוב' },
  text: { kind: 'text', description: 'מה שהטלפון מציג' },
  picture: { kind: 'picture', description: 'מזהה תמונה מהספרייה המאושרת' },
  date: { kind: 'day', description: 'התאריך כמו שהטלפון כותב אותו, למשל 14.03' },
  time: { kind: 'clock', description: 'השעה, למשל 18:05' },
  detail: { kind: 'text', description: 'שורה קטנה מתחת לטקסט, כמו שהטלפון כותב אותה' },
} as const satisfies Record<string, FieldSpec>);
export type SharedFieldName = keyof typeof SHARED_FIELDS;

/** Fields only some types have */
export const OWN_FIELDS = deepFreeze({
  threadId: { kind: 'id', description: 'מזהה השיחה שההודעה שייכת לה, מתוך threads' },
  location: { kind: 'text', description: 'המקום שבו הצילום צולם' },
  sharedWith: { kind: 'text', description: 'עם מי התמונה שותפה' },
  direction: { kind: 'direction', description: 'כיוון השיחה: נכנסת, יוצאת או שלא נענתה' },
  subject: { kind: 'text', description: 'נושא המייל' },
  likes: { kind: 'text', description: 'מספר הלייקים, כמו שהפוסט מציג' },
  postId: { kind: 'id', description: 'מזהה הפוסט שהתגובה מתחתיו' },
  of: { kind: 'id', description: 'מזהה התמונה שנבדקה בחיפוש' },
  site: { kind: 'text', description: 'האתר שבו נמצאה התמונה' },
  dailyAverage: { kind: 'text', description: 'הממוצע היומי, כמו שהדוח כותב, למשל 5:20' },
  hours: {
    kind: 'hours',
    description:
      'שעות השימוש: 24 מספרים, ככל שהמספר גבוה יותר השימוש באותה שעה גדול יותר. התרשים מתאים את הגודל',
  },
  mine: { kind: 'flag', description: 'true = בעלת הטלפון כתבה את זה, או שזה הפרופיל שלה' },
  dayLabel: { kind: 'text', description: 'כותרת היום מעל ההודעה כשאין תאריך, למשל אתמול או שני' },
  unread: { kind: 'flag', description: 'true = המייל עוד לא נקרא' },
  title: { kind: 'text', description: 'כותרת הפרופיל, למשל "דני, 15"' },
  bio: { kind: 'text', description: 'תיאור הפרופיל. שורות מופרדות בשורה חדשה' },
  about: { kind: 'text', description: 'השורה "עליי" בפרופיל' },
  latest: { kind: 'text', description: 'מה שמופיע בלשונית הפוסטים של הפרופיל' },
  status: { kind: 'text', description: 'שורת המצב של החשבון' },
  daysOnApp: { kind: 'count', description: 'כמה ימים החשבון קיים' },
  friends: { kind: 'count', description: 'מספר החברים' },
  followers: { kind: 'count', description: 'מספר העוקבים' },
  following: { kind: 'count', description: 'מספר העוקבים אחריהם' },
  postCount: { kind: 'count', description: 'מספר הפוסטים של הפרופיל' },
  highlight: {
    kind: 'text',
    description: 'שם ההיילייט שהסטורי שייך לו. הסטוריז באותו שם משחקים ברצף, והכיסוי הוא הראשון',
  },
  searchable: { kind: 'flag', description: 'true = התמונה מוצעת בחיפוש לפי תמונה' },
  notebookId: { kind: 'id', description: 'מזהה המחברת שהרשומה שייכת לה, מתוך notebooks' },
  source: { kind: 'text', description: 'שם הדף שבו נמצאה התמונה' },
  headline: { kind: 'text', description: 'הכותרת שמעל תוצאת החיפוש לפי תמונה' },
  change: { kind: 'text', description: 'השינוי מהחודש שעבר, כמו שהדוח כותב' },
  nightHours: { kind: 'count', description: 'כמה מהשעות הראשונות בתרשים הן אחרי חצות' },
  mostUsed: { kind: 'text', description: 'האפליקציה הכי בשימוש, כמו שהדוח כותב' },
  isoDate: { kind: 'isoDate', description: 'התאריך המלא של האירוע, למשל 2026-12-03' },
  color: { kind: 'color', description: 'צבע הנקודה של האירוע, כמו #3FC0B2' },
  section: { kind: 'text', description: 'שם הקבוצה בהגדרות שהשורה שייכת לה' },
  initial: { kind: 'text', description: 'האותיות בעיגול של ההתראה כשאין תמונה, למשל ד' },
  isOn: { kind: 'flag', description: 'true = מתג דלוק. בלי השדה השורה מציגה חץ' },
} as const satisfies Record<string, FieldSpec>);
export type OwnFieldName = keyof typeof OWN_FIELDS;

export interface ItemTypeSpec {
  /** The shared fields it must have */
  required: readonly SharedFieldName[];
  /** The shared fields it may have, besides the required ones */
  optional: readonly SharedFieldName[];
  /** Fields of its own it must have */
  ownRequired: readonly OwnFieldName[];
  /** Fields of its own it may have */
  ownOptional: readonly OwnFieldName[];
  /** false = ordinary life only: it is shown and never collected, so it cannot be a clue */
  collectible: boolean;
  description: string;
}

export const ITEM_TYPES = deepFreeze({
  message: {
    required: ['text'],
    optional: ['from', 'picture', 'date', 'time', 'detail'],
    ownRequired: ['threadId'],
    ownOptional: ['mine', 'dayLabel'],
    collectible: true,
    description: 'הודעה בשיחה פרטית או בקבוצה. בשיחה פרטית from הוא האדם שהשיחה איתו, ובקבוצה חובה',
  },
  draft: {
    required: ['text'],
    optional: ['date', 'time'],
    ownRequired: ['threadId'],
    ownOptional: [],
    collectible: true,
    description: 'הודעה שנכתבה ולא נשלחה, בתיבת הכתיבה של שיחה',
  },
  post: {
    required: [],
    optional: ['from', 'text', 'picture', 'date', 'time', 'detail'],
    ownRequired: [],
    ownOptional: ['likes'],
    collectible: true,
    description: 'פוסט עם טקסט, תמונה או שניהם',
  },
  profile: {
    required: ['from'],
    optional: ['text', 'picture', 'date', 'detail'],
    ownRequired: [],
    ownOptional: [
      'title',
      'bio',
      'about',
      'latest',
      'status',
      'daysOnApp',
      'friends',
      'followers',
      'following',
      'postCount',
      'mine',
    ],
    collectible: true,
    description: 'פרופיל: שם החשבון בשדה from. הצבירה (clue) היא של תמונת הפרופיל',
  },
  comment: {
    required: ['from', 'text'],
    optional: ['date', 'time'],
    ownRequired: ['postId'],
    ownOptional: [],
    collectible: true,
    description: 'תגובה מתחת לפוסט. היא פריט משלה, ולכן אפשר לאסוף אותה',
  },
  notification: {
    required: ['text'],
    optional: ['from', 'picture', 'date', 'time', 'detail'],
    ownRequired: [],
    ownOptional: ['initial'],
    collectible: true,
    description: 'התראה: מתנה, התראת משחק',
  },
  photo: {
    required: ['picture'],
    optional: ['text', 'date', 'time'],
    ownRequired: [],
    ownOptional: ['location', 'sharedWith', 'searchable'],
    collectible: true,
    description: 'תמונה בגלריה',
  },
  screenshot: {
    required: ['picture'],
    optional: ['text', 'date', 'time'],
    ownRequired: [],
    ownOptional: ['location', 'sharedWith', 'searchable'],
    collectible: true,
    description: 'צילום מסך בגלריה',
  },
  note: {
    required: ['text'],
    optional: ['date', 'time'],
    ownRequired: [],
    ownOptional: ['notebookId'],
    collectible: true,
    description: 'רשומה במחברת של הפתקים',
  },
  email: {
    required: ['from', 'text'],
    optional: ['picture', 'date', 'time'],
    ownRequired: ['subject'],
    ownOptional: ['unread'],
    collectible: true,
    description: 'מייל בדואר. הפסקאות מופרדות בשורה חדשה',
  },
  call: {
    required: ['from'],
    optional: ['text', 'date', 'time'],
    ownRequired: ['direction'],
    ownOptional: ['threadId'],
    collectible: true,
    description: 'שיחה בהיסטוריית השיחות. from הוא הצד השני, ו־threadId הוא השיחה שלו בהודעות (לתמונה)',
  },
  search: {
    required: ['text'],
    optional: ['date', 'time'],
    ownRequired: [],
    ownOptional: [],
    collectible: true,
    description: 'חיפוש בהיסטוריית הדפדפן',
  },
  result: {
    required: ['text'],
    optional: ['from', 'picture', 'date', 'time'],
    ownRequired: [],
    ownOptional: [],
    collectible: true,
    description: 'תוצאה שהדפדפן הראה: הדף האמיתי, למשל מול הודעה חשודה',
  },
  match: {
    required: ['text'],
    optional: ['picture'],
    ownRequired: ['of', 'site'],
    ownOptional: ['source', 'headline'],
    collectible: true,
    description: 'תוצאת חיפוש לפי תמונה. of הוא מזהה התמונה או הפרופיל שנבדקו',
  },
  usage: {
    required: [],
    optional: ['text'],
    ownRequired: ['dailyAverage', 'hours'],
    ownOptional: ['change', 'nightHours', 'mostUsed'],
    collectible: true,
    description: 'דוח זמן מסך',
  },
  story: {
    required: ['picture'],
    optional: ['text', 'date', 'detail'],
    ownRequired: ['highlight'],
    ownOptional: [],
    collectible: true,
    description: 'סטורי בהיילייט באינסטגרם. text הוא הכיתוב',
  },
  event: {
    required: ['text'],
    optional: ['time'],
    ownRequired: ['isoDate'],
    ownOptional: ['color'],
    collectible: false,
    description: 'אירוע בלוח השנה. חיי יום־יום בלבד',
  },
  setting: {
    required: ['text'],
    optional: ['detail'],
    ownRequired: ['section'],
    ownOptional: ['isOn'],
    collectible: false,
    description: 'שורה בהגדרות. חיי יום־יום בלבד',
  },
} as const satisfies Record<ItemTypeId, ItemTypeSpec>);

/** Every field name an item may have, whatever its type */
export const ITEM_FIELD_NAMES: readonly string[] = [
  'id',
  'app',
  'type',
  'clue',
  ...Object.keys(SHARED_FIELDS),
  ...Object.keys(OWN_FIELDS),
];

/** The fields an item of this type may have, besides `id`, `app`, `type` and `clue` */
export function fieldsOfType(type: ItemTypeId): { required: string[]; optional: string[] } {
  const spec: ItemTypeSpec = ITEM_TYPES[type];
  return {
    required: [...spec.required, ...spec.ownRequired],
    optional: [...spec.optional, ...spec.ownOptional],
  };
}

/** The app an item type lives in, for a type that has one app only; `profile` is in two */
export const appsOfType = (type: ItemTypeId): AppId[] =>
  APP_IDS.filter((id) => (APPS[id].types as readonly ItemTypeId[]).includes(type));

/* ===== Threads ===== */

export const THREAD_KINDS = ['private', 'group'] as const;
export type ThreadKind = (typeof THREAD_KINDS)[number];

/* ===== Connections ===== */

export const CONNECTION_RULES = deepFreeze({
  /** How many connections a case has: at least, and at most */
  connections: { min: 4, max: 6 },
  /** How many right connections win the case */
  neededToWin: 3,
  /** Each connection: one right explanation and this many wrong ones */
  wrongExplanations: 3,
  /** How many apps should hold clues. Advice, not a rule: a case outside it is still playable */
  appsWithClues: { min: 3, max: 4 },
} as const);

/* ===== Pictures ===== */

export type PictureKind = 'drawing' | 'photo';

export interface PictureSpec {
  kind: PictureKind;
  /** Where the game finds it: the name of a drawing, a file bundled with the game, or a path in the phone-images bucket */
  source: string;
  /** What a screen reader says (English; the game translates it) */
  alt: string;
}

/**
 * The library the AI and the teacher choose from. Keys never change, because saved units point at them. A new
 * picture is added here, after someone approves it (an open question in docs/phone-catalog.md)
 */
export const PICTURES = deepFreeze({
  /* Drawings of the gallery and the posts */
  sunset: { kind: 'drawing', source: 'sunset', alt: 'A drawing of a sunset' },
  'pizza-drawing': { kind: 'drawing', source: 'pizza', alt: 'A drawing of a pizza' },
  'painting-drawing': { kind: 'drawing', source: 'drawing', alt: 'A colourful painting' },
  'mountains-drawing': { kind: 'drawing', source: 'mountains', alt: 'A drawing of mountains' },
  stars: { kind: 'drawing', source: 'stars', alt: 'A drawing of stars in the night sky' },
  flowers: { kind: 'drawing', source: 'flowers', alt: 'A drawing of flowers' },
  bike: { kind: 'drawing', source: 'bike', alt: 'A drawing of a bicycle' },
  cake: { kind: 'drawing', source: 'cake', alt: 'A drawing of a cake' },
  notebook: { kind: 'drawing', source: 'notebook', alt: 'A drawing of a notebook' },
  ball: { kind: 'drawing', source: 'ball', alt: 'A drawing of a ball' },
  /* Photos that come with the game */
  'school-uniform': {
    kind: 'photo',
    source: 'bundled/noa-profile.webp',
    alt: 'A smiling girl in a school uniform, with the school crest on her sweater',
  },
  basketball: {
    kind: 'photo',
    source: 'bundled/gallery/basketball.webp',
    alt: 'A basketball on an asphalt court, with a hoop behind',
  },
  'birthday-cake': {
    kind: 'photo',
    source: 'bundled/gallery/birthday.webp',
    alt: 'A birthday cake with candles',
  },
  'drawing-sunset-sea': {
    kind: 'photo',
    source: 'bundled/gallery/drawing.webp',
    alt: 'A painting of a sunset over the sea, in a drawing book',
  },
  homework: {
    kind: 'photo',
    source: 'bundled/gallery/homework.webp',
    alt: 'A hand writing exercises in a squared notebook',
  },
  moon: { kind: 'photo', source: 'bundled/gallery/moon.webp', alt: 'A thin moon in a dark sky above trees' },
  'mountains-view': {
    kind: 'photo',
    source: 'bundled/gallery/mountains.webp',
    alt: 'A view of forested mountains from a lookout',
  },
  pizza: { kind: 'photo', source: 'bundled/gallery/pizza.webp', alt: 'A whole pizza in a cardboard box' },
  'sunset-beach': {
    kind: 'photo',
    source: 'bundled/gallery/sunset-beach.webp',
    alt: 'A sunset over the sea, the sun touching the water',
  },
  'sunset-window': {
    kind: 'photo',
    source: 'bundled/gallery/sunset-window.webp',
    alt: 'An orange sunset through a window, above rooftops',
  },
  /* Photos in the phone-images bucket */
  grandpa: { kind: 'photo', source: 'family/grandpa.jpg', alt: 'A grandfather watering plants in a garden' },
  'boy-bike': { kind: 'photo', source: 'family/itai-bike.jpg', alt: 'A child in a helmet riding a bicycle' },
  'dad-picnic': { kind: 'photo', source: 'family/dad.jpg', alt: 'A father preparing a picnic under a tree' },
  'beach-sandcastle': {
    kind: 'photo',
    source: 'family/dad-itai-beach.jpg',
    alt: 'A father and a child building a sandcastle on a beach',
  },
  cat: { kind: 'photo', source: 'home/cat.jpg', alt: 'A ginger cat asleep on a bed' },
  'school-gate': {
    kind: 'photo',
    source: 'home/school-gate.jpg',
    alt: 'A school gate with the school name on a sign',
  },
  'window-street-sign': {
    kind: 'photo',
    source: 'home/window-street-sign.jpg',
    alt: 'A view from a window: a street sign and a house number',
  },
  'village-aerial': {
    kind: 'photo',
    source: 'places/village-aerial.jpg',
    alt: 'A village with red roofs, seen from above',
  },
  'village-street': {
    kind: 'photo',
    source: 'places/village-street.jpg',
    alt: 'A quiet street with low houses',
  },
  'mountain-town': {
    kind: 'photo',
    source: 'places/mountain-town.jpg',
    alt: 'The main street of a small town, with a snowy mountain behind',
  },
  'alley-scooter': {
    kind: 'photo',
    source: 'places/alley-scooter.jpg',
    alt: 'A colourful alley with a scooter',
  },
  'gamer-profile': {
    kind: 'photo',
    source: 'stage-3/star-gamer12-profile.jpg',
    alt: 'A smiling teenager on a blue background',
  },
  'gamer-headset': {
    kind: 'photo',
    source: 'stage-3/star-gamer12-headset.jpg',
    alt: 'A smiling teenager wearing a gaming headset',
  },
  'gamer-headset-close': {
    kind: 'photo',
    source: 'stage-3/star-gamer12-headset-close.jpg',
    alt: 'A close view of a smiling teenager wearing a gaming headset',
  },
  'reverse-search': {
    kind: 'photo',
    source: 'stage-3/reverse-image-search.jpg',
    alt: 'An image search: the same photo in an advertisement of a headset company',
  },
  'gaming-desk': {
    kind: 'photo',
    source: 'stage-3/gaming-desk.jpg',
    alt: 'A gaming desk with a screen, a keyboard and a headset',
  },
  'coins-card': {
    kind: 'photo',
    source: 'stage-3/coins-card.jpg',
    alt: 'A gift card for 1,000 game coins',
  },
  'free-skins': {
    kind: 'photo',
    source: 'stage-3/free-skins.jpg',
    alt: 'A link preview: free skins',
  },
  'adult-hands': {
    kind: 'photo',
    source: 'stage-3/adult-hands-keyboard.jpg',
    alt: "An adult's hands on a keyboard",
  },
  'gamer-package': {
    kind: 'photo',
    source: 'stage-3/package-from-star-gamer12.jpg',
    alt: 'A parcel from the post office, the sender is star_gamer12',
  },
} as const satisfies Record<string, PictureSpec>);

export type PictureId = keyof typeof PICTURES;
export const PICTURE_IDS = Object.keys(PICTURES) as PictureId[];
export const isPictureId = (value: unknown): value is PictureId =>
  typeof value === 'string' && Object.hasOwn(PICTURES, value);
