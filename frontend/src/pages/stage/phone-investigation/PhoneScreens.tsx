import type { AppId } from '@beesafe/shared';
import { m } from 'motion/react';
import { Fragment, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseCall, CaseThread, PhoneView } from '../../../content/types.ts';
import { APP_COLORS, APP_ICONS, calendarIcon } from './app-icons.tsx';
import { Visual, type StoryPictures } from './art.tsx';
import { CHART_HOURS, PHOTO_YEAR, threadPhoto } from './case-items.ts';
import { Collectible } from './Collectible.tsx';
import type { Screen } from './collect-context.ts';

/* The screens of Noa's phone */

export interface ScreenProps {
  story: PhoneView;
  go: (screen: Screen) => void;
}

const appName = (story: PhoneView, id: AppId) => story.apps.find((app) => app.id === id)?.name ?? '';

export function AppBar({
  title,
  subtitle,
  back = 'home',
  avatar,
  action,
  go,
}: {
  title: string;
  subtitle?: string | undefined;
  /** The screen "back" goes to: home, or the app's list */
  back?: Screen['app'];
  /** The profile picture by the title */
  avatar?: ReactNode;
  /** A button of the app at the end of the bar */
  action?: ReactNode;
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
      {action}
    </div>
  );
}

/** A chat's profile picture: its photo, or its initial on its position's tone. A photo has no tone behind it */
export function Avatar({ thread, pictures }: { thread: CaseThread; pictures: StoryPictures }) {
  const photo = threadPhoto(pictures, thread);
  if (photo)
    return (
      <span className="ava">
        <Visual name={photo} pictures={pictures} className="photo-fill" />
      </span>
    );
  return (
    <span className="ava" data-tone={thread.tone}>
      {thread.initial}
    </span>
  );
}

/** A button that opens a screen; its data-go and data-arg say which, for the tests */
export function GoButton({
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

export const TileLink = ({ label, to, go }: { label: string; to: Screen; go: (screen: Screen) => void }) => (
  <div className="tile tile-link">
    <GoButton to={to} go={go}>
      {label} ›
    </GoButton>
  </div>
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

/* The icons come in one after another as the home screen shows, quickly; a tap presses one in a little */
const ICON_IN = { opacity: 0, scale: 0.86 };
const ICON_SHOWN = { opacity: 1, scale: 1 };
const ICON_STEP_S = 0.018;
const ICON_TAP = { scale: 0.9 };

export function HomeScreen({ story, go }: ScreenProps) {
  /* The calendar's icon shows today, as on a real phone */
  const today = Number(story.calendar?.today.slice(8) ?? 0);
  /* Each app's flat colour (APP_COLORS), the same as on the board's cards */
  const icon = (id: AppId, order: number) => (
    <m.span
      className="icon"
      style={{ background: APP_COLORS[id] }}
      initial={ICON_IN}
      animate={ICON_SHOWN}
      transition={{ duration: 0.22, ease: 'easeOut', delay: order * ICON_STEP_S }}
      whileTap={ICON_TAP}
    >
      {id === 'calendar' ? calendarIcon(today) : APP_ICONS[id]}
    </m.span>
  );
  return (
    <div className="home">
      <div className="apps">
        {story.apps.map(({ id, name, badge }, order) => (
          <GoButton key={id} to={{ app: id }} go={go} className="app">
            {icon(id, order)}
            <span className="app-name">{name}</span>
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
                {icon(id, story.apps.length)}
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
          title={appName(story, 'messages')}
          subtitle={t('phoneInvestigation.phone.threads', { count: story.threads.length })}
          go={go}
        />
        <div className="list">
          {story.threads.map((row) => (
            <Collectible key={row.id} className="list-row">
              <GoButton to={{ app: 'messages', arg: row.id }} go={go} className="list-link">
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
        back="messages"
        avatar={<Avatar thread={thread} pictures={story} />}
        go={go}
      />
      <div className="chat">
        {thread.days.map(({ date, messages }) => (
          <Fragment key={date}>
            <span className="day">{date}</span>
            {messages.map(({ id, text, time, mine }) => (
              <Collectible key={id} id={id} className={mine ? 'msg me' : 'msg'}>
                {text}
                <time>{time}</time>
              </Collectible>
            ))}
          </Fragment>
        ))}
      </div>
      {thread.draft && (
        <div className="composer">
          <Collectible id={thread.draft.id} className="draft">
            <small>{t('phoneInvestigation.phone.draft')}</small>
            {thread.draft.text}
          </Collectible>
          <span className="send" aria-hidden="true">
            ➤
          </span>
        </div>
      )}
    </>
  );
}

/** The inbox, newest first, and an email opened (arg = its id) */
export function MailApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const { mail } = story.records;
  const email = mail.find(({ id }) => id === arg);
  if (!email)
    return (
      <>
        <AppBar title={appName(story, 'mail')} subtitle={t('phoneInvestigation.phone.inbox')} go={go} />
        <div className="list">
          {mail.toReversed().map(({ id, from, subject, date, body, unread }) => (
            <Collectible key={id} className={unread ? 'list-row mail-row unread' : 'list-row mail-row'}>
              <GoButton to={{ app: 'mail', arg: id }} go={go} className="list-link">
                <span className="ava">{from.charAt(0)}</span>
                <span className="main">
                  <span className="mail-top">
                    <b>{from}</b>
                    <time>{date}</time>
                  </span>
                  <span className="subject">{subject}</span>
                  <small>{body.join(' ')}</small>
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
        title={appName(story, 'mail')}
        subtitle={t('phoneInvestigation.phone.inbox')}
        back="mail"
        go={go}
      />
      <Collectible id={email.id} className="mail">
        <h2>{email.subject}</h2>
        <div className="mail-from">
          <span className="ava">{email.from.charAt(0)}</span>
          <span className="main">
            <b>{email.from}</b>
            <small>{t('phoneInvestigation.phone.mailToMe')}</small>
          </span>
          <time>{`${email.date} ${email.time}`}</time>
        </div>
        <div className="mail-body">
          {email.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Collectible>
    </>
  );
}

/* The call's arrow: in, out, or in and not answered (in red, by its row) */
const CALL_ARROW: Record<CaseCall['kind'], string> = {
  incoming: 'M17 7L7 17M7 9v8h8',
  outgoing: 'M7 17L17 7M9 7h8v8',
  missed: 'M17 7L7 17M7 9v8h8',
};

/** The call history: all the calls, or the missed ones only, newest first. Nothing here is called for real */
export function CallsApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  const [missedOnly, setMissedOnly] = useState(false);
  const calls = story.records.calls.filter((call) => !missedOnly || call.kind === 'missed');
  return (
    <>
      <AppBar title={appName(story, 'calls')} go={go} />
      <div className="call-tabs" role="group" aria-label={t('phoneInvestigation.phone.callsShown')}>
        {[false, true].map((missed) => (
          <button
            key={String(missed)}
            type="button"
            aria-pressed={missedOnly === missed}
            onClick={() => {
              setMissedOnly(missed);
            }}
          >
            {missed ? t('phoneInvestigation.phone.callsMissed') : t('phoneInvestigation.phone.callsAll')}
          </button>
        ))}
      </div>
      <ul className="list calls">
        {calls.map(({ id, thread: threadId, name, kind, date, time }) => {
          /* The chat of the person gives the picture and the name; with no chat, the call's own name and an initial */
          const thread = story.threads.find(({ id }) => id === threadId);
          return (
            <li key={id}>
              <Collectible id={id} className={`list-row call ${kind}`}>
                {thread ? (
                  <Avatar thread={thread} pictures={story} />
                ) : (
                  <span className="ava" style={{ background: 'var(--pink-strong)' }}>
                    {Array.from(name)[0] ?? ''}
                  </span>
                )}
                <span className="main">
                  <b>{thread?.name ?? name}</b>
                  <small>
                    <svg className="call-arrow" viewBox="0 0 24 24" aria-hidden="true">
                      <path d={CALL_ARROW[kind]} />
                    </svg>
                    {t(`phoneInvestigation.phone.call.${kind}`)}
                  </small>
                </span>
                <span className="side">
                  <time>{date}</time>
                  <time>{time}</time>
                </span>
              </Collectible>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function GalleryApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const photo = story.photos.find(({ id }) => id === arg);
  if (!photo)
    return (
      <>
        <AppBar
          title={appName(story, 'gallery')}
          subtitle={t('phoneInvestigation.phone.photos', { count: story.photos.length })}
          go={go}
        />
        <div className="gallery">
          {story.photos.map(({ id, title, art }) => (
            <div key={id} className="shot">
              <GoButton to={{ app: 'gallery', arg: id }} go={go} label={title}>
                <Visual name={art} pictures={story} />
              </GoButton>
            </div>
          ))}
        </div>
      </>
    );
  const { title, date, place, art, sharedWith = t('phoneInvestigation.phone.sharedWithNobody') } = photo;
  return (
    <>
      <AppBar title={title} subtitle={date} back="gallery" go={go} />
      <Collectible id={photo.id} className="photo">
        <Visual name={art} pictures={story} />
      </Collectible>
      <Collectible className="meta">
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
            <Collectible key={id} className="list-row">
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
        {note.entries.map(({ id, date, text }) => (
          <Collectible key={id} id={id} className="note-entry">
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
      <AppBar
        title={appName(story, 'browser')}
        subtitle={t('phoneInvestigation.phone.searchHistory')}
        go={go}
      />
      <div className="list">
        {story.webHistory.map(({ id, query, time, site }) => (
          <ListRow
            key={id}
            id={id}
            title={query}
            subtitle={site ?? t('phoneInvestigation.phone.searchSource')}
            time={time}
          />
        ))}
      </div>
    </>
  );
}

export function ScreenTimeApp({ story, go }: ScreenProps) {
  const { t } = useTranslation();
  if (!story.screenTime) return <AppBar title={appName(story, 'screen-time')} go={go} />;
  const { id, dailyAverage, change, hourlyUse, nightHours, mostUsed } = story.screenTime;
  const peak = Math.max(1, ...hourlyUse);
  return (
    <>
      <AppBar
        title={appName(story, 'screen-time')}
        subtitle={t('phoneInvestigation.phone.thisWeek')}
        go={go}
      />
      <div className="pad">
        <Collectible className="tile">
          <small>{t('phoneInvestigation.phone.dailyAverage')}</small>
          <b className="big-number">{dailyAverage}</b>
          <small>{change}</small>
        </Collectible>
        <Collectible id={id} className="tile">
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
        <Collectible className="tile">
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
        {story.settings.map(({ title, rows }) => (
          <Fragment key={title}>
            <div className="section-title">{title}</div>
            {rows.map((row) => (
              <Collectible key={row.title} className="list-row">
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
