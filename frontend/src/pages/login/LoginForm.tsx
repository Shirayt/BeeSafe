import { useId, useRef, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { isApiError } from '../../api/http.ts';
import { useSessionActions } from '../../api/session.ts';

function failure(error: unknown) {
  if (isApiError(error, 400)) return 'login.badRequest';
  if (isApiError(error, 401)) return 'login.denied';
  if (isApiError(error, 429)) return 'login.limited';
  if (isApiError(error, 0)) return 'login.network';
  return 'login.unavailable';
}
type Issue = ReturnType<typeof failure> | 'login.invalid' | 'login.required';

export function LoginForm({ expired, duringGame }: { expired: boolean; duringGame: boolean }) {
  const { t } = useTranslation();
  const actions = useSessionActions();
  const idRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpId = useId();
  const credentials = issue === 'login.denied' || issue === 'login.badRequest';
  const idInvalid = credentials || issue === 'login.invalid';
  const passwordInvalid = credentials || issue === 'login.required';
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !idRef.current || !passwordRef.current) return;
    const idNumber = idRef.current.value;
    if (!/^\d{9}$/.test(idNumber)) {
      setIssue('login.invalid');
      idRef.current.focus();
      return;
    }
    if (!passwordRef.current.value) {
      setIssue('login.required');
      passwordRef.current.focus();
      return;
    }
    setPending(true);
    setIssue(null);
    try {
      await actions.login({ idNumber, password: passwordRef.current.value });
    } catch (error) {
      setIssue(failure(error));
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      onInput={() => {
        setIssue(null);
      }}
    >
      {expired && (
        <p role="status" className="note">
          {t(duringGame ? 'login.expiredGame' : 'login.expired')}
        </p>
      )}
      <label htmlFor="login-id">{t('login.id')}</label>
      <span id="login-hint" className="login-hint">
        {t('login.hint')}
      </span>
      <input
        id="login-id"
        name="username"
        ref={idRef}
        required
        type="text"
        autoComplete="username"
        inputMode="numeric"
        dir="ltr"
        pattern="[0-9]{9}"
        readOnly={pending}
        aria-invalid={idInvalid}
        aria-describedby={idInvalid ? 'login-hint login-error' : 'login-hint'}
      />
      <label htmlFor="login-password">{t('login.password')}</label>
      <div className="login-secret">
        <input
          id="login-password"
          dir="ltr"
          ref={passwordRef}
          name="password"
          autoComplete="current-password"
          required
          type={visible ? 'text' : 'password'}
          readOnly={pending}
          aria-invalid={passwordInvalid}
          aria-describedby={passwordInvalid ? 'login-error' : undefined}
        />
        <button
          type="button"
          className="login-eye"
          aria-label={visible ? t('login.hide') : t('login.show')}
          onClick={() => {
            setVisible(!visible);
          }}
        >
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M2 12Q12 -4 22 12Q12 28 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M3 3L21 21" />}
          </svg>
        </button>
      </div>
      {issue && (
        <p id="login-error" role="alert">
          {t(issue)}
        </p>
      )}
      {/* While it is busy the button says so and takes no second press */}
      <button type="submit" className="btn wide login-submit" disabled={pending} aria-busy={pending}>
        {pending ? t('login.busy') : t('login.submit')}
      </button>
      <div className="login-help">
        <button
          type="button"
          className="text-btn"
          aria-expanded={helpOpen}
          aria-controls={helpId}
          onClick={() => {
            setHelpOpen(!helpOpen);
          }}
        >
          {t('login.helpLink')}
        </button>
        <p id={helpId} hidden={!helpOpen}>
          {t('login.help')}
        </p>
      </div>
    </form>
  );
}
