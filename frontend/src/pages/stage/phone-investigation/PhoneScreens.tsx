import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  CaseAppId,
  CaseProfileId,
  CaseRecordsId,
  CaseThread,
  PhoneInvestigationText,
} from '../../../content/types.ts';
import { LOCK_KEYS, type LockKey } from '../kit/lock-keys.ts';
import { APP_ICONS } from './app-icons.tsx';
import { DaniPhoto, Visual, type StoryPictures } from './art.tsx';
import { CHART_HOURS, itemId, PHOTO_YEAR, threadPhoto } from './case-items.ts';
import { Collectible } from './Collectible.tsx';
import type { Screen } from './collect-context.ts';

/* The screens of Noa's phone, as the screen functions of legacy/js/pages/stage-1.js built them */

export interface ScreenProps {
  story: PhoneInvestigationText;
  go: (screen: Screen) => void;
}

const appName = (story: PhoneInvestigationText, id: CaseAppId) =>
  story.apps.find((app) => app.id === id)?.name ?? '';

export function AppBar({
  title,
  subtitle,
  back = 'home',
  avatar,
  go,
}: {
  title: string;
  subtitle?: string | undefined;
  /** The screen "back" goes to: home, or the app's list */
  back?: Screen['app'];
  /** The profile picture by the title */
  avatar?: ReactNode;
  go: (screen: Screen) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="app-bar">
      <button
        type="button"
        className="back"
        data-go={back}
        aria-label={t('common.back')}
        onClick={() => {
          go({ app: back });
        }}
      >
        ›
      </button>
      {avatar}
      <span>
        <b>{title}</b>
        {subtitle && <small>{subtitle}</small>}
      </span>
    </div>
  );
}

/** A chat's profile picture: its photo, or its initial on its colour, as avatarHtml() */
function Avatar({ thread, pictures }: { thread: CaseThread; pictures: StoryPictures }) {
  const photo = threadPhoto(pictures, thread);
  if (photo)
    return (
      <span className="ava">
        <Visual name={photo} pictures={pictures} className="photo-fill" />
      </span>
    );
  return (
    <span className="ava" style={{ background: thread.color }}>
      {thread.initial}
    </span>
  );
}

/** A button that opens a screen; its data-go and data-arg are the old page's */
function GoButton({
  to,
  go,
  className,
  label,
  children,
}: {
  to: Screen;
  go: (screen: Screen) => void;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      data-go={to.app}
      data-arg={to.arg ?? ''}
      aria-label={label}
      onClick={() => {
        go(to);
      }}
    >
      {children}
    </button>
  );
}

const TileLink = ({
  id,
  label,
  to,
  go,
}: {
  id: string;
  label: string;
  to: Screen;
  go: (screen: Screen) => void;
}) => (
  <Collectible id={id} className="tile tile-link">
    <GoButton to={to} go={go}>
      {label} ›
    </GoButton>
  </Collectible>
);

/** A row with a title, a line under it and a time */
const ListRow = ({
  id,
  title,
  subtitle,
  time,
}: {
  id: string;
  title: string;
  subtitle: string;
  time: string;
}) => (
  <Collectible id={id} className="list-row">
    <span className="main">
      <b>{title}</b>
      <small>{subtitle}</small>
    </span>
    <time>{time}</time>
  </Collectible>
);

export interface LockState {
  /** The digits typed so far */
  pin: string;
  /** A wrong code, shaking for a moment */
  wrong: boolean;
  onKey: (key: LockKey) => void;
}

export function LockScreen({ story, lock }: { story: PhoneInvestigationText; lock: LockState }) {
  const { t } = useTranslation();
  const { code, date, notices, hint } = story.lockScreen;
  return (
    <div className="lock">
      <div className="clock">{story.clock}</div>
      <div className="date">{date}</div>
      {notices.map(({ from, text }) => (
        <div key={text} className="notice">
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
              data-key={key}
              aria-label={key === '⌫' ? t('phoneInvestigation.phone.delete') : undefined}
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

export function HomeScreen({ story, go }: ScreenProps) {
  const { date, temperature, weather } = story.homeScreen;
  const icon = (id: CaseAppId, color: string) => (
    <span className="icon" style={{ background: color }}>
      {APP_ICONS[id]}
    </span>
  );
  return (
    <div className="home">
      <div className="widget">
        <div>
          <div className="clock">{story.clock}</div>
          <small>{date}</small>
        </div>
        <div className="weather">
          <b>{temperature}</b>
          <br />
          <small>{weather}</small>
        </div>
      </div>
      <div className="apps">
        {story.apps.map(({ id, name, color, badge }) => (
          <GoButton key={id} to={{ app: id }} go={go} className="app">
            {icon(id, color)}
            {name}
            {badge !== undefined && <span className="badge">{badge}</span>}
          </GoButton>
        ))}
      </div>
      <div className="dock">
        {story.dock.map((id) => {
          const app = story.apps.find((each) => each.id === id);
          return (
            app && (
              <GoButton key={id} to={{ app: id }} go={go} className="app" label={app.name}>
                {icon(id, app.color)}
              </GoButton>
            )
          );
        })}
      </div>
    </div>
  );
}

export function MessagesApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const thread = story.threads.find((each) => each.id === arg);
  if (!thread)
    return (
      <>
        <AppBar
          title={appName(story, 'msgs')}
          subtitle={t('phoneInvestigation.phone.threads', { count: story.threads.length })}
          go={go}
        />
        <div className="list">
          {story.threads.map((row) => (
            <Collectible key={row.id} id={itemId.threadRow(row.id)} className="list-row">
              <GoButton to={{ app: 'msgs', arg: row.id }} go={go} className="list-link">
                <Avatar thread={row} pictures={story} />
                <span className="main">
                  <b>{row.name}</b>
                  <small>{row.preview}</small>
                </span>
                <span className="side">
                  <time>{row.time}</time>
                  {row.unread !== undefined && <span className="unread">{row.unread}</span>}
                </span>
              </GoButton>
            </Collectible>
          ))}
        </div>
      </>
    );
  return (
    <>
      <AppBar
        title={thread.name}
        subtitle={thread.status}
        back="msgs"
        avatar={<Avatar thread={thread} pictures={story} />}
        go={go}
      />
      <div className="chat">
        {thread.days.map(({ date, messages }, day) => (
          <Fragment key={date}>
            <span className="day">{date}</span>
            {messages.map(({ text, time, mine }, message) => (
              <Collectible
                key={`${time} ${text}`}
                id={itemId.message(thread.id, day, message)}
                className={mine ? 'msg me' : 'msg'}
              >
                {text}
                <time>{time}</time>
              </Collectible>
            ))}
          </Fragment>
        ))}
      </div>
    </>
  );
}

export function GameApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  const { server, player, newFriend, gift, friends, serverChat, achievement } = story.game;
  return (
    <>
      <AppBar title={appName(story, 'game')} subtitle={server} go={go} />
      <div className="pad">
        <Collectible id={itemId.game('player')} className="tile">
          <small>{t('phoneInvestigation.phone.yourPlayer')}</small>
          <Visual name={player.visual} pictures={story} className="thumb" />
          <b>{player.name}</b>
          {player.detail}
        </Collectible>
        <Collectible id={itemId.game('newFriend')} className="tile">
          {newFriend}
        </Collectible>
        <Collectible id={itemId.game('gift')} className="tile">
          <small>{gift.label}</small>
          <b>{gift.title}</b>
          {gift.detail}
        </Collectible>
        <div className="section-title">{t('phoneInvestigation.phone.gameFriends')}</div>
        {friends.map(({ name, detail, visual }, index) => (
          <Collectible key={name} id={itemId.gameFriend(index)} className="tile">
            {visual === 'dani' ? (
              <span className="thumb">
                <DaniPhoto pictures={story} />
              </span>
            ) : (
              <Visual name={visual} pictures={story} className="thumb" />
            )}
            <b>{name}</b>
            <small>{detail}</small>
          </Collectible>
        ))}
        <Collectible id={itemId.game('serverChat')} className="tile">
          <small>{t('phoneInvestigation.phone.serverChat')}</small>
          <b>{serverChat}</b>
        </Collectible>
        <Collectible id={itemId.game('achievement')} className="tile">
          <small>{t('phoneInvestigation.phone.newAchievement')}</small>
          <b>{achievement}</b>
        </Collectible>
      </div>
    </>
  );
}

const isProfile = (story: PhoneInvestigationText, id: string | undefined): id is CaseProfileId =>
  id !== undefined && Object.hasOwn(story.profiles, id);

export function PixoApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const pixo = appName(story, 'pixo');
  if (!isProfile(story, arg)) {
    const { name, detail, visual } = story.myProfile;
    return (
      <>
        <AppBar title={pixo} subtitle={t('phoneInvestigation.phone.myProfile')} go={go} />
        <div className="pad">
          <Collectible id={itemId.myProfile()} className="tile">
            <Visual name={visual} pictures={story} className="post-image" />
            <b>{name}</b>
            <small>{detail}</small>
          </Collectible>
          {(Object.keys(story.profiles) as CaseProfileId[]).map((id) => (
            <TileLink
              key={id}
              id={itemId.profileLink(id)}
              label={t('phoneInvestigation.phone.profileOf', { name: story.profiles[id].name })}
              to={{ app: 'pixo', arg: id }}
              go={go}
            />
          ))}
        </div>
      </>
    );
  }
  const profile = story.profiles[arg];
  const { days, friends, posts } = profile.stats;
  return (
    <>
      <AppBar
        title={pixo}
        subtitle={t('phoneInvestigation.phone.profileOf', { name: profile.name })}
        back="pixo"
        go={go}
      />
      <div className="cover" />
      <div className="pad">
        <Collectible id={itemId.profile(arg, 'photo')} className="profile-photo">
          <span className="frame">
            <Visual name={profile.visual} pictures={story} />
          </span>
        </Collectible>
        <div className="profile-name">
          <b>{profile.title}</b>
          <small>{profile.bio}</small>
        </div>
        <Collectible id={itemId.profile(arg, 'account')} className="tile">
          <small>{t('phoneInvestigation.phone.account')}</small>
          <div className="stats">
            <span>
              <b>{days}</b>
              {t('phoneInvestigation.phone.daysOnApp', { app: pixo })}
            </span>
            <span>
              <b>{friends}</b>
              {t('phoneInvestigation.phone.friends')}
            </span>
            <span>
              <b>{posts}</b>
              {t('phoneInvestigation.phone.posts')}
            </span>
          </div>
        </Collectible>
        <Collectible id={itemId.profile(arg, 'about')} className="tile">
          <small>{t('phoneInvestigation.phone.about')}</small>
          {profile.about}
        </Collectible>
        <Collectible id={itemId.profile(arg, 'posts')} className="tile">
          <small>{t('phoneInvestigation.phone.posts')}</small>
          {profile.posts}
        </Collectible>
      </div>
    </>
  );
}

export function InstagramApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  const { status, account, posts } = story.instagram;
  return (
    <>
      <AppBar title={appName(story, 'instagram')} subtitle={status} go={go} />
      <div className="pad">
        <Collectible id={itemId.instagram('account')} className="tile">
          <Visual name={account.visual} pictures={story} className="thumb" />
          <b>{account.name}</b>
          <small>{account.detail}</small>
        </Collectible>
        <TileLink
          id={itemId.instagram('archive')}
          label={t('phoneInvestigation.phone.storyArchive')}
          to={{ app: 'stories' }}
          go={go}
        />
        {posts.map(({ title, detail, visual }, index) => (
          <Collectible key={title} id={itemId.instagramPost(index)} className="tile">
            <Visual name={visual} pictures={story} className="post-image" />
            <b>{title}</b>
            {detail && <small>{detail}</small>}
          </Collectible>
        ))}
      </div>
    </>
  );
}

export function StoriesScreen({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar
        title={t('phoneInvestigation.phone.storyArchive')}
        subtitle={appName(story, 'instagram')}
        back="instagram"
        go={go}
      />
      <div className="pad">
        {story.instagram.stories.map((text, index) => (
          <Collectible key={text} id={itemId.story(index)} className="tile">
            {text}
          </Collectible>
        ))}
      </div>
    </>
  );
}

export function RecordsApp({ story, go, app }: ScreenProps & { app: CaseRecordsId }) {
  return (
    <>
      <AppBar title={appName(story, app)} go={go} />
      <div className="pad">
        {story.records[app].map(({ date, text }, index) => (
          <Collectible key={`${date} ${text}`} id={itemId.record(app, index)} className="tile">
            <small>{date}</small>
            <b>{text}</b>
          </Collectible>
        ))}
      </div>
    </>
  );
}

export function GalleryApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const index = arg === undefined || arg === '' ? -1 : Number(arg);
  const photo = story.photos[index];
  if (!photo)
    return (
      <>
        <AppBar
          title={appName(story, 'gallery')}
          subtitle={t('phoneInvestigation.phone.photos', { count: story.photos.length })}
          go={go}
        />
        <div className="gallery">
          {story.photos.map(({ title, art }, each) => (
            <Collectible key={title} id={itemId.shot(each)} className="shot">
              <GoButton to={{ app: 'gallery', arg: String(each) }} go={go} label={title}>
                <Visual name={art} pictures={story} />
              </GoButton>
            </Collectible>
          ))}
        </div>
      </>
    );
  const { title, date, place, art, sharedWith = t('phoneInvestigation.phone.sharedWithNobody') } = photo;
  return (
    <>
      <AppBar title={title} subtitle={date} back="gallery" go={go} />
      <Collectible id={itemId.photo(index, 'picture')} className="photo">
        <Visual name={art} pictures={story} />
      </Collectible>
      <Collectible id={itemId.photo(index, 'details')} className="meta">
        <div>
          <span>{t('phoneInvestigation.phone.taken')}</span>
          <b dir="ltr">{`${date}.${PHOTO_YEAR}`}</b>
        </div>
        <div>
          <span>{t('phoneInvestigation.phone.place')}</span>
          <b>{place}</b>
        </div>
        <div>
          <span>{t('phoneInvestigation.phone.sharedWith')}</span>
          <b>{sharedWith}</b>
        </div>
      </Collectible>
    </>
  );
}

export function NotesApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const note = story.notes.find((each) => each.id === arg);
  if (!note)
    return (
      <>
        <AppBar
          title={appName(story, 'notes')}
          subtitle={t('phoneInvestigation.phone.notes', { count: story.notes.length })}
          go={go}
        />
        <div className="list">
          {story.notes.map(({ id, name, preview }) => (
            <Collectible key={id} id={itemId.noteRow(id)} className="list-row">
              <GoButton to={{ app: 'notes', arg: id }} go={go} className="list-link">
                <span className="main">
                  <b>{name}</b>
                  <small>{preview}</small>
                </span>
              </GoButton>
            </Collectible>
          ))}
        </div>
      </>
    );
  return (
    <>
      <AppBar title={note.name} back="notes" go={go} />
      <div className="note">
        {note.entries.map(({ date, text }, entry) => (
          <Collectible key={text} id={itemId.noteEntry(note.id, entry)} className="note-entry">
            {date && <b>{date}</b>}
            {text}
          </Collectible>
        ))}
      </div>
    </>
  );
}

export function BrowserApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar title={appName(story, 'web')} subtitle={t('phoneInvestigation.phone.searchHistory')} go={go} />
      <div className="list">
        {story.webHistory.map(({ query, time }, index) => (
          <ListRow
            key={query}
            id={itemId.search(index)}
            title={query}
            subtitle={t('phoneInvestigation.phone.searchSource')}
            time={time}
          />
        ))}
      </div>
    </>
  );
}

export function NotificationsApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar
        title={appName(story, 'notif')}
        subtitle={t('phoneInvestigation.phone.notificationHistory')}
        go={go}
      />
      <div className="list">
        {story.notifications.map(({ from, text, time }, index) => (
          <ListRow
            key={`${from} ${time}`}
            id={itemId.notification(index)}
            title={from}
            subtitle={text}
            time={time}
          />
        ))}
      </div>
    </>
  );
}

export function ScreenTimeApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  const { dailyAverage, change, hourlyUse, nightHours, mostUsed } = story.screenTime;
  const peak = Math.max(...hourlyUse);
  return (
    <>
      <AppBar title={appName(story, 'time')} subtitle={t('phoneInvestigation.phone.thisWeek')} go={go} />
      <div className="pad">
        <Collectible id={itemId.screenTime('average')} className="tile">
          <small>{t('phoneInvestigation.phone.dailyAverage')}</small>
          <b className="big-number">{dailyAverage}</b>
          <small>{change}</small>
        </Collectible>
        <Collectible id={itemId.screenTime('chart')} className="tile">
          <small>{t('phoneInvestigation.phone.useByHour')}</small>
          <div className="chart">
            {hourlyUse.map((use, hour) => (
              <i
                // Each bar is an hour of the day
                // eslint-disable-next-line @eslint-react/no-array-index-key
                key={hour}
                className={hour < nightHours ? 'night' : undefined}
                style={{ height: `${String((use / peak) * 100)}%` }}
              />
            ))}
          </div>
          <div className="chart-axis">
            {CHART_HOURS.map((hour) => (
              <span key={hour}>{hour}</span>
            ))}
          </div>
        </Collectible>
        <Collectible id={itemId.screenTime('mostUsed')} className="tile">
          <small>{t('phoneInvestigation.phone.mostUsed')}</small>
          <b>{mostUsed}</b>
        </Collectible>
      </div>
    </>
  );
}

export function SettingsApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar title={appName(story, 'settings')} subtitle={t('phoneInvestigation.phone.privacy')} go={go} />
      <div className="list">
        {story.settings.map(({ title, rows }, section) => (
          <Fragment key={title}>
            <div className="section-title">{title}</div>
            {rows.map((row, index) => (
              <Collectible key={row.title} id={itemId.setting(section, index)} className="list-row">
                <span className="main">
                  <b>{row.title}</b>
                  <small>{row.detail}</small>
                </span>
                {row.isOn ? <span className="toggle" /> : <span>›</span>}
              </Collectible>
            ))}
          </Fragment>
        ))}
      </div>
    </>
  );
}
