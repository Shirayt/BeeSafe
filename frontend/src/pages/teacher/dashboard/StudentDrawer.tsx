import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { keepTabInside } from '../../../components/focus-trap.ts';
import { useFormat } from '../../../i18n/format.ts';
import { statusOf, type DemoStudent } from './demo-class.ts';

export interface StudentDrawerProps {
  /** The student shown; it stays after the drawer closes, so it does not empty while it slides away */
  student: DemoStudent | null;
  open: boolean;
  cheers: readonly string[];
  stageNames: readonly string[];
  daysAgo: (days: number | null) => string;
  onClose: () => void;
  onCheer: (id: number) => void;
}

/** One student's stages and cheers, in a drawer at the side. Only stages and dates: what she answered is not kept */
export function StudentDrawer({
  student,
  open,
  cheers,
  stageNames,
  daysAgo,
  onClose,
  onCheer,
}: StudentDrawerProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    keepTabInside(event);
  };

  const status = student ? statusOf(student) : null;
  return (
    <>
      {/* The dark cover only closes on a click; the keyboard closes the drawer with Escape */}
      {/* eslint-disable-next-line jsx-a11y-x/no-static-element-interactions, jsx-a11y-x/click-events-have-key-events */}
      <div className={open ? 'scrim on' : 'scrim'} id="scrim" onClick={onClose} />
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
      <aside
        className={open ? 'drawer on' : 'drawer'}
        id="drawer"
        aria-label={t('dashboard.drawer.label')}
        aria-hidden={!open}
        inert={!open}
        onKeyDown={onKeyDown}
      >
        <button
          type="button"
          className="x"
          id="dx"
          ref={closeRef}
          aria-label={t('common.close')}
          onClick={onClose}
        >
          ×
        </button>
        <div id="dbody">
          {student && status && (
            <>
              <div className="dh">
                <i style={{ background: student.color }}>{student.name.charAt(0)}</i>
                <div>
                  <h2>{student.name}</h2>
                  <span className={`st ${status}`}>{t(`dashboard.status.${status}`)}</span> ·{' '}
                  <span dir="ltr">{t('common.xp', { xp: student.xp })}</span>
                </div>
              </div>
              <h3 className="drawer-progress">{t('dashboard.drawer.progress')}</h3>
              <ul className="tl">
                {stageNames.map((name, stage) => {
                  const finished = stage < student.done;
                  const going = stage === student.done && student.inProgress;
                  const date = student.dates[stage];
                  return (
                    <li key={name}>
                      <span className={finished ? 'b d' : going ? 'b p' : 'b'}>
                        {finished ? '✓' : stage + 1}
                      </span>
                      <span>
                        <b>{name}</b>
                        <small>
                          {finished
                            ? t('dashboard.drawer.done')
                            : going
                              ? t('dashboard.drawer.inProgress')
                              : t('dashboard.drawer.notYet')}
                        </small>
                      </span>
                      <span className="drawer-date">
                        {finished && date ? format.date(date, { day: 'numeric', month: 'numeric' }) : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="hist">
                <b>{t('dashboard.drawer.lastActive')}</b> {daysAgo(student.last)}
                <br />
                <b>{t('dashboard.drawer.cheersSent')}</b>{' '}
                {cheers.length > 0
                  ? cheers.map((text, index) => (
                      // The same text can be sent twice, and the list only grows
                      // eslint-disable-next-line @eslint-react/no-array-index-key
                      <span key={index}>
                        {index > 0 && <br />}
                        {text}
                      </span>
                    ))
                  : t('dashboard.drawer.noCheers')}
              </div>
              <p className="drawer-note">{t('dashboard.drawer.privacy')}</p>
              <button
                type="button"
                className="btn drawer-cheer"
                data-cheer={student.id}
                onClick={() => {
                  onCheer(student.id);
                }}
              >
                {t('dashboard.drawer.sendCheer', { name: student.name })}
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
