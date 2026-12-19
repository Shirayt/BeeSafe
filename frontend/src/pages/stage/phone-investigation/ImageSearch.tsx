import { m, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseVisual, PhoneInvestigationText } from '../../../content/types.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { Visual } from '../phone-kit/art.tsx';
import { itemId } from './case-items.ts';
import { Collectible } from '../phone-kit/Collectible.tsx';
import { APPEAR, EASE } from '../phone-kit/motion.ts';
import { AppBar } from '../phone-kit/phone-parts.tsx';
import { type ScreenProps } from './PhoneScreens.tsx';

/* How long a scan takes */
const SCAN_MS = 1800;

export interface ImageSearchProps extends ScreenProps {
  /** His photo was checked once: the search shows its matches again */
  daniPhotoScanned: boolean;
  onDaniPhotoScanned: () => void;
}

/** A photo that can be checked, by its button (two of Noa's photos can be the same drawing) */
interface Choice {
  button: string;
  name: CaseVisual;
  label: string;
}

type ResultId = 'match';

const DANI_BUTTON = 'dani';

/**
 * The image search: where did a photo come from? Dani's profile photo is ready to check; Noa's photos can be checked
 * too. "Scan" sweeps the photo for a moment, and then shows what was found: Noa's photos are her own, and Dani's is
 * in an advert. A result opens large, with where it was found. The results are set in
 * the story: no real search is made. A scan ends only if the search is still open and the same photo is still chosen
 */
export function ImageSearch({ story, go, daniPhotoScanned, onDaniPhotoScanned }: ImageSearchProps) {
  const { t } = useTranslation();
  const sound = useSound();
  const timeouts = useTimeouts();
  const calm = useReducedMotion();
  const appName = story.apps.find((app) => app.id === 'search')?.name ?? '';
  /* Dani's photo, first, in the phone that has it */
  const dani = story.danisPhotoMatches && story.profiles.dani;
  const choices: Choice[] = [
    ...(dani
      ? [
          {
            button: DANI_BUTTON,
            name: 'dani' as const,
            label: t('phoneInvestigation.phone.profilePhotoOf', { name: dani.name }),
          },
        ]
      : []),
    ...story.searchablePhotos.flatMap((index) => {
      const photo = story.photos[index];
      return photo ? [{ button: `photo-${String(index)}`, name: photo.art, label: photo.title }] : [];
    }),
  ];
  const [chosen, setChosen] = useState(choices[0]?.button ?? DANI_BUTTON);
  const [scanning, setScanning] = useState(false);
  /* The photo whose scan ended in this visit */
  const [scanned, setScanned] = useState<string | null>(null);
  const [open, setOpen] = useState<ResultId | null>(null);
  /* Back from a result opened large, focus returns to it in the list */
  const resultsRef = useRef<HTMLDivElement>(null);
  const closedRef = useRef<ResultId | null>(null);
  useEffect(() => {
    if (open || !closedRef.current) return;
    resultsRef.current?.querySelector<HTMLElement>(`[data-result="${closedRef.current}"]`)?.focus();
    closedRef.current = null;
  }, [open]);
  const choice = choices.find((each) => each.button === chosen) ?? choices[0];
  if (!choice) return null;
  const done = scanned === chosen || (chosen === DANI_BUTTON && daniPhotoScanned);

  const scan = () => {
    timeouts.clear();
    setScanning(true);
    setScanned(null);
    sound.chirp(300, 0.9, 'sine');
    timeouts.after(() => {
      setScanning(false);
      setScanned(chosen);
      if (chosen === DANI_BUTTON) onDaniPhotoScanned();
      sound.chirp(880, 0.15);
    }, SCAN_MS);
  };

  const choose = (button: string) => {
    timeouts.clear();
    setScanning(false);
    setChosen(button);
  };

  if (open)
    return (
      <LargeResult
        story={story}
        result={open}
        title={appName}
        go={go}
        onBack={() => {
          closedRef.current = open;
          setOpen(null);
        }}
      />
    );

  return (
    <>
      <AppBar title={appName} subtitle={t('phoneInvestigation.search.subtitle')} go={go} />
      <div className="pad search">
        <div className={scanning ? 'scan-box scanning' : 'scan-box'} id="scanBox">
          <Visual name={choice.name} pictures={story} />
          {scanning && (
            <>
              <span className="scan-grid" aria-hidden="true" />
              {/* The light sweeps down and back; with less motion it stays, glowing, at the top */}
              <m.span
                className="scan-line"
                aria-hidden="true"
                initial={{ top: '0%' }}
                animate={calm ? { opacity: [0.5, 1, 0.5] } : { top: ['0%', '96%', '0%'] }}
                transition={{ duration: SCAN_MS / 1000, ease: 'easeInOut' }}
              />
            </>
          )}
        </div>
        {scanning && (
          <div className="scan-progress">
            <span role="progressbar" aria-label={t('phoneInvestigation.search.scanning')} className="bar">
              <m.span
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: SCAN_MS / 1000, ease: 'linear' }}
              />
            </span>
            <small role="status">{t('phoneInvestigation.search.scanning')}</small>
          </div>
        )}
        <button type="button" className="btn scan-btn" id="scanBtn" disabled={scanning} onClick={scan}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />
          </svg>
          {t('phoneInvestigation.search.scan')}
        </button>
        <h3 className="pick-title">{t('phoneInvestigation.search.photosToCheck')}</h3>
        <div className="pick">
          {choices.map(({ button, name, label }) => (
            <button
              key={button}
              type="button"
              data-scan={name}
              aria-label={label}
              aria-pressed={chosen === button}
              onClick={() => {
                choose(button);
              }}
            >
              <Visual name={name} pictures={story} />
            </button>
          ))}
        </div>
        <div id="scanResults" ref={resultsRef}>
          {done && !scanning && <ScanResults story={story} dani={chosen === DANI_BUTTON} onOpen={setOpen} />}
        </div>
      </div>
    </>
  );
}

function ScanResults({
  story,
  dani,
  onOpen,
}: {
  story: PhoneInvestigationText;
  dani: boolean;
  onOpen: (result: ResultId) => void;
}) {
  const { t } = useTranslation();
  if (!dani)
    return (
      <m.div {...APPEAR}>
        <Collectible id={itemId.searchResult('noMatch')} className="tile no-match">
          <b>{t('phoneInvestigation.search.noMatches')}</b>
          <small>{t('phoneInvestigation.search.original')}</small>
        </Collectible>
      </m.div>
    );
  const matches = story.danisPhotoMatches;
  if (!matches) return null;
  return (
    <>
      <h3 className="match-title">{matches.title}</h3>
      <ul className="results" aria-label={t('phoneInvestigation.search.similar')}>
        {(['match'] as const).map((id, index) => {
          const { source, text, site, visual } = matches[id];
          return (
            <m.li key={id} {...APPEAR} transition={{ ...EASE, delay: index * 0.08 }}>
              <Collectible id={itemId.searchResult(id)} className="result">
                <button
                  type="button"
                  className="result-open"
                  data-result={id}
                  aria-label={t('phoneInvestigation.search.openResult', { source: site })}
                  onClick={() => {
                    onOpen(id);
                  }}
                >
                  <span className="result-image">
                    <Visual name={visual} pictures={story} className="photo-fill" />
                  </span>
                </button>
                <span className="result-text">
                  <small>{source}</small>
                  {text}
                </span>
              </Collectible>
            </m.li>
          );
        })}
      </ul>
    </>
  );
}

/** A result opened large: its picture, the site it was found on, and what it is; it can go on the board here too */
function LargeResult({
  story,
  result,
  title,
  go,
  onBack,
}: Pick<ScreenProps, 'story' | 'go'> & { result: ResultId; title: string; onBack: () => void }) {
  const { t } = useTranslation();
  const backRef = useRef<HTMLButtonElement>(null);
  const found = story.danisPhotoMatches?.[result];
  useEffect(() => {
    backRef.current?.focus();
  }, []);
  if (!found) return null;
  const { source, text, site, visual } = found;
  return (
    <>
      <AppBar title={title} subtitle={t('phoneInvestigation.search.similar')} go={go} />
      <div className="pad search">
        <button ref={backRef} type="button" className="back-link" onClick={onBack}>
          <span aria-hidden="true">›</span> {t('phoneInvestigation.search.backToResults')}
        </button>
        <m.div {...APPEAR}>
          <Collectible id={itemId.searchResult(result)} className="result large">
            <span className="result-image">
              <Visual name={visual} pictures={story} className="photo-fill" />
            </span>
            <span className="result-text">
              <small>
                {t('phoneInvestigation.search.foundOn')} <b>{site}</b>
              </small>
              <small>{source}</small>
              {text}
            </span>
          </Collectible>
        </m.div>
      </div>
    </>
  );
}
