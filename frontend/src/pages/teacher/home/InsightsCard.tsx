import type {
  ClassInsightsResponse,
  ClassInsightState,
  InsightStage,
  TeacherClassView,
  UnitInsight,
} from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { classInsightsQuery } from '../../../api/class-insights.ts';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { SectionTitle } from '../../../components/Heading.tsx';
import { useContent } from '../../../content/content.ts';
import { Loading } from '../classes/states.tsx';
import { useLessonAvailability, useNewLessonLink } from '../lessons/use-lesson-availability.ts';

/** What a state says to the teacher */
interface InsightText {
  title: string;
  /** Which unit it is about, when it is about one */
  unitLine?: string | undefined;
  body?: string;
  /** Marked as worth her attention */
  attention?: boolean;
  /** What its button says; `to` is what it does */
  action?: { to: 'copyReminder' | 'units'; label: string };
}

const CARD = 'tw:mb-6';
const SMALL = 'tw:text-[15px] tw:text-soft';

/** What the class's numbers say, and one thing to do about it. About the whole class, not the chosen unit */
export function InsightsCard({ classroom }: { classroom: TeacherClassView }) {
  const { t } = useTranslation();
  const insights = useQuery(classInsightsQuery(classroom.id));
  /* Asked for with the insights, so the button is right as soon as they show */
  const newLessonLink = useNewLessonLink(classroom.id);
  const availability = useLessonAvailability(classroom.id);

  if (insights.data)
    return (
      <Insights
        classroom={classroom}
        insights={insights.data}
        newLessonLink={newLessonLink}
        availability={availability}
      />
    );
  if (insights.isError)
    return (
      <Card className={`${CARD} tw:flex tw:flex-col tw:items-start tw:gap-3`}>
        <div role="alert">
          <SectionTitle>{t('classInsights.error.title')}</SectionTitle>
          <p className="tw:m-0 tw:mt-2">{t('classInsights.error.body')}</p>
        </div>
        <Button
          variant="secondary"
          disabled={insights.isFetching}
          onClick={() => {
            void insights.refetch();
          }}
        >
          {t('classInsights.retry')}
        </Button>
      </Card>
    );
  return (
    <Card className={CARD}>
      <Loading message={t('classProgress.loading')} />
    </Card>
  );
}

function Insights({
  classroom,
  insights,
  newLessonLink,
  availability,
}: {
  classroom: TeacherClassView;
  insights: ClassInsightsResponse;
  newLessonLink: ReturnType<typeof useNewLessonLink>;
  availability: ReturnType<typeof useLessonAvailability>;
}) {
  const { t } = useTranslation();
  const headingId = useId();
  const textOf = useInsightText(classroom, insights);
  const [copy, setCopy] = useState<'copied' | 'copyFailed' | null>(null);

  const { title, unitLine, body, attention, action } = textOf(insights.primary);
  /* The unit with the most students who only have the summary left, the first of them when there are several */
  const most = insights.units.reduce<UnitInsight | undefined>(
    (best, unit) => (unit.awaitingSummary > (best?.awaitingSummary ?? 0) ? unit : best),
    undefined,
  );
  const mostTitle = most && unitTitle(classroom, most.unitId);
  const lesson =
    insights.primary.action === 'PREPARE_LESSON'
      ? newLessonLink(insights.primary.unitId, insights.primary.stage)
      : null;
  /* With nothing to do about the class, a lesson is offered: the first assigned unit that can have one */
  const offered = insights.primary.action === 'NONE' ? availability?.units[0]?.unitId : undefined;
  const offeredLink = offered ? newLessonLink(offered) : null;
  const offeredTitle = offered && unitTitle(classroom, offered);

  async function copyReminder() {
    try {
      await navigator.clipboard.writeText(t('classInsights.reminder'));
      setCopy('copied');
    } catch {
      /* Not allowed, or no clipboard at all (a page that is not on https) */
      setCopy('copyFailed');
    }
  }

  return (
    <Card as="section" aria-labelledby={headingId} className={CARD}>
      <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-x-8 tw:gap-y-4">
        <div className="tw:min-w-0 tw:flex-[1_1_360px]">
          {attention && (
            <p className={`tw:m-0 tw:mb-1 tw:font-medium ${SMALL}`}>{t('classInsights.label')}</p>
          )}
          <SectionTitle id={headingId}>{title}</SectionTitle>
          {unitLine && <p className="tw:m-0 tw:mt-2">{unitLine}</p>}
          {body && <p className="tw:m-0 tw:mt-2">{body}</p>}
        </div>
        {action &&
          (lesson ? (
            <Button to={lesson}>{t('classLessons.new.title')}</Button>
          ) : action.to === 'units' ? (
            <Button to={`/teacher/classes/${encodeURIComponent(classroom.id)}/units`}>{action.label}</Button>
          ) : (
            <Button onClick={() => void copyReminder()}>{action.label}</Button>
          ))}
        {offeredLink && (
          <div className="tw:flex tw:max-w-[360px] tw:flex-col tw:items-start tw:gap-2">
            {offeredTitle && (
              <p className="tw:m-0">{t('classInsights.lesson.line', { unit: offeredTitle })}</p>
            )}
            <Button to={offeredLink}>
              {availability?.aiAvailable ? t('classInsights.lesson.aiButton') : t('classLessons.new.title')}
            </Button>
          </div>
        )}
      </div>
      {/* On the page before it says anything, so that a screen reader reads what comes into it */}
      {action?.to === 'copyReminder' && (
        <div role="status">
          {copy && (
            <>
              <p className="tw:m-0 tw:mt-4 tw:font-medium">{t(`classInsights.${copy}`)}</p>
              <p className="tw:m-0 tw:mt-2 tw:rounded-[14px] tw:bg-sky-soft tw:px-[18px] tw:py-[14px] tw:select-all">
                {t('classInsights.reminder')}
              </p>
            </>
          )}
        </div>
      )}
      {insights.secondary.length > 0 && (
        <ul className={`tw:m-0 tw:mt-4 tw:flex tw:list-none tw:flex-col tw:gap-2 tw:p-0 ${SMALL}`}>
          {insights.secondary.map((state) => {
            const text = textOf(state);
            return (
              <li key={state.state}>
                <div>{text.title}</div>
                {text.unitLine && <div>{text.unitLine}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {mostTitle && (
        <p className={`tw:m-0 tw:mt-4 ${SMALL}`}>
          {t('classInsights.awaitingSummary', { unit: mostTitle, count: most.awaitingSummary })}
        </p>
      )}
    </Card>
  );
}

/** Undefined when the class list was read before the unit was assigned */
const unitTitle = (classroom: TeacherClassView, unitId: string): string | undefined =>
  classroom.assignments.find(({ unit }) => unit.id === unitId)?.unit.title;

const COMPARISONS = {
  clear_gap: 'classInsights.stalledInUnit.clearGap',
  small_gap: 'classInsights.stalledInUnit.smallGap',
  no_comparison: 'classInsights.stalledInUnit.noComparison',
} as const;

/** The words of each state, with the class's numbers, units and games in them */
function useInsightText(classroom: TeacherClassView, { totals, units }: ClassInsightsResponse) {
  const { t } = useTranslation();
  const { data: stages } = useContent('stages');
  const gameName = (stage: InsightStage) => stages[stage - 1]?.name ?? '';

  /* No default: a new state has no text here, and fails the typecheck */
  return (insight: ClassInsightState): InsightText => {
    switch (insight.state) {
      case 'INSUFFICIENT_DATA':
        return {
          title: t('classInsights.insufficientData.title'),
          body: t('classInsights.insufficientData.body'),
        };
      case 'LOW_ACCESS':
        return {
          title: t('classInsights.lowAccess.title', { entered: totals.entered, roster: totals.roster }),
          body: t('classInsights.lowAccess.body'),
          attention: true,
          action: { to: 'copyReminder', label: t('classInsights.lowAccess.button') },
        };
      case 'JUST_OPENED':
        return { title: t('classInsights.justOpened.title'), body: t('classInsights.justOpened.body') };
      case 'LOW_PROGRESS':
        return {
          title: t('classInsights.lowProgress.title', {
            progressed: totals.progressed,
            entered: totals.entered,
          }),
          body: t('classInsights.lowProgress.body'),
          attention: true,
          action: { to: 'units', label: t('classInsights.lowProgress.button') },
        };
      case 'STALLED_SAME_GAME':
        return {
          title: t('classInsights.stalledSameGame.title', { game: gameName(insight.stage) }),
          body: t('classInsights.stalledSameGame.body'),
          attention: true,
        };
      case 'STALLED_IN_UNIT': {
        const counts = units
          .find(({ unitId }) => unitId === insight.unitId)
          ?.stages.find(({ stage }) => stage === insight.stage);
        const unit = unitTitle(classroom, insight.unitId);
        return {
          title: t('classInsights.stalledInUnit.title', {
            /* The server takes the state from these same counts, so they are always there */
            stalled: counts?.stalled ?? 0,
            atStage: counts?.atStage ?? 0,
            game: gameName(insight.stage),
          }),
          unitLine: unit && t('classInsights.stalledInUnit.unit', { unit }),
          body: t(COMPARISONS[insight.comparison]),
          attention: true,
          action: { to: 'units', label: t('classInsights.stalledInUnit.button') },
        };
      }
      case 'UNIT_DONE':
        return {
          title: t('classInsights.unitDone.title'),
          body: t('classInsights.unitDone.body'),
          action: { to: 'units', label: t('classInsights.unitDone.button') },
        };
      case 'ON_TRACK':
        return { title: t('classInsights.onTrack.title') };
    }
  };
}
