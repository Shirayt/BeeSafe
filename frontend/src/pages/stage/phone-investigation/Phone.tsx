import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { PhoneView } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import type { Screen } from './collect-context.ts';
import { CalendarApp } from './CalendarApp.tsx';
import { ImageSearch } from './ImageSearch.tsx';
import { InstagramApp } from './InstagramApp.tsx';
import { PixoApp } from './PixoApp.tsx';
import {
  BrowserApp,
  CallsApp,
  GalleryApp,
  HomeScreen,
  MailApp,
  MessagesApp,
  NotesApp,
  ScreenTimeApp,
  SettingsApp,
} from './PhoneScreens.tsx';

export interface PhoneProps {
  story: PhoneView;
  /** The language the story is written in */
  storyLang: string;
  screen: Screen;
  go: (screen: Screen) => void;
  search: { scanned: ReadonlySet<string>; onScanned: (photo: string) => void };
  onHome: () => void;
}

/* Each screen comes in with a zoom (.view.in): a new screen is a new element, which plays it again */
const screenKey = ({ app, arg }: Screen) => `${app}/${arg ?? ''}`;

/**
 * Noa's phone: the status bar, the screen shown, and the bar at the bottom that goes home. When
 * the screen changes while focus is in it, focus goes to the new screen, since the button pressed is gone
 */
export function Phone({ story, storyLang, screen, go, search, onHome }: PhoneProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(storyLang);
  const hadFocusRef = useRef(false);
  const inThread = screen.app === 'messages' && !!screen.arg;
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
          <span>{story.clock}</span>
          <span>●●● 4G ▮▮▯ 23%</span>
        </div>
        <div className="view in" id="view" tabIndex={-1} key={screenKey(screen)} ref={attachView}>
          <ScreenContent story={story} screen={screen} go={go} search={search} />
        </div>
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
  search,
}: Pick<PhoneProps, 'story' | 'screen' | 'go' | 'search'>) {
  const props = { story, go, arg: screen.arg };
  switch (screen.app) {
    case 'home':
      return <HomeScreen {...props} />;
    case 'messages':
      return <MessagesApp {...props} />;
    case 'pixo':
      return <PixoApp {...props} />;
    case 'instagram':
      return <InstagramApp {...props} />;
    case 'mail':
      return <MailApp {...props} />;
    case 'calls':
      return <CallsApp {...props} />;
    case 'gallery':
      return <GalleryApp {...props} />;
    case 'image-search':
      return <ImageSearch {...props} {...search} />;
    case 'notes':
      return <NotesApp {...props} />;
    case 'browser':
      return <BrowserApp {...props} />;
    case 'screen-time':
      return <ScreenTimeApp {...props} />;
    case 'settings':
      return <SettingsApp {...props} />;
    case 'calendar':
      return <CalendarApp {...props} />;
  }
}
