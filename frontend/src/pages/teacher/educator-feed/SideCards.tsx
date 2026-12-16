import type { FeedPostView } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { initialOf, mostThanked } from './posts.ts';

export interface SideCardsProps {
  posts: readonly FeedPostView[];
  /** Shows the post in the feed, whatever the filters */
  onGo: (postId: string) => void;
}

/** Beside the feed: the posts that helped most this month, and how sharing works */
export function SideCards({ posts, onGo }: SideCardsProps) {
  const { t } = useTranslation();
  return (
    <aside className="fside">
      <div className="card">
        <h3>{t('educatorFeed.top')}</h3>
        <ol className="top3" id="top3">
          {mostThanked(posts).map((post) => (
            <li key={post.id}>
              <span className="av" style={{ background: post.color }}>
                {initialOf(post.authorName)}
              </span>
              <span>
                <a
                  href={`#${post.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    onGo(post.id);
                  }}
                >
                  {post.title}
                </a>
                <small>
                  {t('educatorFeed.post.thanks', { count: post.thanks })} ·{' '}
                  {t('educatorFeed.post.classes', { count: post.classes })}
                </small>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="card rule">
        <h3>{t('educatorFeed.rules.title')}</h3>
        <ul>
          <li>{t('educatorFeed.rules.checked')}</li>
          <li>{t('educatorFeed.rules.copy')}</li>
          <li>{t('educatorFeed.rules.data')}</li>
        </ul>
      </div>
    </aside>
  );
}
