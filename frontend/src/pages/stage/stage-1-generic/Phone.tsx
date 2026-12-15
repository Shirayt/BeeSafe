import type { KeyboardEvent, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { APPS, type App, type PhoneCase, type PhoneMessage } from './phone-case.ts';
import { APP_ICONS } from './phone-icons.tsx';

export type Screen = 'home' | App;

/* The name of each app on the home screen, and at its top */
const APP_NAMES = {
  chat: 'stage1Generic.apps.chat',
  group: 'stage1Generic.apps.group',
  alerts: 'stage1Generic.apps.alerts',
} as const;
const TITLES = {
  chat: 'stage1Generic.apps.chat',
  group: 'stage1Generic.apps.classGroup',
  alerts: 'stage1Generic.apps.alerts',
} as const;

interface Handlers {
  onOpen: (screen: Screen) => void;
  /** A message tapped, and its element, where the clue's flight to the board starts */
  onTap: (message: PhoneMessage, element: HTMLElement) => void;
}

export interface PhoneProps extends Handlers {
  phoneCase: PhoneCase;
  screen: Screen;
  /** The keys of the clues found */
  found: ReadonlySet<string>;
  /** The unit's language, for its messages */
  unitLang: string;
  viewRef: Ref<HTMLDivElement>;
}

/** The phone of the stage: its home screen, and the chat, the class group and the alerts */
export function Phone({ phoneCase, screen, found, unitLang, onOpen, onTap, viewRef }: PhoneProps) {
  return (
    <div className="phone">
      <div className="screen" id="screen">
        <div className="sbar">
          <span>21:47</span>
          <span>●●● 4G ▮▮▯</span>
        </div>
        <div className="view" id="view" ref={viewRef}>
          {screen === 'home' ? (
            <HomeScreen onOpen={onOpen} />
          ) : (
            <AppScreen
              key={screen}
              app={screen}
              messages={phoneCase.messages[screen]}
              found={found}
              unitLang={unitLang}
              onOpen={onOpen}
              onTap={onTap}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function HomeScreen({ onOpen }: Pick<Handlers, 'onOpen'>) {
  const { t } = useTranslation();
  return (
    <div className="home">
      <div className="clock">21:47</div>
      <div className="date">{t('stage1Generic.homeDate', { owner: t('stage1Generic.checkedPhone') })}</div>
      <div className="apps">
        {APPS.map((app) => (
          <button
            key={app}
            type="button"
            className="app"
            data-app={app}
            onClick={() => {
              onOpen(app);
            }}
          >
            <span className={`ic ic-${app}`}>{APP_ICONS[app]}</span>
            {t(APP_NAMES[app])}
            {app === 'chat' && <span className="badge">3</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

interface AppScreenProps extends Handlers {
  app: App;
  messages: PhoneCase['messages'][App];
  found: ReadonlySet<string>;
  unitLang: string;
}

/* A message is tapped with the mouse, or with Enter or Space, as a button */
const onPressKey = (event: KeyboardEvent<HTMLElement>, tap: (element: HTMLElement) => void) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  tap(event.currentTarget);
};

function AppScreen({ app, messages, found, unitLang, onOpen, onTap }: AppScreenProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(unitLang);
  const title = t(TITLES[app]);
  return (
    <>
      <div className="bar">
        <button
          type="button"
          className="back"
          data-home=""
          aria-label={t('stage1Generic.backHome')}
          onClick={() => {
            onOpen('home');
          }}
        >
          ›
        </button>
        <span className="ava">{title[0]}</span>
        <span>
          <b>{title}</b>
          <small>{app === 'alerts' ? t('stage1Generic.recentAlerts') : t('stage1Generic.today')}</small>
        </span>
      </div>
      <div className="chat">
        <span className="day">{t('stage1Generic.today')}</span>
        {messages.map((message) => {
          const got = message.kind === 'clue' && found.has(message.key);
          const tap = (element: HTMLElement) => {
            onTap(message, element);
          };
          return (
            <div
              key={message.key}
              className={got ? 'msg him tap got' : 'msg him tap'}
              {...(message.kind === 'clue' ? { 'data-clue': message.key } : { 'data-decoy': message.key })}
              tabIndex={0}
              role="button"
              onClick={(event) => {
                tap(event.currentTarget);
              }}
              onKeyDown={(event) => {
                onPressKey(event, tap);
              }}
            >
              {'lang' in lang ? <span {...lang}>{message.text}</span> : message.text}
              <time>{message.time}</time>
              {got && <span className="stamp">{t('stage1Generic.clue')}</span>}
            </div>
          );
        })}
      </div>
    </>
  );
}
