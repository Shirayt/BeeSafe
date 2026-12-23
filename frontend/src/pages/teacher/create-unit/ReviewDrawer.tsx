import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { at, isFixed, pathName, withValue, type Path } from './review-model.ts';

export interface EditRequest {
  /** What is edited, said at the drawer's top */
  title: string;
  /** The parts of the unit it edits: every text in them, as the form before this one had them */
  paths: Path[];
  /** A place to give the focus to when it opens: the field the validator named */
  focus?: string;
  /** The row that asks can edit a single text in its place: then one text is edited there, not in the editor */
  inline?: boolean;
}

/** The label of a field: its own name, translated, and its place in a list */
function useLabel() {
  const { t } = useTranslation();
  return (key: string) => t(`createUnit.v5.fields.${key}`, { defaultValue: key });
}

/**
 * Every text in `value`, as a field to edit, in the order of the unit. Lists of texts are numbered; a list of parts
 * has a box for each. IDs, references and the catalog's names are not texts, and are not shown
 */
function Fields({
  value,
  path,
  name,
  onSet,
}: {
  value: unknown;
  path: Path;
  /** The key it is under, for its label */
  name: string;
  onSet: (path: Path, text: string) => void;
}): ReactNode {
  const label = useLabel();
  if (typeof value === 'string') {
    if (isFixed(path)) return null;
    return (
      <label className="rv-field">
        <span>{name}</span>
        <textarea
          dir="auto"
          data-p={pathName(path)}
          value={value}
          rows={Math.min(6, Math.max(1, Math.ceil(value.length / 60)))}
          onChange={(event) => {
            onSet(path, event.target.value);
          }}
        />
      </label>
    );
  }
  if (!value || typeof value !== 'object') return null;
  const list = Array.isArray(value);
  const entries = Object.entries(value as Record<string, unknown>);
  const key = [...path].reverse().find((part) => typeof part === 'string') ?? '';
  return entries.map(([k, child]) => {
    const childPath = [...path, list ? Number(k) : k];
    const childName = list ? `${label(key)} ${String(Number(k) + 1)}` : label(k);
    if (child && typeof child === 'object') {
      const inner = <Fields value={child} path={childPath} name={childName} onSet={onSet} />;
      return (
        <fieldset key={k} className="rv-group">
          <legend>{childName}</legend>
          {inner}
        </fieldset>
      );
    }
    return <Fields key={k} value={child} path={childPath} name={childName} onSet={onSet} />;
  });
}

/**
 * The dialog where a part of the unit with more than one text is edited: its fields, filled with what the unit has, and Save or Cancel.
 * Nothing changes in the unit before Save; Cancel, Escape or a click beside it leave it as it was. A native modal
 * <dialog>: the page behind it is inert, and the focus goes back where it was
 */
export function ReviewDrawer({
  unit,
  request,
  onSave,
  onClose,
}: {
  unit: unknown;
  request: EditRequest;
  /** The parts edited, each at its place, when something in them changed */
  onSave: (changes: { path: Path; value: unknown }[]) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const label = useLabel();
  const dialogRef = useRef<HTMLDialogElement>(null);
  /* Where the page was scrolled when the dialog opened: it is there again when the dialog closes */
  const scrollRef = useRef(0);
  const [drafts, setDrafts] = useState(() => request.paths.map((path) => structuredClone(at(unit, path))));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    scrollRef.current = window.scrollY;
    dialog.showModal();
    const field =
      (request.focus ? dialog.querySelector<HTMLElement>(`[data-p="${CSS.escape(request.focus)}"]`) : null) ??
      dialog.querySelector<HTMLElement>('textarea');
    field?.focus();
  }, [request.focus]);

  const set = (path: Path, text: string) => {
    const i = request.paths.findIndex((root) => root.every((part, n) => path[n] === part));
    const root = request.paths[i];
    if (!root) return;
    setDrafts((old) =>
      old.map((draft, n) => (n === i ? withValue(draft, path.slice(root.length), text) : draft)),
    );
  };

  const save = () => {
    const changes = request.paths
      .map((path, i) => ({ path, value: drafts[i] }))
      .filter(({ path, value }) => JSON.stringify(value) !== JSON.stringify(at(unit, path)));
    if (changes.length) onSave(changes);
    dialogRef.current?.close();
  };

  return (
    // In the middle of the page, over it dimmed: Esc, the close and cancel buttons and a click beside it close it unsaved
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className="rv-drawer"
      aria-labelledby="rvDrawerTitle"
      onClose={() => {
        const top = scrollRef.current;
        onClose();
        requestAnimationFrame(() => {
          window.scrollTo({ top });
        });
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
      }}
    >
      <form
        method="dialog"
        className="rv-drawer-card"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="rv-drawer-head">
          <h2 id="rvDrawerTitle">{request.title}</h2>
          <button
            type="button"
            className="rv-edit rv-close"
            aria-label={t('createUnit.review.close')}
            title={t('createUnit.review.close')}
            onClick={() => {
              dialogRef.current?.close();
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="rv-drawer-body">
          {request.paths.map((path, i) => {
            const key = [...path].reverse().find((part) => typeof part === 'string') ?? '';
            const last = path.at(-1);
            const name = typeof last === 'number' ? `${label(key)} ${String(last + 1)}` : label(key);
            return <Fields key={pathName(path)} value={drafts[i]} path={path} name={name} onSet={set} />;
          })}
        </div>
        <div className="rv-drawer-bar">
          <button type="submit" className="btn">
            {t('createUnit.review.save')}
          </button>
          <button
            type="button"
            className="btn alt"
            onClick={() => {
              dialogRef.current?.close();
            }}
          >
            {t('createUnit.review.cancel')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
