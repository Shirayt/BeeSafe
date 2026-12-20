import { AnimatePresence } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Visual } from './art.tsx';
import { Collectible } from './Collectible.tsx';
import { AppBar, GoButton, type ScreenProps } from './PhoneScreens.tsx';
import { StoryViewer } from './StoryViewer.tsx';

/* Noa's Instagram: her profile with its counters, bio, highlights and grid of posts, and a post opened with its
   picture, likes and comments. A highlight plays its stories over the profile (StoryViewer). What the story marks
   as evidence or collectible goes on the board: the account and the posts; the highlights never do */

const ICON = {
  stroke: 'currentColor',
  strokeWidth: 1.8,
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** The row of actions under a post, as in the app; they are only a picture */
const PostActions = () => (
  <span className="ig-actions" aria-hidden="true">
    <svg viewBox="0 0 24 24" {...ICON}>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
    <svg viewBox="0 0 24 24" {...ICON}>
      <path d="M20 12a8 8 0 1 1-3.2-6.4A8 8 0 0 1 20 12zM20 20l-2.6-2.6" />
    </svg>
    <svg viewBox="0 0 24 24" {...ICON}>
      <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />
    </svg>
    <svg className="ig-save" viewBox="0 0 24 24" {...ICON}>
      <path d="M6 3h12v18l-6-4-6 4z" />
    </svg>
  </span>
);

/** Her round picture with the ring of the app; her initial, since the account shows no photo of her */
function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span className={small ? 'ig-avatar small' : 'ig-avatar'} aria-hidden="true">
      <span>{name.charAt(0)}</span>
    </span>
  );
}

export function InstagramApp({ story, go, arg }: ScreenProps & { arg?: string | undefined }) {
  const appName = story.apps.find((app) => app.id === 'instagram')?.name ?? '';
  if (!story.instagram) return <AppBar title={appName} go={go} />;
  return <Feed story={story} instagram={story.instagram} go={go} arg={arg} appName={appName} />;
}

function Feed({
  instagram,
  appName,
  story,
  go,
  arg,
}: ScreenProps & {
  instagram: NonNullable<ScreenProps['story']['instagram']>;
  appName: string;
  arg?: string | undefined;
}) {
  const { t } = useTranslation();
  const { status, account, displayName, bio, counts, highlights, posts } = instagram;
  const post = posts.find(({ id }) => id === arg);
  /* The highlight whose stories are shown over the profile */
  const [viewing, setViewing] = useState<number | null>(null);
  const highlight = viewing === null ? undefined : highlights[viewing];
  /* Closed, focus returns to the highlight it was opened from */
  const highlightsRef = useRef<HTMLUListElement>(null);
  const closedRef = useRef<number | null>(null);
  useEffect(() => {
    if (viewing !== null || closedRef.current === null) return;
    highlightsRef.current
      ?.querySelector<HTMLElement>(`[data-highlight="${String(closedRef.current)}"]`)
      ?.focus({ preventScroll: true });
    closedRef.current = null;
  }, [viewing]);

  if (post)
    return (
      <>
        <AppBar
          title={t('phoneInvestigation.phone.igPosts')}
          subtitle={account.name}
          back="instagram"
          go={go}
        />
        <Collectible id={post.id} className="ig-post">
          <span className="ig-post-head">
            <Avatar name={displayName} small />
            <b dir="ltr">{account.name}</b>
          </span>
          <span className="ig-post-image">
            <Visual name={post.visual} pictures={story} className="photo-fill" />
          </span>
          <span className="ig-post-body">
            <PostActions />
            <b className="ig-likes">{t('phoneInvestigation.phone.likes', { count: post.likes })}</b>
            <span className="ig-caption">
              <b dir="ltr">{account.name}</b> {post.title}
            </span>
            {post.comments.map(({ from, text }) => (
              <span key={`${from} ${text}`} className="ig-comment">
                <b dir="ltr">{from}</b> {text}
              </span>
            ))}
            {post.detail && <small className="ig-date">{post.detail}</small>}
          </span>
        </Collectible>
      </>
    );

  return (
    <>
      <AppBar title={appName} subtitle={status} go={go} />
      <div className="ig">
        <Collectible id={account.id} className="ig-head">
          <span className="ig-top">
            <Avatar name={displayName} />
            <dl className="ig-counts">
              <div>
                <dt>{t('phoneInvestigation.phone.igPosts')}</dt>
                <dd>{counts.posts}</dd>
              </div>
              <div>
                <dt>{t('phoneInvestigation.phone.igFollowers')}</dt>
                <dd>{counts.followers}</dd>
              </div>
              <div>
                <dt>{t('phoneInvestigation.phone.igFollowing')}</dt>
                <dd>{counts.following}</dd>
              </div>
            </dl>
          </span>
          <b className="ig-user" dir="ltr">
            {account.name}
          </b>
          <span className="ig-name">{displayName}</span>
          {bio.map((line) => (
            <span key={line} className="ig-bio">
              {line}
            </span>
          ))}
          <small className="ig-public">{account.detail}</small>
        </Collectible>
        <div className="ig-highlights">
          <ul ref={highlightsRef} aria-label={t('phoneInvestigation.phone.igHighlights')}>
            {highlights.map(({ cover, label }, each) => (
              <li key={label}>
                <button
                  type="button"
                  className="ig-highlight"
                  data-highlight={each}
                  onClick={() => {
                    setViewing(each);
                  }}
                >
                  <span className="ig-bubble" aria-hidden="true">
                    <Visual name={cover} pictures={story} className="photo-fill" />
                  </span>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <span className="ig-tabs" aria-hidden="true">
          <svg viewBox="0 0 24 24" {...ICON}>
            <path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" />
          </svg>
        </span>
        <ul className="ig-grid" aria-label={t('phoneInvestigation.phone.igGrid', { name: displayName })}>
          {posts.map(({ id, title, visual }) => (
            <li key={id}>
              <GoButton to={{ app: 'instagram', arg: id }} go={go} label={title}>
                <Visual name={visual} pictures={story} className="photo-fill" />
              </GoButton>
            </li>
          ))}
        </ul>
      </div>
      <AnimatePresence>
        {highlight && (
          <StoryViewer
            key={viewing}
            highlight={highlight}
            account={account.name}
            avatar={<Avatar name={displayName} small />}
            pictures={story}
            onClose={() => {
              closedRef.current = viewing;
              setViewing(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
