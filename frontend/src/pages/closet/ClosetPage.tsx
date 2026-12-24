import { BEE_SLOTS, type BeeSlot } from '@beesafe/shared';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUpdateMe } from '../../api/me.ts';
import { MapCombsIcon } from '../../components/icons.tsx';
import { StudentHeader } from '../../components/StudentHeader.tsx';
import { useToast } from '../../components/toast-context.ts';
import { useContent } from '../../content/content.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useBuddyPlace } from '../../queenb/buddy/use-buddy.ts';
import { isCropSlot, type Expression } from '../../queenb/drawing.ts';
import { CLOSET_ITEMS, itemNameKey, type ClosetItem } from '../../queenb/items.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import { closetProgress, isUnlocked } from '../../queenb/unlock.ts';
import { useBee } from '../../queenb/use-bee.ts';
import { useUnlockText } from '../../queenb/use-unlock-text.ts';
import { STUDENT_PAGE } from '../../styles/sheets.ts';
import closetExtra from './closet-extra.css?inline';
import closet from './closet.css?inline';
import { ClosetTabs } from './ClosetTabs.tsx';
import { PANEL_ID, tabId } from './tab-ids.ts';

const SHEETS = [...STUDENT_PAGE, closet, closetExtra];

const LockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const pickAtRandom = <T,>(items: readonly T[]): T | undefined =>
  items[Math.floor(Math.random() * items.length)];

/** A locked item shakes when it is chosen */
function shake(element: HTMLElement): void {
  if ('animate' in element)
    element.animate(
      [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }],
      { duration: 260 },
    );
}

/** What QueenB looks like and says after the last thing the player did */
interface Mirror {
  expression: Expression;
  say: string;
  /** Changes when she should jump; 0 = she has not yet */
  pops: number;
}

/** /closet: dressing QueenB, inside her house: a dressing corner with a mirror and a rug, and a wooden wardrobe. Items open with XP, certificates and the streak; a locked one says what opens it */
export function ClosetPage() {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  useBuddyPlace('closet');
  const toast = useToast();
  const unlockText = useUnlockText();
  const { data: lines } = useContent('queenb');
  const bee = useBee();
  const { look, stats, allOpen, player } = bee;
  const { mutate: updateMe } = useUpdateMe();
  const [slot, setSlot] = useState<BeeSlot>('color');
  const [mirror, setMirror] = useState<Mirror>(() => ({
    expression: 'happy',
    say: t('closet.say'),
    pops: 0,
  }));
  const progress = closetProgress(stats, allOpen);
  const unlocked = (item: ClosetItem) => isUnlocked(item, stats, allOpen);

  /* The items open now count as seen, so the map's "new!" goes until more open. Once for each count, so a
     failed request is not sent again and again */
  const seenSentRef = useRef<number | null>(null);
  useEffect(() => {
    if (progress.open === player.closetSeen || seenSentRef.current === progress.open) return;
    seenSentRef.current = progress.open;
    updateMe({ closetSeen: progress.open });
  }, [progress.open, player.closetSeen, updateMe]);

  const respond = (expression: Expression, say: string) => {
    setMirror((before) => ({ expression, say, pops: before.pops + 1 }));
  };
  const wear = (item: ClosetItem, event: MouseEvent<HTMLButtonElement>) => {
    if (!unlocked(item)) {
      setMirror((before) => ({
        ...before,
        expression: 'think',
        say: t('closet.item.lockedSay', { unlock: unlockText(item) }),
      }));
      shake(event.currentTarget);
      return;
    }
    updateMe({ beeLook: { [slot]: item.id } });
    respond(
      slot === 'eyes' || slot === 'lashes' || item.id === 'none' ? 'happy' : 'wink',
      pickAtRandom(lines.closet[slot]) ?? '',
    );
  };
  const surprise = () => {
    const chosen = Object.fromEntries(
      BEE_SLOTS.flatMap((each) => {
        const item = pickAtRandom(CLOSET_ITEMS[each].filter(unlocked));
        return item ? [[each, item.id]] : [];
      }),
    );
    updateMe({ beeLook: chosen });
    respond('joy', t('closet.surpriseSay'));
  };
  const crop = isCropSlot(slot) ? slot : null;

  return (
    <>
      <title>{t('closet.pageTitle')}</title>
      <StudentHeader />
      <main className="wrap wardrobe-room">
        <div className="ch">
          <section className="box stagec" aria-label="QueenB">
            <h1>{t('common.closet')}</h1>
            <div className="say" id="say" aria-live="polite">
              {mirror.say}
            </div>
            {/* The dressing corner: she stands on her rug before a mirror framed in wood */}
            <div className="corner">
              <span className="mirror" aria-hidden="true" />
              <span className="rug" aria-hidden="true" />
              <div className="mir" id="mir">
                <QueenB key={mirror.pops} look={look} expression={mirror.expression} pop={mirror.pops > 0} />
              </div>
            </div>
            <div className="xpline" id="xpl">
              <span dir="ltr">{t('common.xp', { xp: stats.xp })}</span>
              <span>{t('closet.stats.certificates', { count: stats.certificates })}</span>
              <span>{t('closet.stats.streak', { count: stats.streak })}</span>
              <span className="special">
                {t('closet.stats.special', { open: progress.open, total: progress.total })}
              </span>
            </div>
            <div className="nextu" id="nextu">
              {progress.next ? (
                <>
                  <Trans
                    i18nKey="closet.nextHtml"
                    values={{
                      xp: progress.next.xp - stats.xp,
                      item: t(itemNameKey(progress.next.slot, progress.next.item.id)),
                    }}
                    components={{ b: <b /> }}
                  />
                  <div className="bar">
                    <i style={{ width: `${String(Math.min(100, (stats.xp / progress.next.xp) * 100))}%` }} />
                  </div>
                </>
              ) : (
                t('closet.allOpen')
              )}
            </div>
            <div className="acts">
              <Link className="btn" to="/">
                <MapCombsIcon />
                {t('closet.backToPath')}
              </Link>
              <button type="button" className="btn alt" id="rnd" onClick={surprise}>
                {t('closet.surprise')}
              </button>
            </div>
            <button
              type="button"
              className="demob"
              id="demoAll"
              aria-pressed={allOpen}
              onClick={() => {
                updateMe({ allBeeItemsOpen: !allOpen });
                toast.show(allOpen ? t('closet.demo.byXp') : t('closet.demo.allOpen'));
              }}
            >
              <span className="demo">{t('common.forShow')}</span> <span>{t('closet.demo.openAll')}</span>
            </button>
          </section>
          <section>
            <ClosetTabs selected={slot} onSelect={setSlot} stats={stats} allOpen={allOpen} />
            <div className="box panel wardrobe" role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(slot)}>
              <div className="grid">
                {CLOSET_ITEMS[slot].map((item: ClosetItem) => {
                  const open = unlocked(item);
                  return (
                    /* Its place on the shelf: the shelf is drawn here, so it stays still when a locked item shakes */
                    <div key={item.id} className="spot">
                      <button
                        type="button"
                        className={open ? 'cell' : 'cell lock'}
                        aria-pressed={look[slot] === item.id}
                        onClick={(event) => {
                          wear(item, event);
                        }}
                      >
                        {open && item.unlock && <span className="nw">{t('closet.item.special')}</span>}
                        <span className={crop ? 'pv crop' : 'pv'}>
                          <QueenB look={{ ...look, [slot]: item.id }} still crop={crop} decorative />
                        </span>
                        {!open && (
                          <span className="lk">
                            <LockIcon />
                          </span>
                        )}
                        {t(itemNameKey(slot, item.id))}
                        {!open && (
                          <>
                            <small>{unlockText(item)}</small>
                            <span className="visually-hidden">{t('closet.item.locked')}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
