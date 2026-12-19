import { useTranslation } from 'react-i18next';
import type { PhoneInvestigationText } from '../../../content/types.ts';
import { PhoneFrame } from '../phone-kit/PhoneFrame.tsx';
import type { Screen } from './screen.ts';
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
  story: PhoneInvestigationText;
  /** The language the story is written in */
  storyLang: string;
  screen: Screen;
  go: (screen: Screen) => void;
  search: { daniPhotoScanned: boolean; onDaniPhotoScanned: () => void };
  onHome: () => void;
}

/* Each screen comes in with a zoom (.view.in): a new screen is a new element, which plays it again */
const screenKey = ({ app, arg }: Screen) => `${app}/${arg ?? ''}`;

/** Noa's phone: the kit's frame, with the screen shown */
export function Phone({ story, storyLang, screen, go, search, onHome }: PhoneProps) {
  const { t } = useTranslation();
  return (
    <PhoneFrame
      clock={story.clock}
      lang={storyLang}
      screenKey={screenKey(screen)}
      statusApp={screen.app}
      scrollToEnd={screen.app === 'msgs' && !!screen.arg}
      homeLabel={t('phoneInvestigation.phone.home')}
      onHome={onHome}
    >
      <ScreenContent story={story} screen={screen} go={go} search={search} />
    </PhoneFrame>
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
    case 'msgs':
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
    case 'search':
      return <ImageSearch {...props} {...search} />;
    case 'notes':
      return <NotesApp {...props} />;
    case 'web':
      return <BrowserApp {...props} />;
    case 'time':
      return <ScreenTimeApp {...props} />;
    case 'settings':
      return <SettingsApp {...props} />;
    case 'calendar':
      return <CalendarApp {...props} />;
  }
}
