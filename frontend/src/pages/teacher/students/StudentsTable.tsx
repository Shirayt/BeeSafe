import { STAGES, STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../components/Card.tsx';
import { ProgressHexagon } from '../../../components/ProgressHexagon.tsx';
import { useContent } from '../../../content/content.ts';
import { useFormat } from '../../../i18n/format.ts';
import { StatusChip } from './StatusChip.tsx';
import { daysSince, statusOf } from './students-table.ts';

export interface StudentsTableRow {
  name: string;
  stages: StageNumber[];
  lastVisit: string | null;
}

export interface StudentsTableProps {
  rows: readonly StudentsTableRow[];
  /** Today in Jerusalem (YYYY-MM-DD) */
  today: string;
  /** The ID of the heading that names the table */
  labelledBy: string;
}

const HEADER =
  'tw:border-0 tw:border-b-[1.5px] tw:border-line tw:bg-sky-soft tw:px-4 tw:py-3 tw:text-start tw:text-[15px] tw:font-semibold';
const CELL = 'tw:border-0 tw:border-t tw:border-rule tw:px-4 tw:py-3 tw:text-start tw:align-middle';
const TABLE = 'tw:w-full tw:min-w-[640px] tw:table-fixed tw:border-collapse';
/* A honey cell for each game, full when that game is done */
const HEXAGON = 'tw:h-[22px] tw:w-5';

/** One row per student: the games done, the status and the last visit. Never the answers */
export function StudentsTable({ rows, today, labelledBy }: StudentsTableProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const { data: stageTexts } = useContent('stages');

  const lastVisit = (visit: string | null) => {
    const days = daysSince(visit, today);
    if (days === null) return t('teacherStudents.last.never');
    if (days === 0) return t('teacherStudents.last.today');
    return days === 1 ? t('teacherStudents.last.yesterday') : t('teacherStudents.last.daysAgo', { n: days });
  };
  const completedLabel = (stages: readonly StageNumber[]) => {
    const names = STAGES.filter(({ n }) => stages.includes(n)).map(({ n }) => stageTexts[n - 1]?.name ?? '');
    return names.length === 0
      ? t('teacherHome.summary.n0')
      : t('teacherStudents.completed', { games: format.list(names) });
  };

  /* Two students can have the same name, so a row is known by its name and which of them it is */
  const seen = new Map<string, number>();

  return (
    <>
      {/* The card clips the table's corners; the table scrolls inside it on a narrow screen */}
      <Card padding="tw:p-0" className="tw:overflow-hidden">
        <div className="tw:overflow-x-auto">
          <table aria-labelledby={labelledBy} className={TABLE}>
            <colgroup>
              <col className="tw:w-[24%]" />
              <col className="tw:w-[32%]" />
              <col className="tw:w-[20%]" />
              <col className="tw:w-[24%]" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className={HEADER}>
                  {t('teacherStudents.columns.name')}
                </th>
                <th scope="col" className={HEADER}>
                  {t('teacherStudents.columns.games')}
                </th>
                <th scope="col" className={HEADER}>
                  {t('teacherStudents.columns.status')}
                </th>
                <th scope="col" className={HEADER}>
                  {t('teacherStudents.columns.last')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, stages, lastVisit: visit }) => {
                const occurrence = (seen.get(name) ?? 0) + 1;
                seen.set(name, occurrence);
                return (
                  <tr key={JSON.stringify([name, occurrence])}>
                    <th scope="row" className={`${CELL} tw:font-medium`}>
                      <bdi>{name}</bdi>
                    </th>
                    <td className={CELL}>
                      <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-3 tw:gap-y-1">
                        <div
                          role="group"
                          aria-label={completedLabel(stages)}
                          className="tw:flex tw:gap-[3px]"
                        >
                          {STAGES.map(({ n }) => (
                            <ProgressHexagon
                              key={n}
                              value={stages.includes(n) ? 1 : 0}
                              total={1}
                              className={HEXAGON}
                            />
                          ))}
                        </div>
                        <span className="tw:text-soft">
                          {t('teacherHome.games.of', { done: stages.length, total: STAGE_COUNT })}
                        </span>
                      </div>
                    </td>
                    <td className={CELL}>
                      <StatusChip status={statusOf(stages)} />
                    </td>
                    <td className={CELL}>{lastVisit(visit)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="tw:m-0 tw:mt-3 tw:text-soft">{t('teacherStudents.note')}</p>
    </>
  );
}
