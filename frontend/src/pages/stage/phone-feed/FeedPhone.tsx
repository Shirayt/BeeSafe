import { useCallback, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { FeedAppId, PhoneFeedText } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { LOCK_KEYS, type LockKey } from '../kit/lock-keys.ts';
import { APP_ICONS } from './feed-app-icons.tsx';
import {
  BrowserApp,
  GalleryApp,
  MessagesApp,
  NotesApp,
  NotificationsApp,
  ScreenTimeApp,
  SettingsApp,
} from './OtherApps.tsx';
import { PixoApp } from './PixoApp.tsx';
import type { PhoneNavigation, PixoState, Screen } from './screen.ts';

export interface LockState {
  /** The digits typed so far */
  pin: string;
  /** A wrong code, shaking for a moment */
  wrong: boolean;
  onKey: (key: LockKey) => void;
}

export interface FeedPhoneProps {
  story: PhoneFeedText;
  /** The language the story is written in */
  storyLang: string;
  screen: Screen;
  pixo: PixoState;
  lock: LockState;
  navigation: PhoneNavigation;
  /** The apps that have a found clue: the home screen marks them */
  appsWithFound: ReadonlySet<FeedAppId>;
  /** The screen's view, where the hint looks for what to light up */
  viewRef: RefObject<HTMLDivElement | null>;
}

/* Each screen comes in with a zoom (.view.in): a new screen is a new element, which plays it again */
const screenKey = ({ app, arg }: Screen) => `${app}/${arg ?? ''}`;

/** Noa's phone: the status bar, the screen shown, and the bar at the bottom that goes home */
export function FeedPhone({
  story,
  storyLang,
  screen,
  pixo,
  lock,
  navigation,
  appsWithFound,
  viewRef,
}: FeedPhoneProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(storyLang);
  const barTone = screen.app === 'home' || screen.app === 'lock' ? screen.app : 'app';
  const inThread = screen.app === 'msgs' && screen.arg !== undefined;
  /* Called when each screen's view appears (its key changes). A thread of messages opens at its last message;
     every other screen at its top */
  const attachView = useCallback(
    (view: HTMLDivElement | null) => {
      viewRef.current = view;
      if (view && inThread) view.scrollTop = view.scrollHeight;
    },
    [viewRef, inThread],
  );
  return (
    <div className="phone">
      <div className="screen" id="screen" {...lang}>
        <div className={`sbar sbar-${barTone}`} id="sbar">
          <span>23:58</span>
          <span>●●● 4G ▮▮▯ 23%</span>
        </div>
        <div className="view in" id="view" key={screenKey(screen)} ref={attachView}>
          <ScreenContent
            story={story}
            screen={screen}
            pixo={pixo}
            lock={lock}
            navigation={navigation}
            appsWithFound={appsWithFound}
          />
        </div>
        <button
          type="button"
          className="homebar"
          id="homebar"
          title={t('phoneInvestigation.phone.home')}
          aria-label={t('phoneInvestigation.phone.home')}
          onClick={() => {
            if (screen.app !== 'lock') navigation.go({ app: 'home' });
          }}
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
  pixo,
  lock,
  navigation,
  appsWithFound,
}: Omit<FeedPhoneProps, 'viewRef' | 'storyLang'>) {
  const { go } = navigation;
  const name = story.apps.find((app) => app.id === screen.app)?.name ?? '';
  const props = { story, name, arg: screen.arg, go };
  switch (screen.app) {
    case 'lock':
      return <LockScreen story={story} lock={lock} />;
    case 'home':
      return <HomeScreen story={story} go={go} appsWithFound={appsWithFound} />;
    case 'pixo':
      return <PixoApp story={story} name={name} pixo={pixo} navigation={navigation} />;
    case 'msgs':
      return <MessagesApp {...props} />;
    case 'gallery':
      return <GalleryApp {...props} />;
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

function LockScreen({ story, lock }: { story: PhoneFeedText; lock: LockState }) {
  const { code, date, notices, hint } = story.lockScreen;
  return (
    <div className="lock">
      <div className="t">{story.clock}</div>
      <div className="d">{date}</div>
      {notices.map(({ from, text }) => (
        <div key={text} className="nt">
          <b>{from}</b>
          {text}
        </div>
      ))}
      <div className={lock.wrong ? 'pin bad' : 'pin'} id="pin">
        {Array.from({ length: code.length }, (_, i) => (
          // The dots are the code's places
          <i key={i} className={i < lock.pin.length ? 'on' : undefined} />
        ))}
      </div>
      <div className="keys">
        {LOCK_KEYS.map((key) =>
          key === '' ? (
            // The one empty place, under 7
            <span key="empty" />
          ) : (
            <button
              key={key}
              type="button"
              data-k={key}
              onClick={() => {
                lock.onKey(key);
              }}
            >
              {key}
            </button>
          ),
        )}
      </div>
      <div className="hint">{hint}</div>
    </div>
  );
}

function HomeScreen({
  story,
  go,
  appsWithFound,
}: {
  story: PhoneFeedText;
  go: (screen: Screen) => void;
  appsWithFound: ReadonlySet<FeedAppId>;
}) {
  const { t } = useTranslation();
  const open = (app: FeedAppId) => () => {
    go({ app });
  };
  return (
    <div className="home feed-home">
      <div className="widget">
        <div>
          <div className="t">{story.clock}</div>
          <small>{story.homeScreen.date}</small>
        </div>
        <div className="widget-end">
          <b>{t('phoneFeed.home.screenTimeToday')}</b>
          <br />
          <small>{story.homeScreen.screenTime}</small>
        </div>
      </div>
      <div className="apps">
        {story.apps.map(({ id, name, color, badge }) => (
          <button key={id} type="button" className="app" data-app={id} onClick={open(id)}>
            <span className="ic" style={{ background: color }}>
              {APP_ICONS[id]}
            </span>
            {name}
            {badge !== undefined && <span className="app-badge">{badge}</span>}
            {appsWithFound.has(id) && <span className="fd" />}
          </button>
        ))}
      </div>
      <div className="dock">
        {story.dock.map((id) => {
          const app = story.apps.find((each) => each.id === id);
          return (
            app && (
              <button
                key={id}
                type="button"
                className="app"
                data-app={id}
                aria-label={app.name}
                onClick={open(id)}
              >
                <span className="ic" style={{ background: app.color }}>
                  {APP_ICONS[id]}
                </span>
              </button>
            )
          );
        })}
      </div>
    </div>
  );
}
