import {
  LESSON_TEXT_MAX,
  type ClassLessonView,
  type RewriteClassLessonRequest,
  type TeacherClassView,
  type ClassUnit,
} from '@beesafe/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useBlocker, useLocation, useParams } from 'react-router';
import {
  classLessonQuery,
  editClassLesson,
  lessonAvailabilityQuery,
  lessonLang,
  rewriteClassLesson,
} from '../../../api/class-lessons.ts';
import { queryKeys } from '../../../api/query-keys.ts';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { FIELD } from '../../../components/field.ts';
import { PageTitle, SectionTitle } from '../../../components/Heading.tsx';
import { LockIcon } from '../../../components/icons.tsx';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useContentLang } from '../../../i18n/content-lang.ts';
import { ClassPage } from '../classes/ClassPage.tsx';
import { LoadError, Loading } from '../classes/states.tsx';
import { lessonErrorOf, type LessonError } from './lesson-errors.ts';
import printStyles from './lesson-print.css?inline';
import { RequestField } from './RequestField.tsx';
import { useAbortOnLeave } from './use-abort-on-leave.ts';

const PRINT_SHEETS = [printStyles];

type Section = ClassLessonView['sections'][number];

/** The texts she changed and did not save yet, and the revision she started changing */
interface Draft {
  revision: number;
  texts: Record<string, string>;
}

/** /teacher/classes/:classId/lessons/:lessonId: a saved lesson, to read, edit, rewrite and print */
export function LessonPage() {
  const { t } = useTranslation();
  const { lessonId = '' } = useParams();
  usePageStyles(PRINT_SHEETS);
  return (
    <ClassPage title={t('classLessons.new.title')}>
      {(classroom, readyUnits) => (
        <LoadedLesson
          key={`${classroom.id}/${lessonId}`}
          classroom={classroom}
          readyUnits={readyUnits}
          lessonId={lessonId}
        />
      )}
    </ClassPage>
  );
}

const classPath = (classId: string) => `/teacher/classes/${encodeURIComponent(classId)}`;

function BackLink({ classId }: { classId: string }) {
  const { t } = useTranslation();
  return (
    <Link className="lesson-screen-only tw:font-semibold" to={classPath(classId)}>
      {t('classLessons.back')}
    </Link>
  );
}

function LoadedLesson({
  classroom,
  readyUnits,
  lessonId,
}: {
  classroom: TeacherClassView;
  readyUnits: readonly ClassUnit[];
  lessonId: string;
}) {
  const { t } = useTranslation();
  const lesson = useQuery(classLessonQuery(classroom.id, lessonId));
  if (lesson.data) {
    const { unitId } = lesson.data;
    const unit = [...classroom.assignments.map((each) => each.unit), ...readyUnits].find(
      ({ id }) => id === unitId,
    );
    return <Lesson classId={classroom.id} lesson={lesson.data} unitTitle={unit?.title ?? unitId} />;
  }
  if (!lesson.isError) return <Loading message={t('classProgress.loading')} />;
  const error = lessonErrorOf(lesson.error);
  return (
    <div className="tw:flex tw:flex-col tw:items-start tw:gap-3">
      {error === 'lesson_not_found' ? (
        <p role="alert" className="tw:mt-6">
          {t('classLessons.errors.lesson_not_found')}
        </p>
      ) : (
        <LoadError
          message={t('classLessons.errors.general')}
          retrying={lesson.isFetching}
          onRetry={() => void lesson.refetch()}
        />
      )}
      <BackLink classId={classroom.id} />
    </div>
  );
}

function Lesson({
  classId,
  lesson,
  unitTitle,
}: {
  classId: string;
  lesson: ClassLessonView;
  unitTitle: string;
}) {
  const { t } = useTranslation();
  const lang = lessonLang(useContentLang());
  const client = useQueryClient();
  const location = useLocation();
  const start = useAbortOnLeave();
  const aiAvailable = useQuery(lessonAvailabilityQuery(classId, lang)).data?.aiAvailable ?? false;

  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<ReadonlySet<string>>(() => new Set());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<LessonError | null>(null);
  const [request, setRequest] = useState('');
  const [rewriting, setRewriting] = useState(false);
  const [rewriteError, setRewriteError] = useState<LessonError | null>(null);
  const [notApplied, setNotApplied] = useState(
    () => (location.state as { requestApplied?: unknown } | null)?.requestApplied === false,
  );

  const textOf = (section: Section) => draft?.texts[section.id] ?? section.text;
  const changed = lesson.sections.filter((section) => textOf(section).trim() !== section.text.trim());
  const dirty = changed.length > 0;
  const blank = changed.some((section) => textOf(section).trim() === '');
  const busy = saving || rewriting;
  useUnsavedWarning(dirty);

  const show = (next: ClassLessonView) => {
    client.setQueryData(queryKeys.lessons.one(classId, next.id), next);
    setDraft(null);
    setEditing(new Set());
  };

  function change(id: string, text: string) {
    setSaved(false);
    setDraft((now) => ({
      revision: now?.revision ?? lesson.revision,
      texts: { ...now?.texts, [id]: text },
    }));
  }

  function discard() {
    setDraft(null);
    setEditing(new Set());
    setSaveError(null);
  }

  async function save() {
    if (!draft || busy) return;
    setSaving(true);
    setSaveError(null);
    /* The server replaces all the edits with these, so the ones saved before go too */
    const texts = Object.fromEntries(
      lesson.sections
        .filter((section) => !section.locked && (section.edited || section.id in draft.texts))
        .map((section) => [section.id, textOf(section)]),
    );
    try {
      show(await editClassLesson(classId, lesson.id, { revision: draft.revision, texts }));
      setSaved(true);
    } catch (reason) {
      setSaveError(lessonErrorOf(reason));
    } finally {
      setSaving(false);
    }
  }

  async function reload() {
    await client.refetchQueries({ queryKey: queryKeys.lessons.one(classId, lesson.id) });
    discard();
    setRewriteError(null);
  }

  async function rewrite(event: SyntheticEvent) {
    event.preventDefault();
    if (busy) return;
    const hasEdits = dirty || lesson.sections.some((section) => section.edited);
    if (hasEdits && !window.confirm(t('classLessons.rewrite.confirm'))) return;
    const body: RewriteClassLessonRequest = { revision: lesson.revision, request: request.trim() || null };
    const signal = start();
    setRewriting(true);
    setRewriteError(null);
    setSaved(false);
    try {
      const next = await rewriteClassLesson(classId, lesson.id, body, signal);
      if (signal.aborted) return;
      show(next);
      setSaveError(null);
      setNotApplied(false);
      setRequest('');
    } catch (reason) {
      if (signal.aborted) return;
      setRewriteError(lessonErrorOf(reason, body.request !== null));
    }
    setRewriting(false);
  }

  const before = lesson.sections.filter((section) => section.audience === 'teacher');
  const forClass = lesson.sections.filter((section) => section.audience === 'class');
  const sectionProps = (section: Section) => ({
    section,
    lang: lesson.lang,
    text: textOf(section),
    editing: editing.has(section.id),
    disabled: busy,
    onEdit: () => {
      setEditing((now) => new Set(now).add(section.id));
    },
    onChange: (text: string) => {
      change(section.id, text);
    },
  });

  return (
    <div className="tw:mx-auto tw:flex tw:max-w-3xl tw:flex-col tw:gap-4">
      <BackLink classId={classId} />
      <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
        <div>
          <PageTitle>{t('classLessons.lesson.title', { unit: unitTitle })}</PageTitle>
          <p className="tw:m-0 tw:mt-2 tw:text-soft">
            {t('classLessons.duration.label')}: {t('classLessons.duration.value', { count: lesson.duration })}
            {' · '}
            {t('classLessons.age.label')}: <bdi dir="ltr">{lesson.ageGroup}</bdi>
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            window.print();
          }}
        >
          {t('classLessons.print')}
        </Button>
      </div>
      {(lesson.source === 'adapted' || notApplied) && (
        <Card tint="honey" className="lesson-screen-only">
          {lesson.source === 'adapted' && <p className="tw:m-0">{t('classLessons.lesson.adapted')}</p>}
          {notApplied && <p className="tw:m-0">{t('classLessons.lesson.notApplied')}</p>}
        </Card>
      )}

      {before.length > 0 && (
        <Card as="section" tint="honey">
          <SectionTitle>{t('classLessons.lesson.before')}</SectionTitle>
          {before.map((section) => (
            <LessonSectionView key={section.id} {...sectionProps(section)} />
          ))}
        </Card>
      )}
      {forClass.map((section) => (
        <Card as="section" key={section.id}>
          <LessonSectionView {...sectionProps(section)} />
        </Card>
      ))}

      <div role="status" className="lesson-screen-only">
        {saved && <p className="tw:m-0 tw:font-medium">{t('classLessons.saved')}</p>}
      </div>

      {aiAvailable && (
        <Card as="section" className="lesson-screen-only">
          <SectionTitle>{t('classLessons.rewrite.title')}</SectionTitle>
          <form
            className="tw:mt-3 tw:flex tw:flex-col tw:items-start tw:gap-3"
            onSubmit={(e) => void rewrite(e)}
          >
            <div className="tw:self-stretch">
              <RequestField value={request} disabled={busy} onChange={setRequest} />
            </div>
            {rewriteError && (
              <p role="alert" className="tw:m-0 tw:font-medium">
                {t(`classLessons.errors.${rewriteError}`)}
              </p>
            )}
            {rewriteError === 'lesson_conflict' && (
              <Button variant="secondary" onClick={() => void reload()}>
                {t('classLessons.reload')}
              </Button>
            )}
            <div role="status">{rewriting && <p className="tw:m-0">{t('classLessons.new.busy')}</p>}</div>
            <Button type="submit" variant="secondary" disabled={busy} aria-busy={rewriting}>
              {t('classLessons.rewrite.submit')}
            </Button>
          </form>
        </Card>
      )}

      {dirty && (
        <div className="lesson-screen-only tw:sticky tw:bottom-3 tw:z-10">
          <Card className="tw:flex tw:flex-col tw:items-start tw:gap-3" padding="tw:p-4">
            {saveError && (
              <p role="alert" className="tw:m-0 tw:font-medium">
                {t(`classLessons.errors.${saveError}`)}
              </p>
            )}
            <div className="tw:flex tw:flex-wrap tw:gap-3">
              <Button disabled={busy || blank} aria-busy={saving} onClick={() => void save()}>
                {t('classLessons.save')}
              </Button>
              <Button variant="secondary" disabled={busy} onClick={discard}>
                {t('classLessons.discard')}
              </Button>
              {saveError === 'lesson_conflict' && (
                <Button variant="secondary" disabled={busy} onClick={() => void reload()}>
                  {t('classLessons.reload')}
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

/** A text that neither she nor the AI changes, with a lock that says so */
function Locked({ text, lang }: { text: string; lang: string }) {
  const { t } = useTranslation();
  return (
    <div className="tw:mt-2 tw:rounded-[14px] tw:border-[1.5px] tw:border-line tw:px-4 tw:py-3">
      <p className="lesson-screen-only tw:m-0 tw:flex tw:items-center tw:gap-2 tw:text-[15px] tw:text-soft">
        <LockIcon />
        {t('classLessons.lesson.locked')}
      </p>
      <p lang={lang} dir="rtl" className="tw:m-0 tw:mt-1 tw:whitespace-pre-line">
        {text}
      </p>
    </div>
  );
}

function LessonSectionView({
  section,
  lang,
  text,
  editing,
  disabled,
  onEdit,
  onChange,
}: {
  section: Section;
  lang: string;
  text: string;
  editing: boolean;
  disabled: boolean;
  onEdit: () => void;
  onChange: (text: string) => void;
}) {
  const { t } = useTranslation();
  const headingId = useId();
  return (
    <div className="lesson-section tw:mt-3 tw:first:mt-0">
      <div className="tw:flex tw:flex-wrap tw:items-baseline tw:gap-x-3">
        <SectionTitle as="h3" id={headingId}>
          <span lang={lang}>{section.title}</span>
        </SectionTitle>
        {section.minutes > 0 && (
          <span className="tw:text-[15px] tw:text-soft">
            {t('classLessons.duration.value', { count: section.minutes })}
          </span>
        )}
        {section.edited && (
          <span className="lesson-screen-only tw:text-[15px] tw:text-soft">{t('classLessons.edited')}</span>
        )}
      </div>
      {section.locked ? (
        <Locked text={section.text} lang={lang} />
      ) : (
        <>
          {editing && (
            <textarea
              aria-labelledby={headingId}
              lang={lang}
              dir="rtl"
              rows={8}
              maxLength={LESSON_TEXT_MAX}
              value={text}
              disabled={disabled}
              aria-invalid={text.trim() === ''}
              className={`${FIELD} tw:mt-2 tw:box-border tw:w-full tw:py-3`}
              onChange={(event) => {
                onChange(event.target.value);
              }}
              // eslint-disable-next-line jsx-a11y-x/no-autofocus -- she asked to edit this text
              autoFocus
            />
          )}
          {/* While she edits, the paragraph is there for the printed page only */}
          <p
            lang={lang}
            dir="rtl"
            className={`tw:m-0 tw:mt-2 tw:whitespace-pre-line ${editing ? 'lesson-print-only' : ''}`}
          >
            {text}
          </p>
          {!editing && (
            <div className="tw:mt-2">
              <Button variant="secondary" disabled={disabled} aria-describedby={headingId} onClick={onEdit}>
                {t('classLessons.edit')}
              </Button>
            </div>
          )}
          {section.fixedText !== null && <Locked text={section.fixedText} lang={lang} />}
        </>
      )}
    </div>
  );
}

/** Asks before she leaves with changes that were not saved: inside the app, and when the page is closed */
function useUnsavedWarning(dirty: boolean) {
  const { t } = useTranslation();
  const message = t('classLessons.unsaved.confirm');
  /* A session that ended goes to the login whatever was typed */
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname && nextLocation.pathname !== '/login',
  );
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(message)) blocker.proceed();
    else blocker.reset();
  }, [blocker, message]);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
    };
  }, [dirty]);
}
