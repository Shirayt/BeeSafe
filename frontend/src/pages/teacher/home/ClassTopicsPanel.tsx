import { TOPIC_UNITS, type ClassTopicView, type TeacherClassView, type TopicCounts } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useAssignClassUnit } from '../../../api/class-assignments.ts';
import { classTopicsQuery } from '../../../api/class-topics.ts';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { useTeacherClasses } from '../classes/use-teacher-classes.ts';

const HEADING = 'tw:m-0 tw:font-heading tw:text-[28px] tw:font-semibold';
const BULB = 'tw:inline-block tw:size-5 tw:shrink-0 tw:rounded-full tw:border-2';
const BULBS = {
  alert:
    'tw:border-[var(--entry-danger)] tw:bg-[var(--entry-danger)] tw:shadow-[0_0_0_5px_var(--entry-danger-soft),0_0_14px_var(--entry-danger)]',
  watch: 'tw:border-[var(--honey-deep)] tw:bg-[var(--honey-deep)] tw:shadow-[0_0_0_5px_var(--honey-soft)]',
  off: 'tw:border-line tw:bg-transparent',
} as const;

/**
 * What the class talks about with QueenB (docs/class-topic-alerts.md): a bulb per topic that enough students raised,
 * red when it is a large part of the class, and what the teacher can do. Counts only: no name, no words. Shows
 * nothing while the feature is off on the server
 */
export function ClassTopicsPanel({ classroom }: { classroom: TeacherClassView }) {
  const { t } = useTranslation();
  const headingId = useId();
  const topics = useQuery(classTopicsQuery(classroom.id));
  const data = topics.data;
  if (!data || data.status === 'off') {
    if (!topics.isError) return null;
    return (
      <p role="status" className="tw:mt-8 tw:text-soft">
        {t('teacherHome.topics.loadFailed')}
      </p>
    );
  }
  return (
    <Card as="section" aria-labelledby={headingId} className="tw:mt-11 tw:flex tw:flex-col tw:gap-4">
      <h2 id={headingId} className={HEADING}>
        {t('teacherHome.topics.title')}
      </h2>
      {data.status === 'tooSmall' ? (
        <p className="tw:m-0">{t('teacherHome.topics.tooSmall', { min: data.minClassSize })}</p>
      ) : (
        <>
          <p className="tw:m-0 tw:text-soft">
            {t('teacherHome.topics.privacy', { days: data.windowDays, min: data.minStudents })}
          </p>
          {data.topics.length === 0 ? (
            <p className="tw:m-0 tw:flex tw:items-center tw:gap-3">
              <span aria-hidden="true" className={`${BULB} ${BULBS.off}`} />
              {t('teacherHome.topics.none')}
            </p>
          ) : (
            <ul className="tw:m-0 tw:flex tw:list-none tw:flex-col tw:gap-4 tw:p-0">
              {data.topics.map((topic) => (
                <TopicItem
                  key={topic.topic}
                  classroom={classroom}
                  item={topic}
                  total={data.classSize}
                  counts={data.counts}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}

/** One topic: its bulb, how many raised it, and the three ways to act on it */
function TopicItem({
  classroom,
  item: { topic, level, students },
  total,
  counts,
}: {
  classroom: TeacherClassView;
  item: ClassTopicView;
  total: number;
  counts: TopicCounts;
}) {
  const { t } = useTranslation();
  const assign = useAssignClassUnit(classroom.id);
  const readyUnits = useTeacherClasses().data?.readyUnits ?? [];
  const unitId = TOPIC_UNITS[topic];
  const unit = readyUnits.find(({ id }) => id === unitId);
  const assigned = classroom.assignments.some((each) => each.unit.id === unitId) || assign.isSuccess;
  const name = t(`teacherHome.topics.names.${topic}`);
  const createTopic = t(`teacherHome.topics.createTopic.${topic}`);
  return (
    <Card
      as="li"
      {...(level === 'alert' ? {} : { tint: 'honey' as const })}
      className="tw:flex tw:flex-col tw:gap-3"
      data-level={level}
    >
      <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-3 tw:gap-y-1">
        <span aria-hidden="true" className={`${BULB} ${BULBS[level]}`} />
        <strong className="tw:font-heading tw:text-[22px]">{t(`teacherHome.topics.level.${level}`)}</strong>
        <span className="tw:text-[22px]">{name}</span>
      </div>
      <p className="tw:m-0">
        {t(counts === 'exact' ? 'teacherHome.topics.count' : 'teacherHome.topics.countAtLeast', {
          n: students,
          total,
          topic: name,
        })}
      </p>
      <div className="tw:flex tw:flex-wrap tw:gap-3">
        {unit &&
          (assigned ? (
            <p role="status" className="tw:m-0 tw:self-center tw:text-soft">
              {t('teacherHome.topics.assigned', { unit: unit.title })}
            </p>
          ) : (
            <Button
              disabled={assign.isPending}
              onClick={() => {
                assign.mutate({ unitId });
              }}
            >
              {t('teacherHome.topics.assign', { unit: unit.title })}
            </Button>
          ))}
        <Button
          variant="secondary"
          to={`/teacher/create-unit?${new URLSearchParams({ topic: createTopic }).toString()}`}
        >
          {t('teacherHome.topics.create')}
        </Button>
      </div>
      {assign.isError && (
        <p role="alert" className="tw:m-0">
          {t('classAssignments.assignFailed')}
        </p>
      )}
      <details>
        <summary className="tw:cursor-pointer tw:font-semibold">{t('teacherHome.topics.talk')}</summary>
        <ul className="tw:mt-2 tw:mb-0">
          <li>{t(`teacherHome.topics.tips.${topic}.one`)}</li>
          <li>{t(`teacherHome.topics.tips.${topic}.two`)}</li>
          <li>{t(`teacherHome.topics.tips.${topic}.three`)}</li>
        </ul>
      </details>
    </Card>
  );
}
