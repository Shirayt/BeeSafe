import { STAGE_COUNT } from '@beesafe/shared';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormat } from '../../../i18n/format.ts';
import {
  cheersOf,
  countByFilter,
  FILTERS,
  type DashboardAction,
  type DashboardState,
  type SortKey,
} from './dashboard-state.ts';
import { statusOf, type DemoStudent } from './demo-class.ts';
import { SendIcon } from './icons.tsx';

export interface StudentTableProps {
  /** The whole class, for the counts on the filters */
  students: readonly DemoStudent[];
  /** The students the filter and the search show, in order */
  visible: readonly DemoStudent[];
  state: DashboardState;
  dispatch: (action: DashboardAction) => void;
  stageNames: readonly string[];
  daysAgo: (days: number | null) => string;
  onOpen: (id: number) => void;
  onCheer: (ids: number[]) => void;
}

/** The students: filter chips, search, a sortable table with a progress mark for each, and cheering the selected */
export function StudentTable({
  students,
  visible,
  state,
  dispatch,
  stageNames,
  daysAgo,
  onOpen,
  onCheer,
}: StudentTableProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const allRef = useRef<HTMLInputElement>(null);
  const shownIds = visible.map((student) => student.id);
  const selectedShown = shownIds.filter((id) => state.selected.has(id)).length;
  const allSelected = shownIds.length > 0 && selectedShown === shownIds.length;

  useEffect(() => {
    /* Some of those shown are selected: neither on nor off */
    if (allRef.current) allRef.current.indeterminate = selectedShown > 0 && !allSelected;
  }, [selectedShown, allSelected]);

  const ariaSort = (key: SortKey) =>
    state.sort.key === key ? (state.sort.direction === 1 ? 'ascending' : 'descending') : undefined;
  const sortButton = (key: SortKey, label: string) => (
    <button
      type="button"
      data-sort={key}
      onClick={() => {
        dispatch({ type: 'sort', key });
      }}
    >
      {label}
    </button>
  );

  return (
    <section className="card tbl" aria-label={t('dashboard.table.title')}>
      <div className="tbar">
        <h2>{t('dashboard.table.title')}</h2>
        <div className="chips" id="filters" role="group" aria-label={t('dashboard.filters.label')}>
          {FILTERS.map((filter) => (
            <button
              type="button"
              className="chip"
              data-f={filter}
              aria-pressed={state.filter === filter}
              key={filter}
              onClick={() => {
                dispatch({ type: 'filter', filter });
              }}
            >
              {t(`dashboard.filters.${filter}`)}
              <span>{countByFilter(students, filter)}</span>
            </button>
          ))}
        </div>
        <input
          className="search"
          id="q"
          type="search"
          placeholder={t('dashboard.table.search')}
          aria-label={t('dashboard.table.search')}
          value={state.search}
          onChange={(event) => {
            dispatch({ type: 'search', search: event.target.value });
          }}
        />
      </div>
      <div className={state.selected.size > 0 ? 'bulk on' : 'bulk'} id="bulk">
        <span id="bulkN">{t('dashboard.table.selected', { count: state.selected.size })}</span>
        <button
          type="button"
          className="btn"
          id="bulkSend"
          onClick={() => {
            onCheer([...state.selected]);
          }}
        >
          {t('dashboard.table.cheerSelected')}
        </button>
        <button
          type="button"
          className="btn alt"
          id="bulkClear"
          onClick={() => {
            dispatch({ type: 'clearSelection' });
          }}
        >
          {t('teacher.cancel')}
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th className="c-ck">
              <input
                type="checkbox"
                className="ck"
                id="all"
                ref={allRef}
                checked={allSelected}
                aria-label={t('dashboard.table.selectAll')}
                onChange={(event) => {
                  dispatch({ type: 'selectMany', ids: shownIds, on: event.target.checked });
                }}
              />
            </th>
            <th aria-sort={ariaSort('name')}>{sortButton('name', t('dashboard.table.name'))}</th>
            <th aria-sort={ariaSort('prog')}>{sortButton('prog', t('dashboard.table.progressColumn'))}</th>
            <th>{t('dashboard.table.status')}</th>
            <th className="num" aria-sort={ariaSort('xp')}>
              {sortButton('xp', 'XP')}
            </th>
            <th aria-sort={ariaSort('last')}>{sortButton('last', t('dashboard.table.lastActive'))}</th>
            <th>
              <span className="visually-hidden">{t('dashboard.table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody id="rows">
          {visible.length > 0 ? (
            visible.map((student) => {
              const status = statusOf(student);
              const selected = state.selected.has(student.id);
              const sent = cheersOf(state, student.id).length > 0;
              return (
                <tr className={selected ? 'sel' : undefined} key={student.id}>
                  <td>
                    <input
                      type="checkbox"
                      className="ck"
                      checked={selected}
                      aria-label={t('dashboard.table.select', { name: student.name })}
                      onChange={(event) => {
                        dispatch({ type: 'select', id: student.id, on: event.target.checked });
                      }}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="nm"
                      data-open={student.id}
                      onClick={() => {
                        onOpen(student.id);
                      }}
                    >
                      <i style={{ background: student.color }} aria-hidden="true">
                        {student.name.charAt(0)}
                      </i>
                      <span>{student.name}</span>
                    </button>
                  </td>
                  <td className="c-dots">
                    <span
                      className="dots"
                      role="img"
                      aria-label={t('dashboard.table.progress', { done: student.done, total: STAGE_COUNT })}
                    >
                      {stageNames.map((name, stage) => (
                        <i
                          key={name}
                          className={
                            stage < student.done
                              ? 'd'
                              : stage === student.done && student.inProgress
                                ? 'p'
                                : undefined
                          }
                        />
                      ))}
                    </span>
                  </td>
                  <td className="c-st">
                    <span className={`st ${status}`}>{t(`dashboard.status.${status}`)}</span>
                  </td>
                  <td className="num c-xp">{format.number(student.xp)}</td>
                  <td className="c-last">{daysAgo(student.last)}</td>
                  <td className="c-act">
                    <button
                      type="button"
                      className={sent ? 'cheer sent' : 'cheer'}
                      data-cheer={student.id}
                      onClick={() => {
                        onCheer([student.id]);
                      }}
                    >
                      <SendIcon />
                      {sent ? t('dashboard.table.sentToday') : t('dashboard.table.cheer')}
                    </button>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={7} className="empty">
                {t('dashboard.table.empty')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
