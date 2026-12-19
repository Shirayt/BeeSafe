import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Visual } from './art.tsx';
import { Collectible } from './Collectible.tsx';
import { AppBar, GoButton, TileLink, type ScreenProps } from './PhoneScreens.tsx';

/* Pixo: Noa's own profile, built as the other profiles are (Talia's, Dani's), with her picture that opens large;
   the profiles of her friends; and its notifications, behind the bell in its bar */

/** The screen of Pixo's notifications (arg) */
const NOTIFICATIONS = 'notifications';

/** A profile's numbers: days on the app, friends and posts */
function Stats({ stats, app }: { stats: { days: number; friends: number; posts: number }; app: string }) {
  const { t } = useTranslation();
  return (
    <div className="stats">
      <span>
        <b>{stats.days}</b>
        {t('phoneInvestigation.phone.daysOnApp', { app })}
      </span>
      <span>
        <b>{stats.friends}</b>
        {t('phoneInvestigation.phone.friends')}
      </span>
      <span>
        <b>{stats.posts}</b>
        {t('phoneInvestigation.phone.posts')}
      </span>
    </div>
  );
}

/** The head of a profile: the cover, then the picture with its name and bio */
function ProfileHead({ photo, title, bio }: { photo: ReactNode; title: string; bio: string }) {
  return (
    <>
      {photo}
      <div className="profile-name">
        <b>{title}</b>
        <small>{bio}</small>
      </div>
    </>
  );
}

export function PixoApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const { t } = useTranslation();
  const pixo = story.apps.find((app) => app.id === 'pixo')?.name ?? '';
  if (arg === NOTIFICATIONS) return <Notifications story={story} go={go} pixo={pixo} />;
  const profile = story.profiles.find(({ id }) => id === arg);
  if (!profile)
    return story.myProfile ? (
      <MyProfile mine={story.myProfile} story={story} go={go} pixo={pixo} />
    ) : (
      <ProfileList story={story} go={go} pixo={pixo} />
    );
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
        <ProfileHead
          photo={
            <Collectible id={profile.id} className="profile-photo">
              <span className="frame">
                <Visual name={profile.visual} pictures={story} className="photo-fill" />
              </span>
            </Collectible>
          }
          title={profile.title}
          bio={profile.bio}
        />
        <Collectible className="tile">
          <small>{t('phoneInvestigation.phone.account')}</small>
          <Stats stats={profile.stats} app={pixo} />
        </Collectible>
        <Collectible className="tile">
          <small>{t('phoneInvestigation.phone.about')}</small>
          {profile.about}
        </Collectible>
        <Collectible className="tile">
          <small>{t('phoneInvestigation.phone.posts')}</small>
          {profile.posts}
        </Collectible>
      </div>
    </>
  );
}

/**
 * Noa's profile, as Talia's: her picture, which opens large in the phone to look at closely, her name and bio, her
 * numbers, and her friends' profiles. The picture (with its name and line) is the item for the board, here and when
 * it is open large
 */
function MyProfile({
  mine,
  story,
  go,
  pixo,
}: Pick<ScreenProps, 'story' | 'go'> & {
  mine: NonNullable<ScreenProps['story']['myProfile']>;
  pixo: string;
}) {
  const { t } = useTranslation();
  const [large, setLarge] = useState(false);
  const { id, name, detail, visual, title, bio, stats } = mine;
  const openRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  /* Focus goes to the button that closes the picture as it opens, and back to the picture as it closes; not when the
     profile first shows */
  const openedRef = useRef(false);
  useEffect(() => {
    if (large) {
      openedRef.current = true;
      closeRef.current?.focus();
    } else if (openedRef.current) openRef.current?.focus();
  }, [large]);
  /* Escape closes the picture, also when focus has left it (its ＋ turns off once pressed) */
  useEffect(() => {
    if (!large) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLarge(false);
    };
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('keydown', close);
    };
  }, [large]);

  const item = (picture: ReactNode) => (
    <Collectible id={id} className={large ? 'viewer-photo' : 'profile-photo mine'}>
      {picture}
      <span className="my-name">
        <b>{name}</b>
        <small>{detail}</small>
      </span>
    </Collectible>
  );

  if (large)
    return (
      <div className="viewer" role="dialog" aria-label={t('phoneInvestigation.phone.photoOf', { name })}>
        <div className="viewer-bar">
          <button
            ref={closeRef}
            type="button"
            className="viewer-close"
            aria-label={t('phoneInvestigation.phone.closePhoto')}
            onClick={() => {
              setLarge(false);
            }}
          >
            ×
          </button>
          <b>{t('phoneInvestigation.phone.profilePhotoOf', { name: title })}</b>
        </div>
        {item(
          <span className="viewer-image">
            <Visual name={visual} pictures={story} className="photo-fill" />
          </span>,
        )}
      </div>
    );

  return (
    <>
      <AppBar
        title={pixo}
        subtitle={t('phoneInvestigation.phone.myProfile')}
        action={<Bell go={go} />}
        go={go}
      />
      <div className="cover" />
      <div className="pad">
        <ProfileHead
          photo={item(
            <button
              ref={openRef}
              type="button"
              className="frame"
              aria-label={t('phoneInvestigation.phone.openPhoto', { name: title })}
              onClick={() => {
                setLarge(true);
              }}
            >
              <Visual name={visual} pictures={story} />
              <span className="zoom" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <circle cx="10.5" cy="10.5" r="6" />
                  <path d="M15 15l5 5M10.5 8v5M8 10.5h5" />
                </svg>
              </span>
            </button>,
          )}
          title={title}
          bio={bio}
        />
        <div className="tile">
          <small>{t('phoneInvestigation.phone.account')}</small>
          <Stats stats={stats} app={pixo} />
        </div>
        <div className="section-title">{t('phoneInvestigation.phone.friendsProfiles')}</div>
        {story.profiles.map(({ id, name }) => (
          <TileLink
            key={id}
            label={t('phoneInvestigation.phone.profileOf', { name })}
            to={{ app: 'pixo', arg: id }}
            go={go}
          />
        ))}
      </div>
    </>
  );
}

/** The bell in Pixo's bar, to its notifications */
function Bell({ go }: Pick<ScreenProps, 'go'>) {
  const { t } = useTranslation();
  return (
    <GoButton
      to={{ app: 'pixo', arg: NOTIFICATIONS }}
      go={go}
      className="bar-action bell"
      label={t('phoneInvestigation.phone.pixoNotifications')}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0" />
      </svg>
    </GoButton>
  );
}

/** Pixo's first screen when the phone's owner has no profile of her own in the case: the profiles there are */
function ProfileList({ story, go, pixo }: Pick<ScreenProps, 'story' | 'go'> & { pixo: string }) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar title={pixo} action={<Bell go={go} />} go={go} />
      <div className="pad">
        <div className="section-title">{t('phoneInvestigation.phone.friendsProfiles')}</div>
        {story.profiles.map(({ id, name }) => (
          <TileLink
            key={id}
            label={t('phoneInvestigation.phone.profileOf', { name })}
            to={{ app: 'pixo', arg: id }}
            go={go}
          />
        ))}
      </div>
    </>
  );
}

/** Pixo's notifications, newest first: a picture (or initial), what happened, and when */
function Notifications({ story, go, pixo }: Pick<ScreenProps, 'story' | 'go'> & { pixo: string }) {
  const { t } = useTranslation();
  return (
    <>
      <AppBar title={pixo} subtitle={t('phoneInvestigation.phone.pixoNotifications')} back="pixo" go={go} />
      <ul className="list pixo-notifications">
        {story.pixoNotifications.map(({ id, initial, visual, text, detail, time }) => (
          <li key={id}>
            <Collectible id={id} className="list-row pixo-notification">
              <span className="ava">
                {visual ? <Visual name={visual} pictures={story} className="photo-fill" /> : initial}
              </span>
              <span className="main">
                <b>{text}</b>
                {detail && <small>{detail}</small>}
              </span>
              <time>{time}</time>
            </Collectible>
          </li>
        ))}
      </ul>
    </>
  );
}
