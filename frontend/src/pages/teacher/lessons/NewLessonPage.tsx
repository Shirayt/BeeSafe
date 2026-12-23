import {
  LESSON_DURATIONS,
  STAGES,
  type LessonAgeGroup,
  type LessonDuration,
  type StageNumber,
  type TeacherClassView,
} from '@beesafe/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  classLessonsQuery,
  createClassLesson,
  lessonAvailabilityQuery,
  lessonLang,
} from '../../../api/class-lessons.ts';
import { queryKeys } from '../../../api/query-keys.ts';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { ChoiceGroup } from '../../../components/ChoiceGroup.tsx';
import { PageTitle, SectionTitle } from '../../../components/Heading.tsx';
import { useContentLang } from '../../../i18n/content-lang.ts';
import { useFormat } from '../../../i18n/format.ts';
import { ClassPage } from '../classes/ClassPage.tsx';
import { LoadError, Loading } from '../classes/states.tsx';
import { lessonErrorOf, type LessonError } from './lesson-errors.ts';
import { RequestField } from './RequestField.tsx';
import { useAbortOnLeave } from './use-abort-on-leave.ts';

const DEFAULT_DURATION: LessonDuration = 15;
const DEFAULT_AGE: LessonAgeGroup = '13-15';

const stageOf = (value: string | null): StageNumber | null =>
  STAGES.find(({ n }) => String(n) === value)?.n ?? null;

/** /teacher/classes/:classId/lessons/new?unitId=&stage= : choosing a lesson about a unit */
export function NewLessonPage() {
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const unitId = search.get('unitId') ?? '';
  return (
    <ClassPage title={t('classLessons.new.title')}>
      {(classroom) => (
        <NewLesson
          key={`${classroom.id}/${unitId}`}
          classroom={classroom}
          unitId={unitId}
          focusStage={stageOf(search.get('stage'))}
        />
      )}
    </ClassPage>
  );
}

const classPath = (classId: string) => `/teacher/classes/${encodeURIComponent(classId)}`;

function NewLesson({
  classroom,
  unitId,
  focusStage,
}: {
  classroom: TeacherClassView;
  unitId: string;
  focusStage: StageNumber | null;
}) {
  const { t } = useTranslation();
  const lang = lessonLang(useContentLang());
  const availability = useQuery(lessonAvailabilityQuery(classroom.id, lang));
  const unit = availability.data?.units.find((each) => each.unitId === unitId);
  const title = classroom.assignments.find((each) => each.unit.id === unitId)?.unit.title;
  const back = (
    <Link className="tw:font-semibold" to={classPath(classroom.id)}>
      {t('classLessons.back')}
    </Link>
  );

  return (
    <div className="tw:mx-auto tw:flex tw:max-w-2xl tw:flex-col tw:gap-4">
      <div>
        <PageTitle>{t('classLessons.new.title')}</PageTitle>
        {title && <p className="tw:m-0 tw:mt-2">{t('classLessons.new.unit', { unit: title })}</p>}
      </div>
      {availability.data ? (
        unit ? (
          <>
            <Form
              classroom={classroom}
              unitId={unitId}
              ageGroups={unit.ageGroups}
              aiAvailable={availability.data.aiAvailable}
              focusStage={focusStage}
            />
            <Earlier classId={classroom.id} unitId={unitId} />
          </>
        ) : (
          <Card className="tw:flex tw:flex-col tw:items-start tw:gap-3">
            <p className="tw:m-0">{t('classLessons.new.unavailable')}</p>
            {back}
          </Card>
        )
      ) : availability.isError ? (
        <LoadError
          message={t('classLessons.errors.general')}
          retrying={availability.isFetching}
          onRetry={() => void availability.refetch()}
        />
      ) : (
        <Loading message={t('classProgress.loading')} />
      )}
    </div>
  );
}

function Form({
  classroom,
  unitId,
  ageGroups,
  aiAvailable,
  focusStage,
}: {
  classroom: TeacherClassView;
  unitId: string;
  ageGroups: readonly LessonAgeGroup[];
  aiAvailable: boolean;
  focusStage: StageNumber | null;
}) {
  const { t } = useTranslation();
  const lang = lessonLang(useContentLang());
  const navigate = useNavigate();
  const client = useQueryClient();
  const start = useAbortOnLeave();
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [age, setAge] = useState<LessonAgeGroup | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<LessonError | null>(null);
  const fallbackAge = ageGroups.includes(DEFAULT_AGE) ? DEFAULT_AGE : (ageGroups[0] ?? DEFAULT_AGE);
  const ageGroup = age && ageGroups.includes(age) ? age : fallbackAge;

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (busy) return;
    const request = (aiAvailable && text.trim()) || null;
    const signal = start();
    setBusy(true);
    setError(null);
    try {
      const lesson = await createClassLesson(
        classroom.id,
        { unitId, lang, duration, ageGroup, focusStage, request },
        signal,
      );
      if (signal.aborted) return;
      client.setQueryData(queryKeys.lessons.one(classroom.id, lesson.id), lesson);
      void client.invalidateQueries({ queryKey: queryKeys.lessons.list(classroom.id, unitId, lang) });
      /* In place of this page, so Back does not return to a form that would make the lesson again */
      void navigate(`${classPath(classroom.id)}/lessons/${encodeURIComponent(lesson.id)}`, {
        replace: true,
        state: { requestApplied: lesson.requestApplied },
      });
    } catch (reason) {
      if (signal.aborted) return;
      setError(lessonErrorOf(reason, request !== null));
      setBusy(false);
    }
  }

  return (
    <Card>
      <form className="tw:flex tw:flex-col tw:gap-5" onSubmit={(event) => void submit(event)}>
        <ChoiceGroup
          label={t('classLessons.duration.label')}
          value={duration}
          disabled={busy}
          options={LESSON_DURATIONS.map((value) => ({
            value,
            label: t('classLessons.duration.value', { count: value }),
          }))}
          onChange={setDuration}
        />
        <ChoiceGroup
          label={t('classLessons.age.label')}
          value={ageGroup}
          disabled={busy}
          options={ageGroups.map((value) => ({ value, label: <bdi dir="ltr">{value}</bdi> }))}
          onChange={setAge}
        />
        {aiAvailable && <RequestField value={text} disabled={busy} onChange={setText} />}
        {error && (
          <p role="alert" className="tw:m-0 tw:font-medium">
            {t(`classLessons.errors.${error}`)}
          </p>
        )}
        <div role="status">{busy && <p className="tw:m-0">{t('classLessons.new.busy')}</p>}</div>
        <div className="tw:flex tw:flex-wrap tw:gap-3">
          <Button type="submit" disabled={busy} aria-busy={busy}>
            {t('classLessons.new.submit')}
          </Button>
          <Button variant="secondary" onClick={() => void navigate(classPath(classroom.id))}>
            {t('classLessons.cancel')}
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** The lessons she made before about this unit, each a link */
function Earlier({ classId, unitId }: { classId: string; unitId: string }) {
  const { t } = useTranslation();
  const lang = lessonLang(useContentLang());
  const format = useFormat();
  const lessons = useQuery(classLessonsQuery(classId, { unitId, lang })).data?.lessons;
  if (!lessons?.length) return null;
  return (
    <Card>
      <SectionTitle>{t('classLessons.new.earlier')}</SectionTitle>
      <ul className="tw:m-0 tw:mt-3 tw:flex tw:list-none tw:flex-col tw:gap-2 tw:p-0">
        {lessons.map(({ id, duration, ageGroup, createdAt }) => (
          <li key={id}>
            <Link to={`${classPath(classId)}/lessons/${encodeURIComponent(id)}`}>
              {format.date(new Date(createdAt), { dateStyle: 'medium', timeStyle: 'short' })}
              {' · '}
              {t('classLessons.duration.value', { count: duration })}
              {' · '}
              <bdi dir="ltr">{ageGroup}</bdi>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
