import { useTranslation } from 'react-i18next';
import { Visual } from './art.tsx';
import { itemId } from './case-items.ts';
import { Collectible } from './Collectible.tsx';
import { AppBar, GoButton, type ScreenProps } from './PhoneScreens.tsx';

/* Noa's Instagram: her profile with its counters, bio, highlights and grid of posts, and a post opened with its
   picture, likes and comments. The account, the highlights (the story archive) and each post can go on the board */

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
  const { t } = useTranslation();
  const { status, account, displayName, bio, counts, highlights, posts } = story.instagram;
  const appName = story.apps.find((app) => app.id === 'instagram')?.name ?? '';
  const index = arg === undefined || arg === '' ? -1 : Number(arg);
  const post = posts[index];

  if (post)
    return (
      <>
        <AppBar
          title={t('phoneInvestigation.phone.igPosts')}
          subtitle={account.name}
          back="instagram"
          go={go}
        />
        <Collectible id={itemId.instagramPost(index)} className="ig-post">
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
        <Collectible id={itemId.instagram('account')} className="ig-head">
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
        <Collectible id={itemId.instagram('archive')} className="ig-highlights">
          <ul aria-label={t('phoneInvestigation.phone.igHighlights')}>
            {highlights.map(({ emoji, label }) => (
              <li key={label}>
                <GoButton to={{ app: 'stories' }} go={go} className="ig-highlight">
                  <span className="ig-bubble" aria-hidden="true">
                    {emoji}
                  </span>
                  {label}
                </GoButton>
              </li>
            ))}
          </ul>
        </Collectible>
        <span className="ig-tabs" aria-hidden="true">
          <svg viewBox="0 0 24 24" {...ICON}>
            <path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" />
          </svg>
        </span>
        <ul className="ig-grid" aria-label={t('phoneInvestigation.phone.igGrid', { name: displayName })}>
          {posts.map(({ title, visual }, each) => (
            <li key={title}>
              <GoButton to={{ app: 'instagram', arg: String(each) }} go={go} label={title}>
                <Visual name={visual} pictures={story} className="photo-fill" />
              </GoButton>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
