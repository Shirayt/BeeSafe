import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseVisual, PhoneInvestigationText } from '../../../content/types.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { DaniPhoto, Visual } from './art.tsx';
import { itemId } from './case-items.ts';
import { Collectible } from './Collectible.tsx';
import { AppBar, type ScreenProps } from './PhoneScreens.tsx';

/* How long a scan takes, as on the old page */
const SCAN_MS = 1500;

export interface ImageSearchProps extends ScreenProps {
  /** Dani's profile was opened, so his photo can be checked */
  seenDaniProfile: boolean;
  /** His photo was checked once: the search shows its matches again */
  daniPhotoScanned: boolean;
  onDaniPhotoScanned: () => void;
}

/** The photo being checked in this visit to the search (by its button: two photos can be the same drawing), and
    whether its scan has ended */
interface Scan {
  button: string;
  name: CaseVisual;
  done: boolean;
}

const DANI_BUTTON = 'dani';

/**
 * The image search: where did a photo come from? Noa's own photos have no matches; Dani's profile photo, once his
 * profile was seen, is found on another site. A scan ends only if the search is still open and the same photo is
 * still the one checked
 */
export function ImageSearch({
  story,
  go,
  seenDaniProfile,
  daniPhotoScanned,
  onDaniPhotoScanned,
}: ImageSearchProps) {
  const { t } = useTranslation();
  const sound = useSound();
  const timeouts = useTimeouts();
  const [scan, setScan] = useState<Scan | null>(null);
  const appName = story.apps.find((app) => app.id === 'search')?.name ?? '';

  const check = (button: string, name: CaseVisual) => {
    timeouts.clear();
    setScan({ button, name, done: false });
    sound.chirp(300, 0.9, 'sine');
    timeouts.after(() => {
      setScan({ button, name, done: true });
      if (name === 'dani') onDaniPhotoScanned();
      sound.chirp(880, 0.15);
    }, SCAN_MS);
  };

  const shown: Scan | null =
    scan ?? (daniPhotoScanned ? { button: DANI_BUTTON, name: 'dani', done: true } : null);
  const pickButton = (button: string, name: CaseVisual, label: string) => (
    <button
      key={button}
      type="button"
      data-scan={name}
      aria-label={label}
      aria-pressed={scan ? scan.button === button : undefined}
      onClick={() => {
        check(button, name);
      }}
    >
      <Visual name={name} pictures={story} />
    </button>
  );
  return (
    <>
      <AppBar title={appName} subtitle={t('phoneInvestigation.search.subtitle')} go={go} />
      <div className="pad">
        <div className="scan-box" id="scanBox">
          {shown ? (
            <>
              <Visual name={shown.name} pictures={story} />
              {!shown.done && <div className="scan-line" />}
            </>
          ) : (
            <span>{t('phoneInvestigation.search.pick')}</span>
          )}
        </div>
        <div className="pick">
          {seenDaniProfile &&
            pickButton(
              DANI_BUTTON,
              'dani',
              t('phoneInvestigation.phone.profilePhotoOf', { name: story.profiles.dani.name }),
            )}
          {story.searchablePhotos.map((index) => {
            const photo = story.photos[index];
            return photo && pickButton(`photo-${String(index)}`, photo.art, photo.title);
          })}
        </div>
        {!seenDaniProfile && <small className="tip">{t('phoneInvestigation.search.tip')}</small>}
        <div id="scanResults">{shown?.done && <ScanResults story={story} name={shown.name} />}</div>
      </div>
    </>
  );
}

function ScanResults({ story, name }: { story: PhoneInvestigationText; name: CaseVisual }) {
  const { t } = useTranslation();
  if (name !== 'dani')
    return (
      <Collectible id={itemId.searchResult('noMatch')} className="tile">
        <b>{t('phoneInvestigation.search.noMatches')}</b>
        <small>{t('phoneInvestigation.search.original')}</small>
      </Collectible>
    );
  const { title, match, otherMatch } = story.danisPhotoMatches;
  return (
    <>
      <h3 className="match-title">{title}</h3>
      <Collectible id={itemId.searchResult('match')} className="tile match">
        <span className="match-photo">
          <DaniPhoto pictures={story} />
        </span>
        <span className="main">
          <small>{match.source}</small>
          {match.text}
        </span>
      </Collectible>
      <Collectible id={itemId.searchResult('otherMatch')} className="tile">
        <small>{otherMatch.source}</small>
        {otherMatch.text}
      </Collectible>
    </>
  );
}
