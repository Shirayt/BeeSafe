import { useRef, useState, type SubmitEvent } from 'react';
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
      <h1 tabIndex={-1}>{t('login.welcome')}</h1>
      {expired && <p role="status">{t(duringGame ? 'login.expiredGame' : 'login.expired')}</p>}
      <label htmlFor="login-id">{t('login.id')}</label>
      <span id="login-hint" className="tw:text-sm tw:text-soft">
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
      <div className="tw:relative">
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
      <button type="submit" className="btn tw:w-full tw:mt-6" disabled={pending}>
        {pending ? t('login.busy') : t('login.submit')}
      </button>
      <p className="tw:text-center tw:text-sm tw:text-soft tw:mt-6 tw:mb-0">{t('login.help')}</p>
    </form>
  );
}
