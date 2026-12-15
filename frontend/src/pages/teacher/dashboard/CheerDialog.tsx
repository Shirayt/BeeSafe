import { STAGE_COUNT } from '@beesafe/shared';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../components/Modal.tsx';
import { defaultCheer } from './dashboard-state.ts';
import type { DemoStudent } from './demo-class.ts';

export interface CheerDialogProps {
  /** Who gets it: one student, or the selected ones */
  targets: readonly DemoStudent[];
  /** The ready-made cheers, with the name and stage tokens */
  cheers: readonly { label: string; text: string }[];
  tokens: { name: string; stage: string };
  onSend: (text: string) => void;
  onClose: () => void;
}

/** Writing a cheer: a ready-made one to start from, which the teacher can change. Each student gets it with her own name and stage */
export function CheerDialog({ targets, cheers, tokens, onSend, onClose }: CheerDialogProps) {
  const { t } = useTranslation();
  const [one] = targets;
  const single = targets.length === 1 ? (one ?? null) : null;
  const [template, setTemplate] = useState(() => defaultCheer(single));
  const [text, setText] = useState(() => cheers[defaultCheer(single)]?.text ?? '');
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  const send = () => {
    const trimmed = text.trim();
    if (trimmed) onSend(trimmed);
    else fieldRef.current?.focus();
  };

  return (
    <Modal id="modal" titleId="mt" onClose={onClose}>
      <div className="card">
        <h3 id="mt">{t('dashboard.cheer.title')}</h3>
        <div className="to" id="mto">
          {single
            ? t('dashboard.cheer.toOne', { name: single.name, done: single.done, total: STAGE_COUNT })
            : t('dashboard.cheer.toMany', { count: targets.length })}
        </div>
        <div className="tpl" id="tpl">
          {cheers.map(({ label, text: ready }, index) => (
            <button
              type="button"
              key={label}
              aria-pressed={index === template}
              onClick={() => {
                setTemplate(index);
                setText(ready);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          id="msg"
          ref={fieldRef}
          aria-label={t('dashboard.cheer.text')}
          maxLength={200}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
        <div className="hint" id="cheerHint">
          {t('dashboard.cheer.hint', { name: tokens.name, stage: tokens.stage })}
        </div>
        <div className="mrow">
          <button type="button" className="btn alt" id="mcancel" onClick={onClose}>
            {t('teacher.cancel')}
          </button>
          <button type="button" className="btn" id="msend" onClick={send}>
            {t('dashboard.cheer.send')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
