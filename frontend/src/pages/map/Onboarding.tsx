import type { BeeSlot } from '@beesafe/shared';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUpdateMe } from '../../api/me.ts';
import { useContent } from '../../content/content.ts';
import { CLOSET_ITEMS, itemNameKey, type FullLook } from '../../queenb/items.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import { isUnlocked } from '../../queenb/unlock.ts';
import type { Bee } from '../../queenb/use-bee.ts';

/** While a dialog is open the page behind it does not scroll */
function useNoBodyScroll(): void {
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);
}

/**
 * The first visit: QueenB introduces herself, and the player chooses her colour, a hat and one more item. The
 * choice is saved, with `beeChosen`, only at the end; "meet again" on the map starts it over
 */
export function Onboarding({ bee, teacher = false }: { bee: Bee; teacher?: boolean }) {
  const { t } = useTranslation();
  const { data: lines } = useContent('queenb');
  const steps = lines.onboarding;
  const { mutate: updateMe } = useUpdateMe();
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<FullLook>(bee.look);
  /* Each choice makes her jump once: a new key draws her again with the pop class */
  const [pops, setPops] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  useNoBodyScroll();
  /* Focus goes into the dialog when it opens, and back to what opened it ("meet again") when it closes */
  useEffect(() => {
    const opener = document.activeElement;
    nextRef.current?.focus();
    return () => {
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) opener.focus();
    };
  }, []);

  const current = steps[step];
  if (!current) return null;
  const { kind } = current;
  const choose = (slot: BeeSlot, id: string) => {
    setPick((before) => ({ ...before, [slot]: id }));
    setPops((count) => count + 1);
  };
  const options = kind ? CLOSET_ITEMS[kind].filter((item) => isUnlocked(item, bee.stats, bee.allOpen)) : [];

  return (
    <div className="ob on" id="ob" role="dialog" aria-modal="true" aria-labelledby="obSay">
      <div className="ob-in">
        <div className="ob-dots" id="obDots" aria-hidden="true">
          {steps.map((_, i) => (
            // The steps are fixed, so their place is their identity
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <i key={i} className={i === step ? 'on' : i < step ? 'past' : undefined} />
          ))}
        </div>
        <div className="ob-stage">
          <div className="ob-bee" id="obBee">
            <QueenB key={pops} look={pick} expression={current.expression ?? 'happy'} pop={pops > 0} />
          </div>
          {/* A new key on each step plays the line's entrance again */}
          <div className="ob-say" id="obSay" key={step}>
            {current.say}
          </div>
        </div>
        <div className="box ob-card">
          {kind && (
            <div className="ob-opts" id="obOpts">
              {kind === 'color'
                ? options.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="sw"
                      aria-pressed={pick.color === item.id}
                      onClick={() => {
                        choose('color', item.id);
                      }}
                    >
                      <i style={{ background: 'color' in item ? item.color : undefined }} />
                      {t(itemNameKey('color', item.id))}
                    </button>
                  ))
                : options.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="it"
                      aria-pressed={pick[kind] === item.id}
                      onClick={() => {
                        choose(kind, item.id);
                      }}
                    >
                      <span className="pv">
                        <QueenB look={{ ...pick, [kind]: item.id }} still decorative />
                      </span>
                      {t(itemNameKey(kind, item.id))}
                    </button>
                  ))}
            </div>
          )}
          <div className="ob-hint" id="obHint">
            {kind && kind !== 'color' ? t('map.onboarding.moreItems') : ''}
          </div>
          <div className="ob-row">
            <button
              type="button"
              className={step ? 'btn alt' : 'btn alt is-hidden'}
              id="obBack"
              onClick={() => {
                setStep((before) => Math.max(0, before - 1));
              }}
            >
              {t('common.back')}
            </button>
            <button
              type="button"
              className="btn"
              id="obNext"
              ref={nextRef}
              onClick={() => {
                if (step < steps.length - 1) setStep(step + 1);
                else updateMe({ beeLook: pick, beeChosen: true });
              }}
            >
              {current.next ?? t('common.continue')}
            </button>
          </div>
        </div>
        <p className="ob-foot">
          {teacher && (
            <>
              <span>{t('map.onboarding.forTeachers')}</span>{' '}
              <Link to="/teacher/dashboard">{t('map.onboarding.toTeachers')}</Link>{' '}
            </>
          )}
          <Link to="/account">{t('login.account')}</Link>
        </p>
      </div>
    </div>
  );
}
