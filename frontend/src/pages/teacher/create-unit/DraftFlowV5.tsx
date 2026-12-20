import { GENERATION_AGE_GROUPS, STAGES, type StageKey, type UnitV5, type UnitViewV5 } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { isApiError } from '../../../api/http.ts';
import { queryKeys } from '../../../api/query-keys.ts';
import {
  generateUnitV5,
  myDraftsV5,
  useCreateUnitV5,
  useUpdateUnitV5,
  validateUnitV5,
} from '../../../api/units.ts';
import { useContent } from '../../../content/content.ts';
import { useContentLang } from '../../../i18n/content-lang.ts';
import { stagePath } from '../../stage/stage-pages.ts';
import { AGES } from './create-unit.ts';
import { DetailsStep, type DetailsStepProps } from './DetailsStep.tsx';
import { Steps } from './Steps.tsx';
import { DraftReviewV5 } from './DraftReviewV5.tsx';

function editable(view: UnitViewV5): UnitV5 {
  const { id: _id, n: _n, demo: _demo, mine: _mine, ...unit } = view.unit;
  return unit;
}

export function DraftFlowV5({ onNew }: { onNew: () => void }) {
  const { t } = useTranslation();
  const lang = useContentLang() === 'ar' ? 'ar' : 'he';
  const { data: stageTexts } = useContent('stages');
  const drafts = useQuery({
    queryKey: [...queryKeys.units.lists, 'my-drafts-v5'],
    queryFn: ({ signal }) => myDraftsV5(signal),
  });
  const create = useCreateUnitV5();
  const update = useUpdateUnitV5();
  const [unit, setUnit] = useState<UnitV5>();
  const [saved, setSaved] = useState<UnitViewV5>();
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [approved, setApproved] = useState<StageKey[]>([]);
  const [mock, setMock] = useState(false);
  const pendingRef = useRef<AbortController | null>(null);
  useEffect(() => () => pendingRef.current?.abort(), []);
  const stage = preview ? 3 : unit ? 2 : 1;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);

  function review(view: UnitViewV5) {
    setUnit(editable(view));
    setSaved(view);
    setConflict(false);
    setError('');
    setPreview(false);
    setApproved([]);
  }
  const generate = async ({ topic, keys, age }: Parameters<DetailsStepProps['onGenerate']>[0]) => {
    if (pendingRef.current) return;
    const controller = new AbortController();
    pendingRef.current = controller;
    setBusy(true);
    setError('');
    try {
      const ageGroup = GENERATION_AGE_GROUPS[AGES.findIndex((a) => a.id === age)];
      if (!ageGroup) throw new Error('Missing age group');
      const response = await generateUnitV5(
        { topic, lang, ageGroup, ...(keys ? { instructions: keys } : {}) },
        controller.signal,
      );
      setMock(response.provider === 'mock');
      setUnit(response.draft);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          t(
            isApiError(e, 429)
              ? 'createUnit.v5.limit'
              : isApiError(e, 400)
                ? 'createUnit.v5.invalid'
                : 'createUnit.v5.failed',
          ),
        );
    } finally {
      pendingRef.current = null;
      setBusy(false);
    }
  };
  async function save() {
    if (!unit || busy || conflict || approved.length !== STAGES.length) return;
    setBusy(true);
    setError('');
    try {
      const check = await validateUnitV5(unit);
      if (!check.ok) {
        const first = check.problems[0];
        if (first) {
          const field = document.querySelector<HTMLTextAreaElement>(
            '[data-p="' + CSS.escape(first.path) + '"]',
          );
          const details = field?.closest('details');
          if (details) details.open = true;
          field?.focus();
        }
        setError(t('createUnit.v5.problem', { path: first?.path, code: first?.code }));
        return;
      }
      if (saved && !saved.revision) throw new Error('Missing revision');
      const result = saved?.revision
        ? await update.mutateAsync({ unitId: saved.unit.id, unit, revision: saved.revision })
        : await create.mutateAsync(unit);
      setSaved(result);
      setPreview(true);
    } catch (e) {
      if (isApiError(e, 'unit_changed')) {
        setConflict(true);
        setError(t('createUnit.v5.conflict'));
      } else setError(t('app.saveFailed'));
    } finally {
      setBusy(false);
    }
  }
  async function reload() {
    if (!saved) return;
    setBusy(true);
    try {
      const latest = await drafts.refetch();
      const view = latest.data?.find((v) => v.unit.id === saved.unit.id);
      if (latest.isError || !view) setError(t('createUnit.v5.failed'));
      else review(view);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="wrap">
      <Steps step={stage} />
      {!unit ? (
        <section className="view on">
          <DetailsStep
            topicError={error}
            busy={busy}
            templates={busy ? STAGES.map(() => 'work') : []}
            message={busy ? t('createUnit.v5.making') : ''}
            onTopicChange={() => {
              setError('');
            }}
            onGenerate={(details) => {
              void generate(details);
            }}
          />
          {drafts.isError && <p role="alert">{t('createUnit.v5.failed')}</p>}
          {!!drafts.data?.length && (
            <div className="card form v5-saved">
              <h2>{t('createUnit.v5.mine')}</h2>
              <div className="sugg">
                {drafts.data.map((view) => (
                  <button
                    type="button"
                    key={view.unit.id}
                    disabled={busy}
                    onClick={() => {
                      review(view);
                    }}
                  >
                    {view.unit.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : preview && saved ? (
        <section className="card form v5-saved">
          <h1>{unit.title}</h1>
          <p className="note">{t('createUnit.v5.saved')}</p>
          <div className="v5-links">
            {STAGES.map((s, i) => (
              <Link key={s.key} className="btn alt" to={stagePath(saved.unit.id, s.n)}>
                {stageTexts[i]?.name}
              </Link>
            ))}
          </div>
          <div className="bar2">
            <button
              type="button"
              className="btn alt"
              onClick={() => {
                review(saved);
              }}
            >
              {t('createUnit.v5.edit')}
            </button>
            <button type="button" className="btn" onClick={onNew}>
              {t('createUnit.form.title')}
            </button>
          </div>
        </section>
      ) : (
        <section className="view on">
          <DraftReviewV5
            unit={unit}
            mock={mock}
            approved={approved}
            onApprove={setApproved}
            busy={busy}
            onChange={setUnit}
          />
          {error && (
            <p role="alert" className="note">
              {error}
            </p>
          )}
          <div className="bar2">
            <button className="btn alt" type="button" disabled={busy} onClick={onNew}>
              {t('createUnit.review.back')}
            </button>
            <span>{t('createUnit.review.approved', { n: approved.length, total: STAGES.length })}</span>
            {conflict ? (
              <button
                className="btn"
                type="button"
                disabled={busy}
                onClick={() => {
                  void reload();
                }}
              >
                {t('createUnit.v5.reload')}
              </button>
            ) : (
              <button
                className="btn"
                type="button"
                disabled={busy || approved.length !== STAGES.length}
                onClick={() => {
                  void save();
                }}
              >
                {t('createUnit.v5.save')}
              </button>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
