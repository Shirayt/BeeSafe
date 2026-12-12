{
  const { $, esc, connectClaude, throwConfetti } = Utils;
  const { unitTopics: TOPICS } = Content;
  const { schema: SCHEMA } = UnitTemplate;
  /* כמה פריטים מבקשים מ־Claude ברשימה, לפי התבנית */
  const recommended = (path) => JsonSchema.at(SCHEMA, path)['x-recommended'];
  const sampleFor = (topic) => {
    const match = TOPICS.find((t) => t.words?.test(topic));
    return match && SQU.byId(match.unitId);
  };
  const AGES = [
    ['ד-ו', 'כיתות ד–ו'],
    ['ז-ט', 'כיתות ז–ט'],
    ['י-יב', 'כיתות י–יב'],
  ];
  /* ===== מנוע ===== */
  let age = 'ז-ט',
    U = null,
    approved = new Set(),
    AI = null,
    usedAI = false;
  connectClaude('sample').then((ai) => {
    if (!ai) return;
    AI = ai;
    suggestions();
  });
  function steps(n) {
    $('#steps').innerHTML = ['פרטים', 'יצירה ובדיקה', 'הקצאה']
      .map(
        (t, i) =>
          `<span class="step ${i + 1 < n ? 'ok' : i + 1 === n ? 'on' : ''}"><i>${i + 1 < n ? '✓' : i + 1}</i>${t}</span>`,
      )
      .join('');
  }
  function view(n) {
    document.querySelectorAll('.view').forEach((v, i) => v.classList.toggle('on', i === n - 1));
    steps(Math.min(n, 3));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function tlist(state) {
    $('#tlist').innerHTML = STAGE_VIEWS.map(
      (t, i) =>
        `<div class="tp ${state[i] || ''}"><span class="n" style="background:${t.color}">${t.n}</span><span><b>${t.name}</b><small>${t.goal}${state[i] === 'work' ? ' · ' + t.work(t.key) : ''}</small></span><span class="st">${state[i] === 'ok' ? 'מוכן' : state[i] === 'work' ? 'בעבודה...' : ''}</span></div>`,
    ).join('');
  }

  /* הבקשה מ־Claude. השדות, מה כותבים בכל אחד, כמה, ומבנה ה־JSON נבנים מהתבנית (js/shared/unit-template.js).
     לא מבקשים שדות שהאתר ממלא (readOnly) ושדות שיש להם טקסט כללי (x-askClaude: false).
     התוצאה נבדקת ב־SQU.problems */
  const askClaude = (schema) => !schema.readOnly && schema['x-askClaude'] !== false;
  function fieldGuide() {
    return JsonSchema.fields(SCHEMA, askClaude)
      .filter(({ path, schema }) => !path.endsWith('[]') || schema.maxLength !== undefined)
      .map(({ path, schema }) => {
        const notes = [
          schema['x-recommended'] !== undefined && `כתבי ${schema['x-recommended']}`,
          schema.maxLength !== undefined && `עד ${schema.maxLength} תווים`,
          schema.enum && `אחד מ: ${schema.enum.join(', ')}`,
        ].filter(Boolean);
        return `${path}: ${schema.description ?? ''}${notes.length ? ` (${notes.join(', ')})` : ''}`;
      })
      .join('\n');
  }
  function prompt(topic, keys) {
    return `את כותבת תוכן לאפליקציית למידה משחקית בעברית על מוגנות ברשת, עבור תלמידים בכיתות ${age}.
נושא היחידה: "${topic}".${keys ? `\nמסרים שהמורה ביקשה להדגיש: ${keys}` : ''}
כללים: עברית פשוטה וטבעית לגיל. כל טקסט קצר וברור. תוכן בטוח ומתאים לגיל: בלי תוכן מיני או רומנטי, בלי אלימות גרפית, בלי פגיעה עצמית, בלי שמות מותגים או אנשים אמיתיים. דמויות בשמות עבריים פשוטים. המסר תמיד: לא אשמים, מותר ורצוי לספר למבוגר. התלמידה במשחק מדברת בלשון נקבה.
היחידה בנויה מ־${STAGE_VIEWS.length} שלבים קבועים. אלה השדות, ומה כותבים בכל אחד ([] = כל פריט ברשימה):
${fieldGuide()}
החזירי JSON בלבד, בלי טקסט נוסף, במבנה הזה בדיוק:
${JSON.stringify(JsonSchema.example(SCHEMA, askClaude))}`;
  }

  async function generate(e) {
    e.preventDefault();
    const topic = $('#topic').value.trim(),
      keys = $('#keys').value.trim();
    if (!topic) {
      $('#eTopic').textContent = 'צריך נושא כדי ליצור יחידה';
      $('#topic').focus();
      return;
    }
    $('#eTopic').textContent = '';
    $('#gen').disabled = true;
    steps(2);
    const st = STAGE_VIEWS.map((_, i) => (i === 0 ? 'work' : ''));
    tlist(st);
    if (innerWidth < 920) $('#tpls').scrollIntoView({ behavior: 'smooth', block: 'start' });
    let k = 0,
      stop = false;
    const tick = setInterval(
      () => {
        if (stop) return;
        if (k < STAGE_VIEWS.length - 1) {
          st[k] = 'ok';
          k++;
          st[k] = 'work';
          tlist(st);
        }
      },
      AI ? 2600 : 700,
    );
    AI ??= await connectClaude('sample', 3000);
    let res = null,
      toFix = [];
    usedAI = false;
    if (AI) {
      $('#genmsg').textContent = 'Claude כותב את התוכן...';
      try {
        /* מה ש־Claude כתב הוא קלט מבחוץ. הוא כתב בגרסה הנוכחית של התבנית, כי זו מה שביקשנו.
           שומרים רק את השדות שיש בתבנית, ואז בודקים */
        const written = await AI.json(prompt(topic, keys), { modelTier: 'default' }),
          isUnit = written !== null && typeof written === 'object' && !Array.isArray(written),
          r = SQU.withoutUnknownFields(
            SQU.upgrade(isUnit ? { ...written, templateVersion: SQU.VERSION } : written),
          ),
          found = SQU.problems(r);
        if (teacherCanFix(r, found)) {
          res = r;
          usedAI = true;
          toFix = found;
        } else console.warn('Claude wrote a unit that does not fit the template:', found.map(problemLine));
      } catch (error) {
        console.warn('Claude could not write the unit:', error);
        if (error?.code === 'not_granted') AI = null;
      }
    }
    if (!res) {
      const sample = sampleFor(topic);
      if (!sample) {
        stop = true;
        clearInterval(tick);
        noUnit();
        return;
      }
      await new Promise((r) => setTimeout(r, 3600));
      res = structuredClone(sample);
      /* עותק של המורה, לא היחידה לדוגמה עצמה */
      ['id', 'n', 'demo'].forEach((key) => delete res[key]);
    }
    stop = true;
    clearInterval(tick);
    tlist(STAGE_VIEWS.map(() => 'ok'));
    $('#genmsg').textContent = 'היחידה מוכנה לבדיקה';
    await new Promise((r) => setTimeout(r, 700));
    U = res;
    approved = new Set();
    review(topic, toFix);
    $('#gen').disabled = false;
    $('#genmsg').textContent = '';
    view(2);
  }
  /* אין AI ואין יחידה מוכנה בנושא: חוזרים לטופס ואומרים מה כן אפשר */
  function noUnit() {
    const ready = TOPICS.filter((t) => t.unitId).map((t) => t.label);
    $('#eTopic').textContent =
      `${AI ? 'היצירה לא הצליחה. אפשר לנסות שוב, או לבחור' : 'אין כאן חיבור ל-AI. אפשר לבחור'} נושא שיש לו יחידה מוכנה: ${ready.join(', ')}.`;
    $('#genmsg').textContent = '';
    $('#gen').disabled = false;
    tlist([]);
    steps(1);
    $('#topic').focus();
  }
  const problemLine = (p) => `${p.path}: ${p.message}`;
  /* בעיות שהמורה יכולה לתקן בעצמה בעמוד הבדיקה: טקסט שחסר, ארוך מדי, או מילים מסומנות שלא מופיעות בהודעה,
     בשדה שמוצג שם לעריכה. יחידה של Claude עם בעיות כאלה בלבד נשמרת, והשדות מסומנים לתיקון.
     כל בעיה אחרת (רשימה חסרה, מעט מדי פריטים) המורה לא יכולה לתקן, ואז מוצגת יחידה מוכנה */
  const FIXABLE = new Set(['missing-text', 'too-long', 'not-in-text']);
  function teacherCanFix(unit, found) {
    const inObject = (path) => {
      const container = containerOf(unit, path);
      return typeof container === 'object' && container !== null;
    };
    if (!found.every((p) => FIXABLE.has(p.code) && inObject(p.path))) return false;
    const shown = editablePaths(unit);
    return found.every((p) => shown.has(p.path));
  }
  /* השדות שעמוד הבדיקה מציג לעריכה: בדיוק אלה שיש להם data-p ב־HTML שלו */
  function editablePaths(unit) {
    return new Set(
      [
        ...stageSections(unit)
          .join('')
          .matchAll(/data-p="([^"]+)"/g),
      ].map((m) => m[1]),
    );
  }
  /* טקסט שהמורה יכולה לערוך. path = המקום שלו ביחידה, למשל s2.messages.3.text. שדה ריק מראה את label */
  function E(path, val, tag = 'span', label = '') {
    return `<${tag} class="ed" contenteditable="true" data-p="${path}" data-ph="${esc(label)}">${esc(val ?? '')}</${tag}>`;
  }
  const field = (label, path, val, tag) => `<span class="lbl">${label}</span> ${E(path, val, tag, label)}`;
  /* מי שלח ובאיזו אפליקציה, בשלב 3. לא חובה: בלי שולח מופיע השולח הכללי */
  const sender = (path, m) =>
    `${E(`${path}.from`, m.from, 'span', 'שולח · לא חובה')} · ${E(`${path}.app`, m.app, 'span', 'אפליקציה · לא חובה')}: `;
  /* הודעה במשחק המיון (sort), שהחלק שלו ביחידה ב־key. נבנית מחדש כשהמורה הופכת אותה לדגל אדום או לבטוחה,
     כי בדגל אדום יש גם סימן */
  const messageHtml = (key) => (m, i) => {
    const p = `${key}.messages.${i}`;
    return `<div class="it"><b>${E(`${p}.from`, m.from, 'span', 'שולח')}<button type="button" class="flag ${m.flag ? 'r' : 'g'}" data-flag="${p}">${m.flag ? 'דגל אדום' : 'סבבה'}</button></b>${E(`${p}.text`, m.text)}${m.flag ? `<small>${field('הסימן:', `${p}.sign`, m.sign)} · ${field('מילים מסומנות:', `${p}.words`, m.words)}</small>` : ''}<small>${E(`${p}.why`, m.why)}</small></div>`;
  };
  /* מה העמוד מציג לכל משחק, לפי gameId ברשימת השלבים (Content.stages). key = איפה החלק של המשחק ביחידה
     ('s1'), part = החלק עצמו. color = צבע המספר · work = מה Claude עושה בזמן היצירה ·
     count = כמה יש בחלק, בכותרת שלו בעמוד הבדיקה · review = ה־HTML של החלק בעמוד הבדיקה: כל הטקסטים
     שהתלמידות יראו, לעריכה. פונקציות טהורות, בלי DOM */
  const GAME_VIEWS = {
    evidence: {
      color: '#ECE6FF',
      work: (key) => `כותבת תיק חקירה ומחביאה ${recommended(`${key}.clues`)} ראיות`,
      count: (part) => `${part.clues.length} ראיות`,
      review: (part, key) =>
        `<p>${E(`${key}.case`, part.case, 'b')}<br>${E(`${key}.intro`, part.intro)}</p><div class="items">${part.clues.map((c, i) => `<div class="it">${E(`${key}.clues.${i}.title`, c.title, 'b')}${E(`${key}.clues.${i}.text`, c.text)}<small>${E(`${key}.clues.${i}.why`, c.why)}</small><small>${field('בשרשרת בסוף:', `${key}.clues.${i}.step`, c.step)}</small></div>`).join('')}</div>`,
    },
    sort: {
      color: '#CFF5EE',
      work: (key) => `מכינה ${recommended(`${key}.messages`)} הודעות למיון, עם סימני האזהרה`,
      count: (part) => `${part.messages.length} הודעות`,
      review: (part, key) => `<div class="items">${part.messages.map(messageHtml(key)).join('')}</div>`,
    },
    'time-machine': {
      color: '#CFF5EE',
      work: (key) =>
        `כותבת ${recommended(`${key}.warnings`)} סימני אזהרה ו־${recommended(`${key}.tricky`)} הודעות מטעות`,
      count: (part) => `${part.warnings.length} סימני אזהרה`,
      review: (part, key) =>
        `<p>${field("שם הצ'אט:", `${key}.chatName`, part.chatName)} · ${field('שם הקבוצה:', `${key}.groupName`, part.groupName)}</p><div class="items">${part.warnings.map((w, i) => `<div class="it"><b><span class="flag r">סימן אזהרה</span> ${E(`${key}.warnings.${i}.sign`, w.sign)}</b>${sender(`${key}.warnings.${i}`, w)}${E(`${key}.warnings.${i}.text`, w.text)}<small>${field('QueenB עונה:', `${key}.warnings.${i}.reply`, w.reply)}</small><small>${E(`${key}.warnings.${i}.why`, w.why)}</small></div>`).join('')}${(part.tricky ?? []).map((t, i) => `<div class="it"><b><span class="flag g">נשמע חשוד, אבל בסדר</span></b>${sender(`${key}.tricky.${i}`, t)}${E(`${key}.tricky.${i}.text`, t.text)}<small>${E(`${key}.tricky.${i}.why`, t.why)}</small></div>`).join('')}</div>`,
    },
    swarm: {
      color: '#FFF3C4',
      work: (key) =>
        `כותבת ${recommended(`${key}.helpful`)} דרכים לעזור ו־${recommended(`${key}.harmful`)} שלא עוזרות`,
      count: (part) => `${part.helpful.length + part.harmful.length} פעולות`,
      review: (part, key) => {
        const action = (kind, label) => (a, i) =>
          `<div class="it"><b><span class="flag ${kind === 'helpful' ? 'g' : 'r'}">${label}</span> ${E(`${key}.${kind}.${i}.text`, a.text)}</b><small>${E(`${key}.${kind}.${i}.why`, a.why)}</small></div>`;
        return `<p>${field('החבר/ה:', `${key}.friend`, part.friend, 'b')}<br>${E(`${key}.scenario`, part.scenario)}</p><div class="items">${part.helpful.map(action('helpful', 'עוזר')).join('')}${part.harmful.map(action('harmful', 'לא עוזר')).join('')}</div>`;
      },
    },
    memory: {
      color: '#E7D6FF',
      work: (key) => `מזווגת ${recommended(`${key}.pairs`)} מצבים ותגובות`,
      count: (part) => `${part.pairs.length} זוגות`,
      review: (part, key) =>
        `<div class="pairs">${part.pairs.map((p, i) => `<div class="s">${E(`${key}.pairs.${i}.situation`, p.situation)}</div><div class="r">${E(`${key}.pairs.${i}.response`, p.response)}</div>`).join('')}</div>${
          part.skills
            ? `<p>${field('על התעודה:', `${key}.skills.0`, part.skills[0])}${part.skills
                .slice(1)
                .map((skill, i) => ` · ${E(`${key}.skills.${i + 1}`, skill)}`)
                .join('')}</p>`
            : ''
        }`,
    },
  };
  /* השלבים, לפי הסדר, כל אחד עם מה שהעמוד מציג למשחק שלו */
  const STAGE_VIEWS = SQU.STAGES.map((stage) => {
    const view = GAME_VIEWS[stage.gameId];
    if (!view) throw new Error(`create-unit.js: no GAME_VIEWS entry for the game "${stage.gameId}"`);
    return { ...stage, ...view };
  });
  /* ה־HTML של כל השלבים בעמוד הבדיקה, לפי הסדר */
  function stageSections(unit) {
    return STAGE_VIEWS.map((t) => t.review(unit[t.key], t.key));
  }
  /* כל הטקסטים שהתלמידות יראו, כדי שהמורה תעבור על כולם לפני ההקצאה.
     toFix: בעיות ביחידה של Claude שהמורה צריכה לתקן (ראו teacherCanFix) */
  function review(topic, toFix = []) {
    $('#srcLbl').innerHTML = usedAI
      ? `נוצר ע"י AI · נושא: ${esc(topic)}`
      : `<span class="demo">יחידה מוכנה מראש</span> ${AI ? 'היצירה ב-AI לא הצליחה' : 'אין כאן חיבור ל-AI'}, לכן מוצגת היחידה המוכנה שהכי קרובה לנושא: ${esc(topic)}`;
    $('#rTitle').textContent = U.title;
    $('#rSum').textContent = U.summary;
    const b = stageSections(U);
    $('#review').innerHTML = STAGE_VIEWS.map(
      (t, i) =>
        `<details class="card rv" ${i === 0 ? 'open' : ''} data-i="${i}"><summary><span class="n" style="background:${t.color}">${t.n}</span><span><b>${t.goal} · ${t.name}</b><small>${t.count(U[t.key])}</small></span><span class="chev">‹</span></summary><div class="body">${b[i]}<button type="button" class="btn alt ok-btn" data-ok="${i}" aria-pressed="false">אישרתי את השלב</button></div></details>`,
    ).join('');
    $('#eReview').textContent = '';
    markProblems(toFix);
    if (toFix.length)
      $('#eReview').textContent =
        `${toFix.length === 1 ? 'שדה אחד מסומן' : `${toFix.length} שדות מסומנים`} לתיקון לפני ההקצאה.`;
    appr();
  }
  /* השדות עם בעיה מסומנים (aria-invalid, וההסבר ב־title) עד שהמורה מתקנת אותם */
  let marked = new Set();
  function markProblems(found) {
    const messages = new Map(found.map((p) => [p.path, p.message]));
    marked = new Set([...messages.keys()].filter((path) => document.querySelector(`[data-p="${path}"]`)));
    document.querySelectorAll('[data-p]').forEach((el) => {
      if (marked.has(el.dataset.p)) {
        el.setAttribute('aria-invalid', 'true');
        el.title = messages.get(el.dataset.p);
      } else {
        el.removeAttribute('aria-invalid');
        el.removeAttribute('title');
      }
    });
  }
  /* אחרי שינוי: שדה מסומן שתוקן מאבד את הסימון. שדות חדשים לא מסומנים בזמן ההקלדה, רק בבדיקה שלפני ההקצאה */
  function refreshMarks() {
    if (marked.size) markProblems(SQU.problems(U).filter((p) => marked.has(p.path)));
  }
  /* שדה שהתרוקן נמחק מהיחידה: שדה חובה ריק יופיע בבדיקה, ושדה רשות ריק מקבל את הטקסט הכללי */
  /* האובייקט או הרשימה שמחזיקים את השדה. path = 's2.messages.3.text' מחזיר את U.s2.messages[3] */
  function containerOf(unit, path) {
    return path
      .split('.')
      .slice(0, -1)
      .reduce((o, key) => o?.[key], unit);
  }
  function setPath(path, value) {
    const container = containerOf(U, path),
      key = path.split('.').pop();
    if (value) container[key] = value;
    else delete container[key];
  }
  /* לפני ההקצאה: מה חסר ביחידה. פותחים את השלב של השדה הראשון שחסר ומעבירים אליו את הסמן.
     למורה: באיזה שלב ומה חסר, וכל השדות עם בעיה מסומנים. הרשימה המלאה, עם המקום המדויק ביחידה, נכתבת ב־console */
  function checkUnit() {
    const found = SQU.problems(U);
    markProblems(found);
    if (!found.length) return true;
    console.warn('create-unit.js: the unit does not fit the template yet:', found.map(problemLine));
    const first = found.find((p) => marked.has(p.path)) ?? found[0],
      stage = SQU.stageOfKey(first.path.split('.')[0]),
      place = stage ? `בשלב ${stage.n}, ${stage.name}` : 'בפרטי היחידה',
      what = first.code === 'missing-text' ? 'יש שדה ריק' : first.message,
      el = document.querySelector(`[data-p="${first.path}"]`);
    $('#eReview').textContent =
      `צריך להשלים ${found.length === 1 ? 'דבר אחד' : found.length + ' דברים'} לפני ההקצאה. ${place}: ${what}.`;
    if (el) {
      el.closest('details').open = true;
      el.focus();
    }
    return false;
  }
  function appr() {
    const n = approved.size,
      total = STAGE_VIEWS.length;
    $('#apprT').textContent = `${n}/${total} שלבים אושרו`;
    $('#ringC').style.strokeDashoffset = 144.5 * (1 - n / total);
    $('#toAssign').disabled = n < total;
    $('#barT').textContent = n < total ? `נשארו ${total - n} שלבים לאישור` : 'הכול מאושר';
    document.querySelectorAll('.rv').forEach((d) => d.classList.toggle('done', approved.has(+d.dataset.i)));
  }

  function suggestions() {
    $('#sugg').innerHTML = TOPICS.filter((t) => AI || t.unitId)
      .map((t) => `<button type="button" data-s="${t.label}">${t.label}</button>`)
      .join('');
  }
  suggestions();
  $('#age').innerHTML = AGES.map(
    ([k, l]) => `<button type="button" data-age="${k}" aria-pressed="${k === age}">${l}</button>`,
  ).join('');
  const d = new Date();
  d.setDate(d.getDate() + 14);
  $('#due').value =
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  tlist([]);
  steps(1);
  $('#f').addEventListener('submit', generate);
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-s]');
    if (s) {
      $('#topic').value = s.dataset.s;
      $('#eTopic').textContent = '';
      return;
    }
    const a = e.target.closest('[data-age]');
    if (a) {
      age = a.dataset.age;
      document.querySelectorAll('[data-age]').forEach((x) => x.setAttribute('aria-pressed', x === a));
      return;
    }
    const f = e.target.closest('[data-flag]');
    if (f) {
      e.preventDefault();
      /* data-flag = מקום ההודעה ביחידה, למשל 's2.messages.3' */
      const path = f.dataset.flag,
        [key, list, index] = path.split('.'),
        it = U[key][list][index];
      it.flag = !it.flag;
      f.closest('.it').outerHTML = messageHtml(key)(it, +index);
      refreshMarks();
      document.querySelector(`[data-flag="${path}"]`).focus();
      return;
    }
    const o = e.target.closest('[data-ok]');
    if (o) {
      const i = +o.dataset.ok,
        on = !approved.has(i);
      on ? approved.add(i) : approved.delete(i);
      o.setAttribute('aria-pressed', on);
      o.textContent = on ? '✓ אושר' : 'אישרתי את השלב';
      appr();
      if (on) {
        const det = o.closest('details');
        det.open = false;
        const nx = document.querySelector(`.rv[data-i="${i + 1}"]`);
        if (nx && !approved.has(i + 1)) {
          nx.open = true;
          setTimeout(() => nx.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
        }
      }
    }
  });
  document.addEventListener('input', (e) => {
    const p = e.target.closest('[data-p]');
    if (!p || !U) return;
    setPath(p.dataset.p, p.textContent.trim());
    refreshMarks();
  });
  $('#back').onclick = () => {
    view(1);
    steps(1);
  };
  $('#toAssign').onclick = () => checkUnit() && view(3);
  $('#back2').onclick = () => view(2);
  $('#af').addEventListener('submit', (e) => {
    e.preventDefault();
    const cs = [...document.querySelectorAll('.cls input:checked')];
    if (!cs.length) {
      $('#eCls').textContent = 'צריך לבחור לפחות כיתה אחת';
      return;
    }
    $('#eCls').textContent = '';
    const n = cs.reduce((a, c) => a + +c.value, 0),
      dd = $('#due').value.split('-');
    $('#dT').textContent = `"${U.title}" הוקצתה ל־${n} תלמידים`;
    $('#dP').textContent =
      `${cs.length === 1 ? 'כיתה אחת' : cs.length + ' כיתות'} · תאריך יעד ${dd[2]}.${dd[1]}${$('#share').checked ? ' · היחידה פורסמה גם בפיד אנשי החינוך' : ''}`;
    const pid = SQU.saveUnit(U);
    if ($('#share').checked) SQU.publish({ ...U, id: pid }, { classes: cs.length });
    $('#play').onclick = () => {
      SQU.selectUnit(pid);
      location.href = '../../index.html';
    };
    view(4);
    $('#steps').innerHTML = '';
    throwConfetti({ count: 60, maxDelay: 0.5 });
  });
}
