/* מאגר היחידות: היחידות המוכנות (js/content/he/units.js) והיחידות שהמורה יצרה, בדיקת התבנית ובחירת היחידה הפעילה.
   התבנית עצמה כתובה ב־js/shared/unit-template.js */
(() => {
  'use strict';

  const { units: READY_UNITS, demoTeacher } = Content;

  /* ===== השלבים: Content.stages, עם n = מספר השלב (מ־1) ===== */
  const STAGES = Content.stages.map((stage, i) => ({ ...stage, n: i + 1 }));
  const STAGE_COUNT = STAGES.length;
  const isLastStage = (n) => n === STAGE_COUNT;
  /* השלב שאחרי שלב n, או null אחרי השלב האחרון */
  const nextStage = (n) => STAGES[n] ?? null;
  /* השלב שהתוכן שלו נמצא ב־key ביחידה ('s2'), או null */
  const stageOfKey = (key) => STAGES.find((stage) => stage.key === key) ?? null;

  /* ===== התבנית: js/shared/unit-template.js ===== */
  const { VERSION, schema: SCHEMA, migrations: MIGRATIONS } = UnitTemplate;
  const field = (path) => JsonSchema.at(SCHEMA, path);
  /* [מינימום, כמה המשחק משתמש] של רשימה */
  const range = (path) => [field(path).minItems ?? 0, field(path)['x-maxUsed']];
  const flaggedAtLeast = (flag) =>
    field('s2.messages').allOf.find((rule) => rule.contains.properties.flag.const === flag).minContains;
  /* המספרים שהמשחקים משתמשים בהם, מתוך התבנית. maxLength: action = בועה בשלב 4, pairSide = צד של קלף
     בשלב 5, skill = תיבה בתעודה */
  const LIMITS = {
    clues: range('s1.clues'),
    messages: range('s2.messages'),
    redFlags: flaggedAtLeast(true),
    safeMessages: flaggedAtLeast(false),
    warnings: range('s3.warnings'),
    tricky: range('s3.tricky'),
    helpful: range('s4.helpful'),
    harmful: range('s4.harmful'),
    pairs: range('s5.pairs'),
    captions: field('s3.story.captions').minItems,
    skills: field('s5.skills').minItems,
    maxLength: {
      action: field('s4.helpful[].text').maxLength,
      pairSide: field('s5.pairs[].situation').maxLength,
      skill: field('s5.skills[]').maxLength,
    },
  };
  const SCREENS = field('s1.clues[].screen').enum;

  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

  /* שם השדה בתבנית שהכי קרוב לשם שנכתב, אם ההבדל קטן (אות גדולה או קטנה, אות חסרה או מיותרת) */
  function closestName(name, names) {
    const distance = (a, b) => {
      const row = Array.from({ length: b.length + 1 }, (_, j) => j);
      for (let i = 1; i <= a.length; i++) {
        let diagonal = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
          const above = row[j];
          row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
          diagonal = above;
        }
      }
      return row[b.length];
    };
    let best = null,
      bestDistance = Infinity;
    for (const candidate of names) {
      const d = distance(name.toLowerCase(), candidate.toLowerCase());
      if (d < bestDistance && d <= Math.max(1, Math.floor(candidate.length / 3))) {
        best = candidate;
        bestDistance = d;
      }
    }
    return best;
  }
  /* עותק של היחידה בלי שדות שאין בתבנית. ליחידה שמגיעה מבחוץ, כמו מה ש־Claude כתב */
  function withoutUnknownFields(unit) {
    return isObject(unit) ? JsonSchema.withoutAdditional(SCHEMA, unit) : unit;
  }

  /* עותק של היחידה בגרסה הנוכחית של התבנית: מריץ לפי הסדר את צעדי ההמרה מהגרסה שלה (בלי גרסה = 1).
     יחידה מגרסה חדשה יותר, או עם גרסה לא תקינה, חוזרת כמו שהיא, ו־problems מדווח עליה.
     לא זורק שגיאה גם על יחידה שבורה: created() משדרג כל יחידה שמורה, ויחידה אחת לא יכולה לשבור את כולן */
  function upgrade(unit) {
    if (!isObject(unit)) return unit;
    let u = structuredClone(unit);
    const from = u.templateVersion ?? 1;
    if (!Number.isInteger(from) || from < 1 || from > VERSION) return u;
    for (let version = from + 1; version <= VERSION; version++) u = MIGRATIONS[version](u);
    u.templateVersion = VERSION;
    return u;
  }

  /* סוגי הבעיות ש־problems מדווח. הקוד קבוע ומיועד לקוד (create-unit.js מחליט לפיו מה המורה יכולה לתקן),
     והפונקציה כותבת מהפרמטרים הודעה לאנשים, בשפת האתר */
  const TYPE_NAMES = {
    boolean: () => I18n.t('unitProblems.types.boolean'),
    integer: () => I18n.t('unitProblems.types.integer'),
    string: () => I18n.t('unitProblems.types.string'),
    object: () => I18n.t('unitProblems.types.object'),
    array: () => I18n.t('unitProblems.types.array'),
  };
  const PROBLEM_MESSAGES = {
    'missing-unit': () => I18n.t('unitProblems.missingUnit'),
    'missing-part': () => I18n.t('unitProblems.missingPart'),
    'missing-list': () => I18n.t('unitProblems.missingList'),
    'missing-text': () => I18n.t('unitProblems.missingText'),
    'missing-value': () => I18n.t('unitProblems.missingValue'),
    'wrong-type': ({ expected }) =>
      I18n.t('unitProblems.wrongType', { type: TYPE_NAMES[expected]?.() ?? expected }),
    'too-few': ({ min, count }) => I18n.t('unitProblems.tooFew', { min, count }),
    'too-many': ({ max, count }) => I18n.t('unitProblems.tooMany', { max, count }),
    'too-few-matching': ({ min, count, what }) => I18n.t('unitProblems.tooFewMatching', { min, count, what }),
    'too-long': ({ length, max }) => I18n.t('unitProblems.tooLong', { length, max }),
    'not-allowed': ({ allowed }) => I18n.t('unitProblems.notAllowed', { allowed: allowed.join(' / ') }),
    'not-in-text': () => I18n.t('unitProblems.notInText'),
    'unknown-field': ({ suggestion }) =>
      suggestion
        ? I18n.t('unitProblems.unknownFieldLike', { suggestion })
        : I18n.t('unitProblems.unknownField'),
  };
  const PROBLEM_CODES = Object.keys(PROBLEM_MESSAGES);
  function problem(path, code, params = {}) {
    return { path, code, params, message: PROBLEM_MESSAGES[code](params) };
  }
  /* שדה שחסר, לפי הסוג שלו בתבנית */
  const missingCode = (fieldSchema) =>
    ({ object: 'missing-part', array: 'missing-list', string: 'missing-text' })[fieldSchema?.type] ??
    'missing-value';
  /* '/s2/messages/3' ← JSON Pointer של JsonSchema, למקום שבו create-unit.js מסמן את השדה: 's2.messages.3' */
  const pathOf = (pointer) =>
    pointer
      .split('/')
      .slice(1)
      .map((key) => key.replace(/~1/g, '/').replace(/~0/g, '~'))
      .join('.');
  const join = (path, key) => (path ? `${path}.${key}` : key);

  /* שגיאה של JsonSchema כבעיה ביחידה. כל מילת מפתח בתבנית מתורגמת כאן */
  function toProblem({ instancePath, keyword, params, parentSchema }) {
    const path = pathOf(instancePath);
    switch (keyword) {
      /* הסוג של השדה נלקח מהתבנית ולא מ־parentSchema, כי שדה שחובה רק לפעמים (if/then) מגיע מ־then */
      case 'required': {
        const missing = join(path, params.missingProperty);
        return problem(missing, missingCode(field(missing.replace(/\.\d+(?=\.|$)/g, '[]'))));
      }
      case 'type':
        return params.type === 'boolean' || params.type === 'integer'
          ? problem(path, 'wrong-type', { expected: params.type })
          : problem(path, missingCode(parentSchema));
      /* התבנית משתמשת ב־pattern רק כדי לומר "לא ריק" */
      case 'pattern':
        return problem(path, 'missing-text');
      case 'minItems':
        return problem(path, 'too-few', { min: params.limit, count: params.count });
      case 'maxItems':
        return problem(path, 'too-many', { max: params.limit, count: params.count });
      case 'contains':
        return problem(path, 'too-few-matching', {
          min: params.minContains,
          count: params.count,
          what: parentSchema.contains.title,
        });
      case 'maxLength':
        return problem(path, 'too-long', { max: params.limit, length: params.length });
      case 'enum':
        return problem(path, 'not-allowed', { allowed: [...params.allowedValues] });
      case 'const':
        return problem(path, 'not-allowed', { allowed: [params.allowedValue] });
      case 'x-substringOf':
        return problem(join(path, params.property), 'not-in-text', { of: params.of });
      /* שדה שאין בתבנית: המשחק לא קורא אותו, ולכן הוא כנראה שגיאת כתיב בשם של שדה */
      case 'additionalProperties': {
        const name = params.additionalProperty,
          suggestion = closestName(name, Object.keys(parentSchema.properties ?? {}));
        return problem(join(path, name), 'unknown-field', suggestion ? { suggestion } : {});
      }
      default:
        throw new Error(`units.js: no problem code for the schema keyword "${keyword}"`);
    }
  }

  /* מה חסר או שגוי ביחידה, לפי התבנית. רשימה ריקה = היחידה תקינה.
     כל בעיה היא { path, code, params, message }: path הוא מקום השדה (למשל 's2.messages.3.sign'),
     code הוא סוג הבעיה מתוך PROBLEM_CODES, params הם הפרטים (למשל { max: 40, length: 41 }),
     ו־message הוא הסבר בעברית */
  function problems(unit) {
    if (!isObject(unit)) return [problem('', 'missing-unit')];
    return JsonSchema.validate(SCHEMA, unit).map(toProblem);
  }

  /* ===== המאגר ===== */
  const READY = READY_UNITS.map(upgrade);
  /* היחידות שהמורה יצרה ושמורות בדפדפן. יחידה לא תקינה לא מופיעה, והסיבה נכתבת ב־console פעם אחת */
  const reported = new Set();
  function created() {
    const saved = Utils.readSaved('sqUnits');
    if (!Array.isArray(saved)) return [];
    return saved
      .map(upgrade)
      .filter((unit) => {
        const found = unit?.id ? problems(unit) : [problem('id', 'missing-text')];
        if (found.length && !reported.has(unit?.id)) {
          reported.add(unit?.id);
          console.warn(
            `units.js: the saved unit "${unit?.title}" is left out:`,
            found.map((p) => `${p.path}: ${p.message}`),
          );
        }
        return !found.length;
      })
      .map((unit) => ({ ...unit, mine: 1 }));
  }
  function all() {
    return [...READY, ...created()];
  }
  /* היחידות שהמפה מציגה: אלה שכתובות בשפת הממשק (I18n.lang). אם אין אף אחת, היחידות בעברית */
  function listed() {
    const units = all(),
      inLang = (lang) => units.filter((u) => u.lang === lang),
      own = inLang(I18n.lang);
    return own.length ? own : inLang(I18n.DEFAULT_LANG);
  }
  function byId(id) {
    return all().find((u) => u.id === id);
  }
  /* ===== היחידה הפעילה ===== */
  const DEFAULT_UNIT = 'stranger';
  /* היחידה שהדף הזה מציג, נקבעת פעם אחת בטעינה: היחידה שנבחרה (במפה, ב"לשחק" אחרי יצירת יחידה או
     ב"לנסות כתלמידה" בפיד). יחידה שנמחקה או שאינה תקינה כבר לא נמצאת ב־all(), ואז מציגים את stranger */
  const chosen = Utils.readProgress().cur;
  const cur = (typeof chosen === 'string' && byId(chosen)) || byId(DEFAULT_UNIT);
  const curId = () => cur.id;
  /* הדף ב־pages/student של שלב n ליחידה unit: יחידה בתבנית יכולה לקבל דף אחר (templatePages) */
  function stagePage(n, unit = cur) {
    const stage = STAGES[n - 1];
    const forTemplate =
      !unit.rich && stage.templatePages?.find((option) => !option.unit || option.unit === unit.id);
    return forTemplate ? forTemplate.page : stage.page;
  }
  /* שומר את הבחירה, שתוצג מהטעינה הבאה של הדף. מחזיר false ולא שומר כשאין יחידה כזו */
  function selectUnit(id) {
    if (!byId(id)) return false;
    const progress = Utils.readProgress();
    progress.cur = id;
    Utils.saveProgress(progress);
    return true;
  }

  /* ===== מה ששלב שומר מעבר לניקוד, לכל יחידה בנפרד: { [מזהה יחידה]: ערך } תחת המפתח ===== */
  /* המפתחות מלפני שאפשר היה להחליף יחידה. הערך שבהם שייך ל־stranger, ועובר למפתח החדש בשמירה הבאה */
  const OLD_KEYS = { sqWorlds: 'sqW', sqCase: 'sqCaseConnectionsV3' };
  function savedByUnit(key) {
    const value = Utils.readSaved(key);
    if (isObject(value)) return value;
    const old = OLD_KEYS[key] ? Utils.readSaved(OLD_KEYS[key]) : null;
    return old == null ? {} : { [DEFAULT_UNIT]: old };
  }
  function writeByUnit(key, byUnit) {
    Utils.save(key, byUnit);
    if (OLD_KEYS[key]) Utils.removeSaved(OLD_KEYS[key]);
  }
  /* מה שהשלב שמר ביחידה הפעילה, או null */
  const readForUnit = (key) => savedByUnit(key)[cur.id] ?? null;
  function saveForUnit(key, value) {
    writeByUnit(key, { ...savedByUnit(key), [cur.id]: value });
  }
  /* מוחק רק את מה שנשמר ביחידה הפעילה */
  function removeForUnit(key) {
    const byUnit = savedByUnit(key);
    delete byUnit[cur.id];
    writeByUnit(key, byUnit);
  }

  /* ===== יחידות ופוסטים שהמורה יוצרת. כרגע בדפדפן הזה; בעתיד בשרת ===== */
  /* מזהה ייחודי ליחידה חדשה. randomUUID קיים בכל דפדפן עדכני, גם בדף שנפתח מהמחשב (file://) */
  const newUnitId = () =>
    globalThis.crypto?.randomUUID?.() ?? `c${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  /* שומר יחידה חדשה ומחזיר את המזהה שלה */
  function saveUnit(unit) {
    const id = newUnitId();
    const saved = Utils.readSaved('sqUnits');
    Utils.save('sqUnits', [...(Array.isArray(saved) ? saved : []), { ...unit, id, mine: 1 }]);
    return id;
  }
  /* המצב של הפיד: תודות, שמירות והפוסטים של המורה. חלק שנשמר פגום מתחיל מחדש */
  function readFeed() {
    const saved = Utils.readSaved('sqFeed');
    return {
      thx: isObject(saved?.thx) ? saved.thx : {},
      save: isObject(saved?.save) ? saved.save : {},
      mine: Array.isArray(saved?.mine) ? saved.mine.filter(isObject) : [],
    };
  }
  const saveFeed = (feed) => Utils.save('sqFeed', feed);
  /* מפרסם יחידה בפיד אנשי החינוך */
  function publish(unit, options) {
    const feed = readFeed();
    feed.mine.unshift(feedPost(unit, options));
    saveFeed(feed);
  }
  /* פוסט של המורה בפיד אנשי החינוך, על יחידה ששיתפה */
  function feedPost(unit, { classes = 1, say = '' } = {}) {
    return {
      id: 'm' + Date.now(),
      kind: 'u',
      unit: unit.id,
      title: unit.title,
      sum: unit.summary || '',
      who: demoTeacher.name,
      role: demoTeacher.role,
      col: '#FFD95A',
      ago: I18n.t('units.feedPost.now'),
      grade: demoTeacher.grade,
      tags: [I18n.t('units.feedPost.mineTag')],
      classes,
      thx: 0,
      say,
      mine: 1,
    };
  }
  window.SQU = {
    STAGES,
    STAGE_COUNT,
    isLastStage,
    nextStage,
    stageOfKey,
    VERSION,
    LIMITS,
    SCREENS,
    PROBLEM_CODES,
    all,
    listed,
    byId,
    curId,
    cur,
    stagePage,
    selectUnit,
    readForUnit,
    saveForUnit,
    removeForUnit,
    saveUnit,
    readFeed,
    saveFeed,
    publish,
    problems,
    upgrade,
    withoutUnknownFields,
    feedPost,
  };
  /* היחידה הפעילה, כשהתוכן שלה בתבנית. null ביחידה rich, שהתוכן שלה בקובצי השלבים */
  window.UNIT = cur && !cur.rich ? cur : null;
  /* כותרת הדף בשלבים (data-unit-heading): שם היחידה הפעילה */
  document.addEventListener('DOMContentLoaded', () => {
    for (const heading of document.querySelectorAll('[data-unit-heading]'))
      heading.textContent = I18n.t('units.heading', { title: cur.title });
  });
})();
