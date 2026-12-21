import { m, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseImageCheck, CaseVisual, PhoneView } from '../../../content/types.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { Visual } from './art.tsx';
import { Collectible } from './Collectible.tsx';
import { APPEAR, EASE } from './motion.ts';
import { AppBar, type ScreenProps } from './PhoneScreens.tsx';

/* How long a scan takes */
const SCAN_MS = 1800;

export interface ImageSearchProps extends ScreenProps {
  /** The photos whose matches were found once: the search shows their matches again */
  scanned: ReadonlySet<string>;
  onScanned: (photo: string) => void;
}

/** A photo that can be checked, by its button (two photos can be the same drawing): the id of a profile or a photo */
interface Choice {
  button: string;
  name: CaseVisual;
  label: string;
  /** How a profile's picture fills its frame */
  className?: string;
}

/** The id of a match: the result that is open */
type ResultId = string;

/**
 * The image search: where did a photo come from? The profile pictures the story has matches for are ready to check;
 * the photos of the gallery it marks can be checked too. "Scan" sweeps the photo for a moment, and then shows what
 * was found: the matches the story gives the photo, or none. A result opens large, with where it was found. The results are set in
 * the story: no real search is made. A scan ends only if the search is still open and the same photo is still chosen
 */
export function ImageSearch({ story, go, scanned: found, onScanned }: ImageSearchProps) {
  const { t } = useTranslation();
  const sound = useSound();
  const timeouts = useTimeouts();
  const calm = useReducedMotion();
  const appName = story.apps.find((app) => app.id === 'image-search')?.name ?? '';
  const choices: Choice[] = [
    ...story.imageSearch.flatMap(({ of }) => {
      const profile = story.profiles.find(({ id }) => id === of);
      return profile?.visual
        ? [
            {
              button: profile.id,
              name: profile.visual,
              label: t('phoneInvestigation.phone.profilePhotoOf', { name: profile.name }),
              className: 'photo-fill',
            },
          ]
        : [];
    }),
    ...story.photos
      .filter(({ searchable }) => searchable)
      .map(({ id, art, title }) => ({ button: id, name: art, label: title })),
  ];
  const [chosen, setChosen] = useState(choices[0]?.button);
  const [scanning, setScanning] = useState(false);
  /* The photo whose scan ended in this visit */
  const [scannedHere, setScannedHere] = useState<string | null>(null);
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
  /* A phone with nothing to check (no profile picture with matches, no photo marked searchable) still shows the app */
  if (!choice)
    return (
      <>
        <AppBar title={appName} subtitle={t('phoneInvestigation.search.subtitle')} go={go} />
        <div className="pad search">
          <Collectible className="tile no-match">
            <b>{t('phoneInvestigation.search.nothingToCheck')}</b>
          </Collectible>
        </div>
      </>
    );
  const check = story.imageSearch.find(({ of }) => of === choice.button);
  const done = scannedHere === choice.button || found.has(choice.button);

  const scan = () => {
    timeouts.clear();
    setScanning(true);
    setScannedHere(null);
    sound.chirp(300, 0.9, 'sine');
    timeouts.after(() => {
      setScanning(false);
      setScannedHere(choice.button);
      if (check) onScanned(choice.button);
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
          <Visual name={choice.name} pictures={story} className={choice.className} />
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
          {choices.map(({ button, name, label, className }) => (
            <button
              key={button}
              type="button"
              data-scan={button}
              aria-label={label}
              aria-pressed={chosen === button}
              onClick={() => {
                choose(button);
              }}
            >
              <Visual name={name} pictures={story} className={className} />
            </button>
          ))}
        </div>
        <div id="scanResults" ref={resultsRef}>
          {done && !scanning && <ScanResults story={story} check={check} onOpen={setOpen} />}
        </div>
      </div>
    </>
  );
}

function ScanResults({
  story,
  check,
  onOpen,
}: {
  story: PhoneView;
  check: CaseImageCheck | undefined;
  onOpen: (result: ResultId) => void;
}) {
  const { t } = useTranslation();
  if (!check)
    return (
      <m.div {...APPEAR}>
        <Collectible className="tile no-match">
          <b>{t('phoneInvestigation.search.noMatches')}</b>
          <small>{t('phoneInvestigation.search.original')}</small>
        </Collectible>
      </m.div>
    );
  return (
    <>
      <h3 className="match-title">{check.title}</h3>
      <ul className="results" aria-label={t('phoneInvestigation.search.similar')}>
        {check.matches.map((match, index) => {
          const { id, source, text, site, visual } = match;
          return (
            <m.li key={id} {...APPEAR} transition={{ ...EASE, delay: index * 0.08 }}>
              <Collectible id={id} className="result">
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
  const match = story.imageSearch.flatMap(({ matches }) => matches).find(({ id }) => id === result);
  useEffect(() => {
    backRef.current?.focus();
  }, []);
  if (!match) return null;
  const { source, text, site, visual } = match;
  return (
    <>
      <AppBar title={title} subtitle={t('phoneInvestigation.search.similar')} go={go} />
      <div className="pad search">
        <button ref={backRef} type="button" className="back-link" onClick={onBack}>
          <span aria-hidden="true">›</span> {t('phoneInvestigation.search.backToResults')}
        </button>
        <m.div {...APPEAR}>
          <Collectible id={match.id} className="result large">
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
