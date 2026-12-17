import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { PhoneInvestigationText } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import type { Screen } from './collect-context.ts';
import { ImageSearch } from './ImageSearch.tsx';
import { InstagramApp } from './InstagramApp.tsx';
import { PixoApp } from './PixoApp.tsx';
import {
  BrowserApp,
  GalleryApp,
  GameApp,
  HomeScreen,
  LockScreen,
  MessagesApp,
  NotesApp,
  NotificationsApp,
  RecordsApp,
  ScreenTimeApp,
  SettingsApp,
  StoriesScreen,
  type LockState,
} from './PhoneScreens.tsx';
import { WitnessPanel } from './WitnessPanel.tsx';

export interface PhoneProps {
  story: PhoneInvestigationText;
  /** The language the story is written in */
  storyLang: string;
  screen: Screen;
  go: (screen: Screen) => void;
  lock: LockState;
  search: { daniPhotoScanned: boolean; onDaniPhotoScanned: () => void };
  /** The witness chosen, while their panel is open in place of the screen */
  witnesses: { open: boolean; witness: number; onWitness: (witness: number) => void; onClose: () => void };
  onHome: () => void;
}

/* Each screen comes in with a zoom (.view.in): a new screen is a new element, which plays it again */
const screenKey = ({ app, arg }: Screen) => `${app}/${arg ?? ''}`;

/**
 * Noa's phone: the status bar, the screen shown (or the witnesses), and the bar at the bottom that goes home. When
 * the screen changes while focus is in it, focus goes to the new screen, since the button pressed is gone
 */
export function Phone({ story, storyLang, screen, go, lock, search, witnesses, onHome }: PhoneProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(storyLang);
  const hadFocusRef = useRef(false);
  const inThread = screen.app === 'msgs' && !!screen.arg;
  /* Called when each screen's view appears, and before it goes. A thread of messages opens at its last message */
  const attachView = useCallback(
    (view: HTMLDivElement | null) => {
      if (!view) return;
      if (inThread) view.scrollTop = view.scrollHeight;
      if (hadFocusRef.current) view.focus({ preventScroll: true });
      hadFocusRef.current = false;
      return () => {
        hadFocusRef.current = view.contains(document.activeElement);
      };
    },
    [inThread],
  );
  return (
    <div className="phone">
      <div className="screen" {...lang}>
        <div className="status-bar" id="statusBar" data-app={screen.app}>
          <span>21:47</span>
          <span>●●● 4G ▮▮▯ 23%</span>
        </div>
        <div
          className="view in"
          id="view"
          tabIndex={-1}
          key={screenKey(screen)}
          ref={attachView}
          hidden={witnesses.open}
        >
          <ScreenContent story={story} screen={screen} go={go} lock={lock} search={search} />
        </div>
        <section
          className="witness"
          id="witnessPanel"
          aria-label={t('phoneInvestigation.witness.title')}
          hidden={!witnesses.open}
        >
          {witnesses.open && (
            <WitnessPanel
              witnesses={story.witnesses}
              witness={witnesses.witness}
              onWitness={witnesses.onWitness}
              onClose={witnesses.onClose}
            />
          )}
        </section>
        <button
          type="button"
          className="home-btn"
          id="homeBtn"
          aria-label={t('phoneInvestigation.phone.home')}
          onClick={onHome}
        >
          <i />
        </button>
      </div>
    </div>
  );
}

function ScreenContent({
  story,
  screen,
  go,
  lock,
  search,
}: Pick<PhoneProps, 'story' | 'screen' | 'go' | 'lock' | 'search'>) {
  const props = { story, go, arg: screen.arg };
  switch (screen.app) {
    case 'lock':
      return <LockScreen story={story} lock={lock} />;
    case 'home':
      return <HomeScreen {...props} />;
    case 'msgs':
      return <MessagesApp {...props} />;
    case 'game':
      return <GameApp {...props} />;
    case 'pixo':
      return <PixoApp {...props} />;
    case 'instagram':
      return <InstagramApp {...props} />;
    case 'stories':
      return <StoriesScreen {...props} />;
    case 'mail':
    case 'calls':
      return <RecordsApp {...props} app={screen.app} />;
    case 'gallery':
      return <GalleryApp {...props} />;
    case 'search':
      return <ImageSearch {...props} {...search} />;
    case 'notes':
      return <NotesApp {...props} />;
    case 'web':
      return <BrowserApp {...props} />;
    case 'time':
      return <ScreenTimeApp {...props} />;
    case 'notif':
      return <NotificationsApp {...props} />;
    case 'settings':
      return <SettingsApp {...props} />;
  }
}
