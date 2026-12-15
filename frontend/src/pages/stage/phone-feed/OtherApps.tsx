/* The phone's apps besides Pixo: messages, gallery, notes, browser, screen time, notifications and settings */
import { useTranslation } from 'react-i18next';
import type { PhoneFeedText } from '../../../content/types.ts';
import { AppBar } from './AppBar.tsx';
import { FeedArt, GalleryPicture } from './feed-art.tsx';
import type { Screen } from './screen.ts';
import { Tap } from './Tap.tsx';

export interface AppProps {
  story: PhoneFeedText;
  /** The app's name */
  name: string;
  /** What is open in it, from its list */
  arg?: string | undefined;
  go: (screen: Screen) => void;
}

/* The gallery's burst of photos (`arg`) */
const BURST = 'burst';

export function MessagesApp({ story, name, arg, go }: AppProps) {
  const { t } = useTranslation();
  const thread = story.threads.find((each) => each.id === arg);
  if (thread)
    return (
      <>
        <AppBar
          title={thread.name}
          avatar={{ initial: thread.initial, color: thread.color }}
          back={{ app: 'msgs' }}
          go={go}
        />
        <div className="chat">
          {thread.days.map(({ date, messages }) => [
            <span key={date} className="day">
              {date}
            </span>,
            ...messages.map((message) => (
              <Tap
                key={`${message.time} ${message.text}`}
                className={`msg ${message.mine ? 'me' : 'him'}`}
                item={message}
              >
                {message.text}
                <time>{message.time}</time>
              </Tap>
            )),
          ])}
        </div>
      </>
    );
  return (
    <>
      <AppBar
        title={name}
        subtitle={t('phoneInvestigation.phone.threads', { count: story.threads.length })}
        go={go}
      />
      <div className="list">
        {story.threads.map((each) => (
          <button
            key={each.id}
            type="button"
            className="row"
            data-go="msgs"
            data-arg={each.id}
            onClick={() => {
              go({ app: 'msgs', arg: each.id });
            }}
          >
            <span className="ava" style={{ background: each.color }}>
              {each.initial}
            </span>
            <span className="m">
              <b>{each.name}</b>
              <small>{each.preview}</small>
            </span>
            <span className="when">
              <time>{each.time}</time>
              {each.unread !== undefined && each.unread > 0 && <span className="un">{each.unread}</span>}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

export function GalleryApp({ story, name, arg, go }: AppProps) {
  const { t } = useTranslation();
  const back: Screen = { app: 'gallery' };
  if (arg === BURST) {
    const { title, date, taken, posted, deleted, clue } = story.photoBurst;
    return (
      <>
        <AppBar title={title} subtitle={date} back={back} go={go} />
        <div className="big">
          <FeedArt name="coffee" />
          <Tap className="meta" item={{ clue }}>
            <div>
              <span>{t('phoneFeed.gallery.taken')}</span>
              <b>{taken}</b>
            </div>
            <div>
              <span>{t('phoneFeed.gallery.posted', { app: pixoName(story) })}</span>
              <b>{posted}</b>
            </div>
            <div>
              <span>{t('phoneFeed.gallery.deleted')}</span>
              <b>{deleted}</b>
            </div>
          </Tap>
        </div>
      </>
    );
  }
  const index = arg === undefined ? -1 : Number(arg);
  const photo = story.photos[index];
  if (photo)
    return (
      <>
        <AppBar title={photo.title} subtitle={photo.date} back={back} go={go} />
        <div className="big">
          <GalleryPicture index={index} />
          <Tap className="meta" item={{}} general={story.ordinary.photo}>
            <div>
              <span>{t('phoneInvestigation.phone.taken')}</span>
              <b dir="ltr">{photo.date}.2026</b>
            </div>
            <div>
              <span>{t('phoneInvestigation.phone.place')}</span>
              <b>{photo.place}</b>
            </div>
          </Tap>
        </div>
      </>
    );
  return (
    <>
      <AppBar
        title={name}
        subtitle={t('phoneInvestigation.phone.photos', {
          count: story.photos.length + story.photoBurst.count,
        })}
        go={go}
      />
      <div className="gal">
        <button
          type="button"
          data-go="gallery"
          data-arg={BURST}
          aria-label={t('phoneFeed.gallery.burst')}
          onClick={() => {
            go({ app: 'gallery', arg: BURST });
          }}
        >
          <FeedArt name="coffee" />
          <span className="burst-count">×{story.photoBurst.count}</span>
        </button>
        {story.photos.map((each, i) => (
          <button
            key={each.title}
            type="button"
            data-go="gallery"
            data-arg={i}
            aria-label={each.title}
            onClick={() => {
              go({ app: 'gallery', arg: String(i) });
            }}
          >
            <GalleryPicture index={i} />
          </button>
        ))}
      </div>
    </>
  );
}

const pixoName = (story: PhoneFeedText) => story.apps.find((app) => app.id === 'pixo')?.name ?? '';

export function NotesApp({ story, name, arg, go }: AppProps) {
  const { t } = useTranslation();
  const note = story.notes.find((each) => each.id === arg);
  if (note)
    return (
      <>
        <AppBar title={note.name} back={{ app: 'notes' }} go={go} />
        <div className="note">
          {note.entries.map((entry) => (
            <Tap key={entry.text} element="button" className="en" item={entry} general={story.ordinary.note}>
              {entry.date && <b>{entry.date}</b>}
              {entry.text}
            </Tap>
          ))}
        </div>
      </>
    );
  return (
    <>
      <AppBar
        title={name}
        subtitle={t('phoneInvestigation.phone.notes', { count: story.notes.length })}
        go={go}
      />
      <div className="list">
        {story.notes.map((each) => (
          <button
            key={each.id}
            type="button"
            className="row"
            data-go="notes"
            data-arg={each.id}
            onClick={() => {
              go({ app: 'notes', arg: each.id });
            }}
          >
            <span className="m">
              <b>{each.name}</b>
              <small>{each.preview}</small>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

export function BrowserApp({ story, name, go }: AppProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar title={name} subtitle={t('phoneInvestigation.phone.searchHistory')} go={go} />
      <div className="list">
        {story.searches.map((search) => (
          <Tap key={search.query} className="row" item={search} general={story.ordinary.search}>
            <span className="m">
              <b>{search.query}</b>
              <small>{t('phoneFeed.search')}</small>
            </span>
            <time>{search.time}</time>
          </Tap>
        ))}
      </div>
    </>
  );
}

export function ScreenTimeApp({ story, name, go }: AppProps) {
  const { t } = useTranslation();
  const { dailyAverage, detail, hourlyUse, nightHours, clue } = story.screenTime;
  const peak = Math.max(...hourlyUse);
  return (
    <>
      <AppBar title={name} subtitle={t('phoneInvestigation.phone.thisWeek')} go={go} />
      <div className="pad">
        <Tap className="cardx" item={{}} general={story.ordinary.dailyAverage}>
          <small>{t('phoneInvestigation.phone.dailyAverage')}</small>
          <b className="average">{dailyAverage}</b>
          <small>{detail}</small>
        </Tap>
        <Tap className="cardx hours" item={{ clue }}>
          <small>{t('phoneInvestigation.phone.useByHour')}</small>
          <div className="chart">
            {hourlyUse.map((use, hour) => (
              <i
                // Each bar is an hour of the day
                // eslint-disable-next-line @eslint-react/no-array-index-key
                key={hour}
                className={hour < nightHours ? 'n' : ''}
                style={{ height: `${String((use / peak) * 100)}%` }}
              />
            ))}
          </div>
          <div className="cax">
            {['00', '06', '12', '18', '23'].map((hour) => (
              <span key={hour}>{hour}</span>
            ))}
          </div>
        </Tap>
      </div>
    </>
  );
}

export function NotificationsApp({ story, name, go }: AppProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar title={name} subtitle={t('phoneGeneric.today')} go={go} />
      <div className="list">
        {story.notifications.map((notification) => (
          <Tap
            key={`${notification.time} ${notification.from}`}
            className="row"
            item={notification}
            general={story.ordinary.notification}
          >
            <span className="m">
              <b>{notification.from}</b>
              <small className="wrap">{notification.text}</small>
            </span>
            <time>{notification.time}</time>
          </Tap>
        ))}
      </div>
    </>
  );
}

export function SettingsApp({ story, name, go }: AppProps) {
  return (
    <>
      <AppBar title={name} subtitle={pixoName(story)} go={go} />
      <div className="list">
        {story.settings.map(({ title, rows }) => [
          <div key={title} className="sect">
            {title}
          </div>,
          ...rows.map((row) => (
            <Tap key={`${title} ${row.title}`} className="set" item={row} general={story.ordinary.setting}>
              <span className="m">
                <b>{row.title}</b>
                <small>{row.detail}</small>
              </span>
              <span className={row.isOn ? 'tg on' : 'tg'} />
            </Tap>
          )),
        ])}
      </div>
    </>
  );
}
