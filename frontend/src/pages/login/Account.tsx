import type { AddressForm, SessionResponse } from '@beesafe/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { homeFor } from '../../app/session-routes.ts';
import { useTranslation } from 'react-i18next';
import { useSessionActions } from '../../api/session.ts';
import { isApiError } from '../../api/http.ts';

export function Account({ user, onLogout }: { user: SessionResponse; onLogout: () => void }) {
  const { t } = useTranslation();
  const actions = useSessionActions();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<'login.failed' | 'login.network' | null>(null);
  const first = user.addressForm === null;
  async function change(addressForm?: AddressForm) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      if (addressForm) {
        await actions.setAddressForm({ addressForm });
        setEditing(false);
      } else {
        await actions.logout();
        onLogout();
      }
    } catch (reason) {
      if (!isApiError(reason, 401)) setError(addressForm ? 'login.failed' : 'login.network');
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="tw:grid tw:gap-4 tw:text-center">
      {first || editing ? (
        <>
          <h1 tabIndex={-1}>{t('login.prompt')}</h1>
          <p className="tw:my-0 tw:text-soft">{t('login.info')}</p>
          {(['feminine', 'masculine', 'neutral'] as const).map((value) => (
            <button
              key={value}
              className="btn alt"
              type="button"
              aria-pressed={user.addressForm === value}
              disabled={pending}
              onClick={() => void change(value)}
            >
              {value === 'neutral' && first ? t('login.skip') : t(`login.${value}`)}
            </button>
          ))}
          {!first && (
            <button
              type="button"
              className="login-link"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
            >
              {t('login.cancel')}
            </button>
          )}
        </>
      ) : (
        <>
          <h1 tabIndex={-1}>{t('login.account')}</h1>
          <bdi>{user.displayName}</bdi>
          <Link className="btn alt" to={homeFor(user)}>
            {t('login.continue')}
          </Link>
          <button
            className="btn"
            type="button"
            disabled={pending}
            onClick={() => {
              setEditing(true);
            }}
          >
            {t('login.settings')}
          </button>
        </>
      )}
      {error && <p role="alert">{t(error)}</p>}
      <button className="login-link" type="button" disabled={pending} onClick={() => void change()}>
        {t('login.logout')}
      </button>
    </div>
  );
}
