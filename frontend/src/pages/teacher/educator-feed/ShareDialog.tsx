import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { unitsQuery } from '../../../api/units.ts';
import { DEFAULT_LANG } from '../../../i18n/languages.ts';
import { Modal } from '../../../components/Modal.tsx';

/** The longest a teacher's line about her unit can be */
const SAY_MAX_LENGTH = 180;

export interface ShareDialogProps {
  /** The unit is being published */
  busy: boolean;
  onClose: () => void;
  onShare: (share: { unitId: string; say: string }) => void;
}

/** Sharing one of the teacher's own units in the feed, with a line about how it went in her class */
export function ShareDialog({ busy, onClose, onShare }: ShareDialogProps) {
  const { t, i18n } = useTranslation();
  const { data: units } = useSuspenseQuery(unitsQuery(i18n.resolvedLanguage ?? DEFAULT_LANG));
  const mine = units.filter((view) => view.mine);
  const [picked, setPicked] = useState(mine[0]?.unit.id ?? '');
  const [say, setSay] = useState('');
  return (
    <Modal id="mShare" titleId="msT" onClose={onClose}>
      <div className="card">
        <h3 id="msT">{t('educatorFeed.share.title')}</h3>
        <div className="hint">{t('educatorFeed.share.hint')}</div>
        <div className="pick" id="msPick">
          {mine.length > 0 ? (
            mine.map(({ unit }) => (
              // The label's text is in the span next to the radio button, which the rule does not look into
              // eslint-disable-next-line jsx-a11y-x/label-has-associated-control
              <label key={unit.id}>
                <input
                  type="radio"
                  name="u"
                  value={unit.id}
                  checked={unit.id === picked}
                  onChange={() => {
                    setPicked(unit.id);
                  }}
                />
                <span>
                  <b>{unit.title}</b>
                  <br />
                  <small>{unit.summary}</small>
                </span>
              </label>
            ))
          ) : (
            <div className="hint no-units">
              {t('educatorFeed.share.noUnits')}{' '}
              <Link to="/teacher/create-unit">{t('educatorFeed.share.toCreate')}</Link> ·{' '}
              {t('educatorFeed.share.afterApproval')}
            </div>
          )}
        </div>
        <label htmlFor="msSay">{t('educatorFeed.share.say')}</label>
        <textarea
          id="msSay"
          maxLength={SAY_MAX_LENGTH}
          placeholder={t('educatorFeed.share.sayExample')}
          value={say}
          onChange={(event) => {
            setSay(event.target.value);
          }}
        />
        <div className="mrow">
          <button type="button" className="btn alt" onClick={onClose}>
            {t('teacher.cancel')}
          </button>
          <button
            type="button"
            className="btn"
            id="msGo"
            disabled={mine.length === 0 || busy}
            onClick={() => {
              onShare({ unitId: picked, say: say.trim() });
            }}
          >
            {t('educatorFeed.share.submit')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
