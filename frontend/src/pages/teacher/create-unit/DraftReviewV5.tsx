import { STAGES, type StageKey, type UnitV5 } from '@beesafe/shared';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../../content/content.ts';
import { ReviewDrawer, type EditRequest } from './ReviewDrawer.tsx';
import { at, editableTexts, editRootOf, stageOf, withValue, type Path } from './review-model.ts';
import {
  EditButton,
  KingdomReview,
  PhoneCaseReview,
  SwarmReview,
  TimeMachineReview,
  type InlineEditing,
  type StagePanelProps,
} from './ReviewStages.tsx';
import './draft-v5.css';

const PANELS: Record<StageKey, (props: StagePanelProps) => ReactNode> = {
  s1: PhoneCaseReview,
  s2: KingdomReview,
  s3: TimeMachineReview,
  s4: SwarmReview,
};

interface Props {
  unit: UnitV5;
  mock: boolean;
  approved: StageKey[];
  busy: boolean;
  onApprove: (keys: StageKey[]) => void;
  onChange: (unit: UnitV5) => void;
  /** A place the validator named, to show for editing; a new object each time, so the same place opens again */
  problem?: { path: string } | undefined;
  /** The draft's own actions at the end of the bar: back to the details, how many stages are approved, and save */
  actions: ReactNode;
}

/**
 * The review of a generated unit: its details at the top, the four stages as honeycomb steps, and one stage at a
 * time, its parts in small tabs. What is generated is shown as text. A pencil edits a single text in its row, and a
 * part with more texts in the editor over the page; only Save changes the unit. A stage changed after it was approved
 * waits for approval again. The bar at the bottom goes from stage to stage and approves them
 */
export function DraftReviewV5({ unit, mock, approved, busy, onApprove, onChange, problem, actions }: Props) {
  const { t } = useTranslation();
  const { data: names } = useContent('stages');
  const [current, setCurrent] = useState(0);
  const [tabs, setTabs] = useState<Partial<Record<StageKey, string>>>({});
  const [editing, setEditing] = useState<EditRequest>();
  /* The one text edited in its row, when a pencil asked for a single text */
  const [inline, setInline] = useState<{ path: Path; label: string }>();
  const stage = STAGES[current] ?? STAGES[0];

  /* The validator named a place: its stage, and the part it is in, open for editing with the focus on it. Once for
     each problem, as it comes */
  const [shownProblem, setShownProblem] = useState(problem);
  if (problem !== shownProblem) {
    setShownProblem(problem);
    if (problem) {
      const key = stageOf(problem.path.split('.'));
      const index = STAGES.findIndex((each) => each.key === key);
      if (index >= 0) setCurrent(index);
      const root = editRootOf(problem.path);
      if (at(unit, root) !== undefined)
        setEditing({ title: t('createUnit.review.fix'), paths: [root], focus: problem.path });
    }
  }

  const save = (changes: { path: readonly (string | number)[]; value: unknown }[]) => {
    const next = changes.reduce((draft, { path, value }) => withValue(draft, path, value), unit);
    onChange(next);
    const changed = new Set(changes.map(({ path }) => stageOf(path)));
    if (approved.some((key) => changed.has(key))) onApprove(approved.filter((key) => !changed.has(key)));
  };

  /* A single text is edited in its row, when the row can; more texts, or a part with no row of its own, in the
     editor. Counted by the texts there are, not by what kind of part it is */
  const edit = (request: EditRequest) => {
    const texts = editableTexts(unit, request.paths);
    const only = texts[0];
    if (request.inline && texts.length === 1 && only) {
      setEditing(undefined);
      setInline({ path: only, label: request.title });
    } else {
      setInline(undefined);
      setEditing(request);
    }
  };
  const inlineEditing: InlineEditing | undefined = inline && {
    ...inline,
    save: (text) => {
      if (text !== at(unit, inline.path)) save([{ path: inline.path, value: text }]);
      setInline(undefined);
    },
    cancel: () => {
      setInline(undefined);
    },
  };
  /* Another stage: a text left open in its row closes, unsaved */
  const go = (index: number) => {
    setInline(undefined);
    setCurrent(index);
  };

  const ok = approved.includes(stage.key);
  const last = current === STAGES.length - 1;
  const Panel = PANELS[stage.key];
  const details = t('createUnit.review.details');

  return (
    <div className="v5-review rv">
      <section className="card rv-overview" aria-label={details}>
        {mock && <p className="note">{t('createUnit.v5.mock')}</p>}
        <div className="rv-overview-head">
          <h1 dir="auto">{unit.title}</h1>
          <EditButton
            label={t('createUnit.review.editWhat', { what: details })}
            busy={busy}
            onClick={() => {
              setEditing({
                title: details,
                paths: [['title'], ['summary'], ...(unit.skills ? [['skills']] : [])],
              });
            }}
          />
        </div>
        <p className="rv-summary" dir="auto">
          {unit.summary}
        </p>
        {!!unit.skills?.length && (
          <details className="rv-skills-box">
            <summary>
              {t('createUnit.review.skills')}
              <span className="rv-count">{unit.skills.length}</span>
            </summary>
            <ul className="rv-skills">
              {unit.skills.map((skill, i) => (
                <li key={i} dir="auto">
                  {skill}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="card rv-stage" aria-label={names[current]?.name}>
        <nav className="rv-stepper" aria-label={t('createUnit.review.stages')}>
          <ol>
            {STAGES.map((each, i) => {
              const done = approved.includes(each.key);
              const name = names[i]?.name ?? each.key;
              return (
                <li key={each.key}>
                  <button
                    type="button"
                    className={i === current ? 'is-on' : done ? 'is-ok' : ''}
                    aria-current={i === current ? 'step' : undefined}
                    aria-label={done ? `${name} · ${t('createUnit.review.approvedOne')}` : name}
                    onClick={() => {
                      go(i);
                    }}
                  >
                    <span className="rv-hex" aria-hidden="true">
                      {done ? '✓' : each.n}
                    </span>
                    <span className="rv-step-name">{name}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <Panel
          key={stage.key}
          unit={unit}
          busy={busy}
          edit={edit}
          inline={inlineEditing}
          tab={tabs[stage.key]}
          onTab={(tab) => {
            setInline(undefined);
            setTabs((old) => ({ ...old, [stage.key]: tab }));
          }}
        />
      </section>

      <div className="bar2 rv-bar">
        <div className="rv-bar-stage">
          <button
            type="button"
            className="btn alt"
            disabled={current === 0}
            onClick={() => {
              go(current - 1);
            }}
          >
            {t('createUnit.review.prev')}
          </button>
          {ok ? (
            <>
              <button
                type="button"
                className="btn alt ok-btn"
                aria-pressed="true"
                disabled={busy}
                onClick={() => {
                  onApprove(approved.filter((key) => key !== stage.key));
                }}
              >
                {t('createUnit.review.approvedOne')}
              </button>
              {!last && (
                <button
                  type="button"
                  className="btn alt"
                  onClick={() => {
                    go(current + 1);
                  }}
                >
                  {t('createUnit.review.next')}
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                onApprove([...approved, stage.key]);
                if (!last) go(current + 1);
              }}
            >
              {t(last ? 'createUnit.review.approve' : 'createUnit.review.approveNext')}
            </button>
          )}
        </div>
        <div className="rv-bar-draft">{actions}</div>
      </div>

      {editing && (
        <ReviewDrawer
          key={JSON.stringify(editing.paths)}
          unit={unit}
          request={editing}
          onSave={save}
          onClose={() => {
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}
