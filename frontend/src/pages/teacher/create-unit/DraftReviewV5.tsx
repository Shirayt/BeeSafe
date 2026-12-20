import { FIXED_STRINGS_V5, STAGES, type StageKey, type UnitV5 } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../../content/content.ts';
import './draft-v5.css';

interface Props {
  unit: UnitV5;
  mock: boolean;
  approved: StageKey[];
  busy: boolean;
  onApprove: (keys: StageKey[]) => void;
  onChange: (unit: UnitV5) => void;
}

export function DraftReviewV5({ unit, mock, approved, busy, onApprove, onChange }: Props) {
  const { t } = useTranslation();
  const { data: names } = useContent('stages');
  function fields(value: unknown, path: string[], key: string, stage?: StageKey): React.ReactNode {
    if (typeof value === 'string') {
      if (FIXED_STRINGS_V5.has(key) || FIXED_STRINGS_V5.has(path.filter((p) => !/^\d+$/.test(p)).join('.')))
        return null;
      return (
        <label className="fld">
          {t(`createUnit.v5.fields.${key}`, { defaultValue: key })}
          <textarea
            dir="auto"
            disabled={busy}
            data-p={path.join('.')}
            value={value}
            rows={2}
            onChange={(e) => {
              const copy = structuredClone(unit);
              let obj: unknown = copy;
              for (const part of path.slice(0, -1)) obj = (obj as Record<string, unknown>)[part];
              (obj as Record<string, unknown>)[path.at(-1) ?? key] = e.target.value;
              onChange(copy);
              if (stage) onApprove(approved.filter((k) => k !== stage));
            }}
          />
        </label>
      );
    }
    if (!value || typeof value !== 'object') return null;
    const data = value as Record<string, unknown>;
    const index = (id: unknown) => unit.s1.items.findIndex((item) => item.id === id) + 1;
    return (
      <>
        {typeof data.flag === 'boolean' && (
          <b>{t(data.flag ? 'createUnit.v5.danger' : 'createUnit.v5.safe')}</b>
        )}
        {data.a && data.b ? (
          <b>
            {index(data.a)} ↔ {index(data.b)}
          </b>
        ) : null}
        {Object.entries(data).map(([k, v]) => {
          const list = Array.isArray(value);
          const child = fields(v, [...path, k], list ? key : k, stage);
          return child ? (
            <div key={k} className={list ? 'v5-entry' : ''}>
              {list && (
                <strong>
                  {t(`createUnit.v5.fields.${key}`, { defaultValue: key })} {Number(k) + 1}
                </strong>
              )}
              {child}
            </div>
          ) : null;
        })}
      </>
    );
  }
  return (
    <div className="v5-review">
      <div className="card form">
        {mock && <p className="note">{t('createUnit.v5.mock')}</p>}
        {fields(unit.title, ['title'], 'title')}
        {fields(unit.summary, ['summary'], 'summary')}
        {fields(unit.skills, ['skills'], 'skills')}
      </div>
      {STAGES.map((s, i) => {
        const ok = approved.includes(s.key);
        return (
          <details className="card rv" key={s.key} open={!ok}>
            <summary>
              <span className="n">{s.n}</span>
              <b>{names[i]?.name}</b>
              {ok ? ' ✓' : ''}
            </summary>
            <div className="body">
              {fields(unit[s.key], [s.key], s.key, s.key)}
              <button
                type="button"
                disabled={busy}
                className="btn alt ok-btn"
                aria-pressed={ok}
                onClick={() => {
                  onApprove(ok ? approved.filter((k) => k !== s.key) : [...approved, s.key]);
                }}
              >
                {t(ok ? 'createUnit.review.approvedOne' : 'createUnit.review.approve')}
              </button>
            </div>
          </details>
        );
      })}
    </div>
  );
}
