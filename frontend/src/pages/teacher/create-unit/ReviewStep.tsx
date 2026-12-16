import { problems, STAGES, stageOfKey, type Unit } from '@beesafe/shared';
import { useMemo, useReducer, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../../content/content.ts';
import { prefersReducedMotion } from '../../stage/kit/reduced-motion.ts';
import { Editable } from './Editable.tsx';
import { GAME_COLORS, useCountText } from './game-texts.ts';
import { StageBody, UnitSkills } from './game-views.tsx';
import { problemMessage } from './problem-message.ts';
import { ReviewContext, type ReviewApi } from './review-context.ts';
import { reviewReducer, startReview } from './review-state.ts';

export interface ReviewStepProps {
  /** The unit to review. A new unit starts a new review: the page gives this step a new `key` */
  initialUnit: Unit;
  topic: string;
  onBack: () => void;
  /** The unit as the teacher approved and edited it, once it fits the template */
  onContinue: (unit: Unit) => void;
}

/* The circle around the number of approved stages: its circumference (2πr, r = 23) */
const RING_LENGTH = 144.5;

/**
 * Step 2: every text students will see, for the teacher to edit and approve, stage by stage. Nothing goes to
 * students before she approves every stage and the unit fits the template
 */
export function ReviewStep({ initialUnit, topic, onBack, onContinue }: ReviewStepProps) {
  const { t } = useTranslation();
  const { data: stageTexts } = useContent('stages');
  const countText = useCountText();
  const [state, dispatch] = useReducer(reviewReducer, initialUnit, startReview);
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [error, setError] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const { unit, marks, approved } = state;
  const total = STAGES.length;

  const api = useMemo<ReviewApi>(
    () => ({
      problems: new Map([...marks].map(([path, problem]) => [path, problemMessage(t, problem)])),
      edit: (path, text) => {
        dispatch({ type: 'edit', path, text });
      },
      toggleFlag: (path) => {
        dispatch({ type: 'toggleFlag', path });
      },
    }),
    [marks, t],
  );

  const setStageOpen = (index: number, isOpen: boolean) => {
    setOpen((previous) => {
      if (previous.has(index) === isOpen) return previous;
      const next = new Set(previous);
      if (isOpen) next.add(index);
      else next.delete(index);
      return next;
    });
  };

  /* Approving a stage closes it and opens the next one that is not approved yet */
  const toggleApproved = (index: number) => {
    const approving = !approved.has(index);
    dispatch({ type: 'toggleApproved', index });
    if (!approving) return;
    setStageOpen(index, false);
    const next = index + 1;
    if (next < total && !approved.has(next)) {
      setStageOpen(next, true);
      setTimeout(() => {
        rootRef.current
          ?.querySelector(`[data-stage="${String(next)}"]`)
          ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      }, 150);
    }
  };

  /* Before assigning: what is missing. Opens the stage of the first field to fix and moves the cursor to it */
  const checkUnit = () => {
    const found = problems(unit);
    dispatch({ type: 'mark', found });
    if (found.length === 0) {
      setError('');
      onContinue(unit);
      return;
    }
    console.warn('The unit does not fit the template yet:', found);
    const first =
      found.find((problem) => rootRef.current?.querySelector(`[data-p="${CSS.escape(problem.path)}"]`)) ??
      found[0];
    if (!first) return;
    const stage = stageOfKey(first.path.split('.')[0] ?? '');
    const place = stage
      ? t('createUnit.review.inStage', { n: stage.n, name: stageTexts[stage.n - 1]?.name ?? '' })
      : t('createUnit.review.inDetails');
    const what = first.code === 'missing-text' ? t('createUnit.review.emptyField') : problemMessage(t, first);
    setError(t('createUnit.review.incomplete', { count: found.length, place, what }));
    if (stage) setStageOpen(stage.n - 1, true);
    /* The stage opens when this render is done; the field is there a moment later */
    setTimeout(() => {
      rootRef.current?.querySelector<HTMLElement>(`[data-p="${CSS.escape(first.path)}"]`)?.focus();
    }, 0);
  };

  return (
    <ReviewContext value={api}>
      <div ref={rootRef}>
        <div className="rhead">
          <div>
            <div className="lbl">
              <span className="demo">{t('createUnit.review.readyMade')}</span>{' '}
              {t('createUnit.review.noAi', { topic })}
            </div>
            <Editable path="title" value={unit.title} tag="h1" label={t('createUnit.form.title')} />
            <Editable path="summary" value={unit.summary} tag="p" className="sum" />
            <UnitSkills unit={unit} />
          </div>
          <div className="appr">
            <svg className="ring" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="23" fill="none" stroke="var(--rule)" strokeWidth="7" />
              <circle
                cx="28"
                cy="28"
                r="23"
                fill="none"
                stroke="#3FC0B2"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={RING_LENGTH}
                strokeDashoffset={RING_LENGTH * (1 - approved.size / total)}
                transform="rotate(-90 28 28)"
              />
            </svg>
            <span>{t('createUnit.review.approved', { n: approved.size, total })}</span>
          </div>
        </div>
        <div className="note">{t('createUnit.review.note')}</div>
        <div>
          {STAGES.map((stage, i) => {
            const text = stageTexts[i];
            return (
              <details
                key={stage.key}
                className={`card rv${approved.has(i) ? ' done' : ''}`}
                data-stage={i}
                open={open.has(i)}
                onToggle={(event) => {
                  setStageOpen(i, event.currentTarget.open);
                }}
              >
                <summary>
                  <span className="n" style={{ background: GAME_COLORS[stage.gameId] }}>
                    {stage.n}
                  </span>
                  <span>
                    <b>
                      {text?.goal} · {text?.name}
                    </b>
                    <small>{countText(stage.gameId, unit)}</small>
                  </span>
                  <span className="chev">‹</span>
                </summary>
                <div className="body">
                  <StageBody gameId={stage.gameId} unit={unit} />
                  <button
                    type="button"
                    className="btn alt ok-btn"
                    aria-pressed={approved.has(i)}
                    onClick={() => {
                      toggleApproved(i);
                    }}
                  >
                    {approved.has(i) ? t('createUnit.review.approvedOne') : t('createUnit.review.approve')}
                  </button>
                </div>
              </details>
            );
          })}
        </div>
        <div className="err" aria-live="polite">
          {error}
        </div>
        <div className="bar2">
          <button type="button" className="btn alt" onClick={onBack}>
            {t('createUnit.review.back')}
          </button>
          <span>
            {approved.size < total
              ? t('createUnit.review.left', { count: total - approved.size })
              : t('createUnit.review.allApproved')}
          </span>
          <button type="button" className="btn" disabled={approved.size < total} onClick={checkUnit}>
            {t('createUnit.review.toAssign')}
          </button>
        </div>
      </div>
    </ReviewContext>
  );
}
