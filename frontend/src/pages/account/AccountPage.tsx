import type { AddressForm, SessionResponse } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { isApiError } from '../../api/http.ts';
import { meQuery, useUpdateMe } from '../../api/me.ts';
import { sessionQuery, useSessionActions } from '../../api/session.ts';
import { homeFor } from '../../app/session-routes.ts';
import { BeeNameInput } from '../../components/BeeNameInput.tsx';
import { keepTabInside } from '../../components/focus-trap.ts';
import {
  ArrowForwardIcon,
  GlobeIcon,
  HelpIcon,
  HiveIcon,
  LogoutIcon,
  MoonIcon,
  PersonIcon,
  ReplayIcon,
  SoundIcon,
  SpeechIcon,
  SunIcon,
} from '../../components/icons.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useThemeSwitch } from '../../hooks/use-theme-switch.ts';
import { ADDRESS_FORMS } from '../../i18n/address.ts';
import { keepLang } from '../../i18n/choose-lang.ts';
import { DEFAULT_LANG, STUDENT_LANGS } from '../../i18n/languages.ts';
import { savedBeeName } from '../../queenb/bee-name.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import { useSound } from '../../sound/sound-context.ts';
import entry from '../../styles/entry.css?inline';
import { SKY_PAGE, sheets } from '../../styles/sheets.ts';
import { LoadingPage } from '../LoadingPage.tsx';
import { Sky } from '../../components/SkyDecor.tsx';

const SHEETS = [...SKY_PAGE, sheets.says, entry];

/** /account: the settings of whoever is signed in, a student or a teacher */
export function AccountPage() {
  usePageStyles(SHEETS);
  const { t } = useTranslation();
  const session = useQuery(sessionQuery());
  const [signedOut, setSignedOut] = useState(false);
  if (session.data === null)
    return signedOut ? (
      <Navigate to="/login" replace state={{ signedOut: true }} />
    ) : (
      <Navigate to="/login?expired=1" replace />
    );
  if (session.data === undefined) {
    if (session.isPending) return <LoadingPage />;
    return (
      <Frame>
        <p role="alert">{t('login.unavailable')}</p>
        <button className="btn wide" type="button" onClick={() => void session.refetch()}>
          {t('login.retry')}
        </button>
      </Frame>
    );
  }
  if (session.data.addressForm === null) return <Navigate to="/welcome" replace />;
  return <Settings user={session.data} onSigningOut={setSignedOut} />;
}

function Frame({
  children,
  inert = false,
  over,
}: {
  children: ReactNode;
  inert?: boolean;
  /** A dialog over the page, outside what it makes inert */
  over?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="entry">
      <title>{t('account.pageTitle')}</title>
      <Sky />
      <main className="entry-main" inert={inert}>
        <section className="entry-card account-card">{children}</section>
      </main>
      {over}
    </div>
  );
}

/** A row of the settings: its icon, its name, and what changes it */
function Row({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: (labelId: string) => ReactNode;
}) {
  const id = useId();
  return (
    <li className="setting">
      <span className="setting-icon">{icon}</span>
      <span className="setting-label" id={id}>
        {label}
      </span>
      {children(id)}
    </li>
  );
}

/**
 * A student's name for her bee, saved when she leaves the field or presses Enter. Emptied, she is QueenB again. A name
 * the server refuses (a way to reach someone) goes back to the saved one
 */
function BeeNameRow({ saved, onFailed }: { saved: string | null; onFailed: (failed: boolean) => void }) {
  const { t } = useTranslation();
  const { mutateAsync: saveMe, isPending } = useUpdateMe();
  const [typed, setTyped] = useState(saved ?? '');
  const hintId = useId();
  async function save() {
    const name = savedBeeName(typed);
    setTyped(name ?? '');
    if (name === saved || isPending) return;
    onFailed(false);
    try {
      await saveMe({ beeName: name });
    } catch {
      setTyped(saved ?? '');
      onFailed(true);
    }
  }
  return (
    <Row icon={<HiveIcon />} label={t('account.beeName')}>
      {(labelId) => (
        <span className="bee-name-field">
          <BeeNameInput
            id={`${labelId}-input`}
            labelledBy={labelId}
            describedBy={hintId}
            value={typed}
            onChange={setTyped}
            onDone={() => void save()}
          />
          <span id={hintId} className="bee-name-hint">
            {t('account.beeNameHint')}
          </span>
        </span>
      )}
    </Row>
  );
}

/** Radio buttons that look like one segmented control */
function Segments<T extends string>({
  labelId,
  name,
  value,
  options,
  wide = false,
  disabled = false,
  onChange,
}: {
  labelId: string;
  name: string;
  value: T | null;
  options: readonly { value: T; label: ReactNode; lang?: string }[];
  wide?: boolean;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-labelledby={labelId} className={wide ? 'seg is-wide' : 'seg'}>
      {options.map((option) => (
        <label key={option.value} lang={option.lang}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={disabled}
            onChange={() => {
              onChange(option.value);
            }}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function Settings({
  user,
  onSigningOut,
}: {
  user: SessionResponse;
  onSigningOut: (signingOut: boolean) => void;
}) {
  const { t, i18n } = useTranslation();
  const actions = useSessionActions();
  const { dark, setDark } = useThemeSwitch();
  const { muted, toggleMuted } = useSound();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  const logoutRef = useRef<HTMLButtonElement>(null);
  const student = user.role === 'student';
  /* A student's QueenB, as she dressed her; a teacher has none */
  const player = useQuery({ ...meQuery(), enabled: student });
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;

  async function changeForm(addressForm: AddressForm) {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await actions.setAddressForm({ addressForm });
    } catch (reason) {
      /* A session that ended goes back to the login (AccountPage) */
      if (!isApiError(reason, 401)) setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Frame
      inert={asking}
      over={
        asking && (
          <ConfirmLogout
            onCancel={() => {
              setAsking(false);
              /* Once the page is no longer inert */
              requestAnimationFrame(() => logoutRef.current?.focus());
            }}
            onSigningOut={onSigningOut}
          />
        )
      }
    >
      <div className="account-head">
        <h1>{t('login.account')}</h1>
        <span className={student ? 'avatar bee' : 'avatar'} aria-hidden="true">
          {student ? player.data && <QueenB look={player.data.beeLook} still decorative /> : <PersonIcon />}
        </span>
        <p className="account-name">
          <bdi>{user.displayName}</bdi>
        </p>
      </div>
      <ul className="settings">
        {student && player.data && <BeeNameRow saved={player.data.beeName} onFailed={setFailed} />}
        <Row icon={<SpeechIcon />} label={t('account.address')}>
          {(labelId) => (
            <Segments
              labelId={labelId}
              name="address"
              wide
              value={user.addressForm}
              disabled={saving}
              options={ADDRESS_FORMS.map((form) => ({ value: form, label: t(`account.form.${form}`) }))}
              onChange={(form) => void changeForm(form)}
            />
          )}
        </Row>
        <Row icon={<GlobeIcon />} label={t('common.language')}>
          {(labelId) => (
            <Segments
              labelId={labelId}
              name="language"
              value={STUDENT_LANGS.find((option) => option === lang) ?? null}
              options={STUDENT_LANGS.map((option) => ({
                value: option,
                label: t(`login.${option}`),
                lang: option,
              }))}
              onChange={(next) => {
                keepLang(next);
                void i18n.changeLanguage(next);
              }}
            />
          )}
        </Row>
        <Row icon={dark ? <MoonIcon /> : <SunIcon />} label={t('account.look')}>
          {(labelId) => (
            <Segments
              labelId={labelId}
              name="look"
              value={dark ? 'dark' : 'light'}
              options={[
                { value: 'light', label: t('account.light') },
                { value: 'dark', label: t('account.dark') },
              ]}
              onChange={(look) => {
                setDark(look === 'dark');
              }}
            />
          )}
        </Row>
        <Row icon={<SoundIcon />} label={t('account.sound')}>
          {(labelId) => (
            <button
              type="button"
              role="switch"
              className="switch"
              aria-labelledby={labelId}
              aria-checked={!muted}
              onClick={toggleMuted}
            />
          )}
        </Row>
        {student && (
          <li>
            <Link className="setting" to="/closet">
              <span className="setting-icon">
                <HiveIcon />
              </span>
              <span className="setting-label">{t('common.closet')}</span>
              <span className="setting-go">
                <ArrowForwardIcon />
              </span>
            </Link>
          </li>
        )}
        {student && (
          <li>
            <Link className="setting" to="/welcome?tour=1">
              <span className="setting-icon">
                <ReplayIcon />
              </span>
              <span className="setting-label">{t('account.tour')}</span>
              <span className="setting-go">
                <ArrowForwardIcon />
              </span>
            </Link>
          </li>
        )}
        <li>
          <details className="help">
            <summary className="setting">
              <span className="setting-icon">
                <HelpIcon />
              </span>
              <span className="setting-label">{t('account.help')}</span>
              <span className="setting-go">
                <ArrowForwardIcon />
              </span>
            </summary>
            <p>{t('account.helpText')}</p>
          </details>
        </li>
      </ul>
      {failed && <p role="alert">{t('account.failed')}</p>}
      <Link className="btn wide" to={homeFor(user)}>
        {student ? t('account.back') : t('account.backTeacher')}
      </Link>
      <div className="account-out">
        <button
          ref={logoutRef}
          type="button"
          className="btn danger wide"
          onClick={() => {
            setAsking(true);
          }}
        >
          <LogoutIcon />
          {t('login.logout')}
        </button>
      </div>
    </Frame>
  );
}

/** "Sign out?": the student says yes, or goes back to the settings (also with Escape) */
function ConfirmLogout({
  onCancel,
  onSigningOut,
}: {
  onCancel: () => void;
  onSigningOut: (signingOut: boolean) => void;
}) {
  const { t } = useTranslation();
  const actions = useSessionActions();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);
  async function signOut() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    /* Said before the session goes, so the login knows it was on purpose */
    onSigningOut(true);
    try {
      await actions.logout();
    } catch {
      onSigningOut(false);
      setFailed(true);
      setPending(false);
    }
  }
  return (
    <div className="scrim">
      {/* The dialog only passes keys on to its own handling (Escape, and Tab kept inside); every control in it is a
          real button, as in the chat (BuddyChat.tsx) */}
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
      <div
        className="confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !pending) onCancel();
          keepTabInside(event);
        }}
      >
        <h2 id={titleId}>{t('account.logoutAsk')}</h2>
        <p id={textId}>{t('account.logoutText')}</p>
        {failed && <p role="alert">{t('login.network')}</p>}
        <div className="confirm-actions">
          <button ref={cancelRef} type="button" className="btn alt" disabled={pending} onClick={onCancel}>
            {t('account.cancel')}
          </button>
          <button
            type="button"
            className="btn danger"
            disabled={pending}
            aria-busy={pending}
            onClick={() => void signOut()}
          >
            <LogoutIcon />
            {t('account.logoutYes')}
          </button>
        </div>
      </div>
    </div>
  );
}
