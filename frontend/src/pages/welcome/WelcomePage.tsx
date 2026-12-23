import {
  BEE_SLOTS,
  WELCOME_STEPS,
  type AddressForm,
  type BeeSlot,
  type SessionResponse,
  type UpdatePlayerRequest,
  type WelcomeStep,
} from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { isApiError } from '../../api/http.ts';
import { useUpdateMe } from '../../api/me.ts';
import { sessionQuery, useSessionActions } from '../../api/session.ts';
import { homeFor } from '../../app/session-routes.ts';
import { BeeSafeLogo } from '../../components/BeeSafeLogo.tsx';
import { ArrowBackIcon, ArrowForwardIcon, CheckIcon } from '../../components/icons.tsx';
import { QueenSays } from '../../components/QueenSays.tsx';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useTyping } from '../../hooks/use-typing.ts';
import { formOf } from '../../i18n/address.ts';
import { savedBeeName } from '../../queenb/bee-name.ts';
import type { Expression } from '../../queenb/drawing.ts';
import type { FullLook } from '../../queenb/items.ts';
import { useBee } from '../../queenb/use-bee.ts';
import entry from '../../styles/entry.css?inline';
import { SKY_PAGE, sheets } from '../../styles/sheets.ts';
import { LoadingPage } from '../LoadingPage.tsx';
import { Sky } from '../../components/SkyDecor.tsx';
import { DRESSED_SLOTS, openItems, type DressTab, type Tile } from './welcome-items.ts';
import { AddressStep, DiscoverStep, DressStep, LanguageStep, ReadyStep } from './WelcomeSteps.tsx';

const SHEETS = [...SKY_PAGE, sheets.says, entry];

const STEPS = ['language', 'address', 'dress', 'discover', 'start'] as const;
type Step = (typeof STEPS)[number];
/* A teacher's first sign-in asks only the language and the way to be spoken to; QueenB waits for the map */
const TEACHER_STEPS = ['language', 'address'] as const satisfies readonly Step[];

/**
 * /welcome: QueenB meets the student, in five steps, before the first map. She asks the language and the way to be
 * spoken to, is dressed, tells what BeeSafe is, is given a name, and sets off. What is chosen is saved as the student
 * goes on, so a student who leaves comes back to the furthest step she reached: the language and the way to be spoken
 * to are saved when chosen, and after them the step reached (`welcomeStep`) and her look when the dressing step is
 * left. Her name and the end of the welcome (`beeChosen`) are saved at its end. A student from before `welcomeStep`
 * comes back to the dressing, as before. ?tour=1 goes through it again from the settings; the separate chat bee is
 * not here, so only one QueenB is on the page
 */
export function WelcomePage() {
  usePageStyles(SHEETS);
  const session = useQuery(sessionQuery());
  const [signingOut, setSigningOut] = useState(false);
  if (session.data === null)
    return (
      <Navigate to={signingOut ? '/login' : '/login?expired=1'} replace state={{ signedOut: signingOut }} />
    );
  if (!session.data) return <LoadingPage />;
  return (
    <Suspense fallback={<LoadingPage />}>
      <Welcome user={session.data} onSigningOut={setSigningOut} />
    </Suspense>
  );
}

const sameLook = (a: FullLook, b: FullLook) => BEE_SLOTS.every((slot) => a[slot] === b[slot]);

function Welcome({
  user,
  onSigningOut,
}: {
  user: SessionResponse;
  onSigningOut: (signingOut: boolean) => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const bee = useBee();
  const { mutate: updateMe, mutateAsync: saveMe } = useUpdateMe();
  const actions = useSessionActions();
  /* Fixed when the page opens: which steps, where they start, and her look before, which skipping goes back to */
  const [setup] = useState(() => {
    const fresh = user.addressForm === null;
    const steps: readonly Step[] = user.role === 'teacher' && fresh ? TEACHER_STEPS : STEPS;
    const tour = params.has('tour');
    return {
      steps,
      first: tour || fresh ? 0 : steps.indexOf(bee.player.welcomeStep ?? 'dress'),
      before: bee.look,
      again: tour && bee.player.beeChosen,
    };
  });
  const { steps } = setup;
  const [index, setIndex] = useState(() => Math.max(setup.first, 0));
  const step = steps[index] ?? 'language';
  const [form, setForm] = useState<AddressForm | null>(user.addressForm);
  const [formPicked, setFormPicked] = useState(false);
  const [look, setLook] = useState<FullLook>(bee.look);
  const [beeName, setBeeName] = useState(bee.player.beeName ?? '');
  const student = user.role === 'student';
  /* The furthest step a student reached, to come back to; nothing is kept once the welcome was done */
  const reached = (next: Step): Pick<UpdatePlayerRequest, 'welcomeStep'> => {
    const saved = bee.player.welcomeStep;
    const known = WELCOME_STEPS.find((name): name is WelcomeStep => name === next);
    if (!student || bee.player.beeChosen || !known) return {};
    if (saved && WELCOME_STEPS.indexOf(saved) >= WELCOME_STEPS.indexOf(known)) return {};
    return { welcomeStep: known };
  };
  const [pops, setPops] = useState(0);
  const [tab, setTab] = useState<DressTab>('color');
  const [tile, setTile] = useState<Tile | null>(null);
  const [heard, setHeard] = useState<ReadonlySet<Tile>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const speak = formOf(form);

  const say =
    step === 'address' && formPicked && form
      ? t(`welcome.say.addressChosen.${form}`)
      : step === 'discover' && tile
        ? t(`welcome.discover.${tile}.say.${speak}`)
        : t(`welcome.say.${step}.${speak}`);
  const typing = useTyping(say);
  const expression: Expression =
    step === 'discover' ? (tile ? 'happy' : 'think') : step === 'address' && !formPicked ? 'happy' : 'joy';

  /* Each step starts at what QueenB says, read whole by a screen reader */
  const sayRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    sayRef.current?.focus();
  }, [index]);

  const dress = (changes: Partial<Record<BeeSlot, string>>) => {
    setLook((before) => ({ ...before, ...changes }) as FullLook);
    setPops((count) => count + 1);
  };
  const randomLook = () => {
    const changes: Partial<Record<BeeSlot, string>> = {};
    for (const slot of DRESSED_SLOTS) {
      const items = openItems(slot, bee.stats, bee.allOpen);
      const item = items[Math.floor(Math.random() * items.length)];
      if (item) changes[slot] = item.id;
    }
    dress(changes);
  };
  const goTo = (next: number) => {
    setFailed(false);
    setTile(null);
    setIndex(next);
  };

  async function goOn() {
    if (busy) return;
    setFailed(false);
    if (step === 'address') {
      if (!form) return;
      if (form !== user.addressForm) {
        setBusy(true);
        try {
          await actions.setAddressForm({ addressForm: form });
        } catch (reason) {
          /* A session that ended goes to the login (WelcomePage) */
          if (!isApiError(reason, 401)) setFailed(true);
          setBusy(false);
          return;
        }
        setBusy(false);
      }
    }
    const ahead = reached(steps[index + 1] ?? step);
    const lookChanged = step === 'dress' && !sameLook(look, bee.look);
    if (step !== 'start' && (lookChanged || ahead.welcomeStep))
      updateMe({ ...(lookChanged && { beeLook: look }), ...ahead });
    if (step === 'start') {
      setBusy(true);
      try {
        await saveMe({ beeLook: look, beeChosen: true, ...(student && { beeName: savedBeeName(beeName) }) });
      } catch {
        setFailed(true);
        setBusy(false);
        return;
      }
    }
    if (index + 1 < steps.length) goTo(index + 1);
    else void navigate(homeFor(user), { replace: true });
  }

  async function signOut() {
    onSigningOut(true);
    try {
      await actions.logout();
    } catch {
      onSigningOut(false);
      setFailed(true);
    }
  }

  const last = index === steps.length - 1;
  return (
    <div className="entry welcome">
      <title>{t('welcome.pageTitle')}</title>
      <Sky />
      <main className="entry-main">
        <section className="entry-card welcome-card">
          <h1 className="vh">{t('welcome.pageTitle')}</h1>
          <div className="welcome-top">
            <div className="entry-logo" aria-hidden="true">
              <BeeSafeLogo />
              {t('login.brand')}
            </div>
            {steps.length > 1 && (
              <div className="welcome-steps">
                <ol className="combs" aria-hidden="true">
                  {steps.map((name, i) => (
                    <li
                      key={name}
                      className={i < index ? 'is-done' : undefined}
                      aria-current={i === index ? 'step' : undefined}
                    >
                      {i < index ? <CheckIcon /> : <span>{i + 1}</span>}
                    </li>
                  ))}
                </ol>
                <span className="welcome-count">
                  {t('welcome.step', { n: index + 1, total: steps.length })}
                </span>
              </div>
            )}
          </div>
          <QueenSays
            look={look}
            expression={expression}
            pop={pops}
            celebrate={step === 'start'}
            onPress={typing.finish}
          >
            {/* Whole for screen readers, written out word by word for the eyes */}
            <p
              id="welcome-say"
              ref={sayRef}
              tabIndex={-1}
              className="vh"
              aria-live={step === 'discover' ? 'polite' : undefined}
            >
              {say}
            </p>
            <p
              className="welcome-said"
              aria-hidden="true"
              title={typing.done ? undefined : t('welcome.skipText')}
            >
              {typing.typed}
              <span className="says-rest">{typing.rest}</span>
            </p>
          </QueenSays>
          <div className={step === 'start' ? 'welcome-body is-short' : 'welcome-body'}>
            {step === 'language' && <LanguageStep />}
            {step === 'address' && (
              <AddressStep
                form={form}
                onChange={(next) => {
                  setForm(next);
                  setFormPicked(true);
                }}
              />
            )}
            {step === 'dress' && (
              <DressStep
                look={look}
                tab={tab}
                stats={bee.stats}
                allOpen={bee.allOpen}
                onTab={setTab}
                onChoose={(slot, id) => {
                  dress({ [slot]: id });
                }}
                onRandom={randomLook}
                onSkip={() => {
                  setLook(setup.before);
                  const ahead = reached(steps[index + 1] ?? step);
                  if (ahead.welcomeStep) updateMe(ahead);
                  goTo(index + 1);
                }}
              />
            )}
            {step === 'discover' && (
              <DiscoverStep
                tile={tile}
                heard={heard}
                onTile={(next) => {
                  setTile(next);
                  setHeard((before) => new Set(before).add(next));
                }}
              />
            )}
            {step === 'start' &&
              (student ? (
                <ReadyStep form={speak} name={beeName} onName={setBeeName} />
              ) : (
                <ReadyStep form={speak} />
              ))}
          </div>
          {failed && <p role="alert">{t('account.failed')}</p>}
          {/* Back and on keep their places on every step; on the first, back is there but unseen */}
          <div className="welcome-nav">
            <button
              type="button"
              className={index > 0 ? 'btn alt' : 'btn alt is-hidden'}
              disabled={busy}
              aria-hidden={index === 0 || undefined}
              tabIndex={index === 0 ? -1 : undefined}
              onClick={() => {
                goTo(index - 1);
              }}
            >
              <ArrowBackIcon />
              {t('common.back')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy || (step === 'address' && !form)}
              aria-busy={busy}
              onClick={() => void goOn()}
            >
              {last && steps.length === STEPS.length ? t('welcome.start') : t('common.continue')}
              <ArrowForwardIcon />
            </button>
          </div>
        </section>
        <footer className="welcome-foot">
          {user.role === 'teacher' && (
            <>
              <span>{t('welcome.forTeachers')}</span>
              <Link to="/teacher/dashboard">{t('welcome.toTeachers')}</Link>
            </>
          )}
          {setup.again ? (
            <Link to="/">{t('account.back')}</Link>
          ) : (
            <button type="button" className="text-btn" disabled={busy} onClick={() => void signOut()}>
              {t('login.logout')}
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}
