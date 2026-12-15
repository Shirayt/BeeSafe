import type { FeedPostView } from '@beesafe/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEMO_CLASSES } from '../demo-classes.ts';
import { Modal } from '../../../components/Modal.tsx';

export interface AssignDialogProps {
  post: FeedPostView;
  /** The due date field starts with this (YYYY-MM-DD) */
  defaultDue: string;
  onClose: () => void;
  /** The due date field's value, as it was chosen */
  onAssign: (due: string) => void;
}

const [THIS_CLASS, NEXT_CLASS] = DEMO_CLASSES;

/** Assigning a unit from the feed to the teacher's class: her class (the next is not open yet) and the due date */
export function AssignDialog({ post, defaultDue, onClose, onAssign }: AssignDialogProps) {
  const { t } = useTranslation();
  const [due, setDue] = useState(defaultDue);
  return (
    <Modal id="mAssign" titleId="maT" onClose={onClose}>
      <div className="card">
        <h3 id="maT">{t('educatorFeed.assign.title')}</h3>
        <div className="hint" id="maSub">
          {t('educatorFeed.assign.sub', { title: post.title, who: post.authorName })}
        </div>
        <label htmlFor="maCls">{t('educatorFeed.assign.class')}</label>
        <select id="maCls">
          <option>
            {t('teacher.classOption', {
              className: t(THIS_CLASS.nameKey),
              students: t('teacher.students', { count: THIS_CLASS.students }),
            })}
          </option>
          <option disabled>{t('teacher.classSoon', { className: t(NEXT_CLASS.nameKey) })}</option>
        </select>
        <label htmlFor="maDue">{t('educatorFeed.assign.due')}</label>
        <input
          id="maDue"
          type="date"
          value={due}
          onChange={(event) => {
            setDue(event.target.value);
          }}
        />
        <div className="mrow">
          <button type="button" className="btn alt" onClick={onClose}>
            {t('teacher.cancel')}
          </button>
          <button
            type="button"
            className="btn"
            id="maGo"
            onClick={() => {
              onAssign(due);
            }}
          >
            {t('educatorFeed.post.assign')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
