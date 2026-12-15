import type { FeedPostView } from '@beesafe/shared';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { EducatorFeedText } from '../../../content/types.ts';
import { useFormat } from '../../../i18n/format.ts';
import { DEMO_CLASSES } from '../demo-classes.ts';
import { Gain } from './Gain.tsx';
import { recommendations } from './posts.ts';

export interface FitPanelProps {
  posts: readonly FeedPostView[];
  myClass: EducatorFeedText['myClass'];
  onAssign: (post: FeedPostView) => void;
  /** Shows the post in the feed, whatever the filters */
  onGo: (postId: string) => void;
}

const [THIS_CLASS] = DEMO_CLASSES;

/** What suits the teacher's class: the units and lessons that helped other classes most with the sign hers finds hardest */
export function FitPanel({ posts, myClass, onAssign, onGo }: FitPanelProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const { sign } = myClass;
  return (
    <section className="card fit" id="fit" aria-labelledby="fitT">
      <span className="k">{t('educatorFeed.fit.tag')}</span>
      <h2 id="fitT">
        <Trans
          i18nKey="educatorFeed.fit.titleHtml"
          values={{
            className: t(THIS_CLASS.nameKey),
            sign,
            percent: format.number(myClass.correctPercent / 100, { style: 'percent' }),
          }}
          components={{ b: <b /> }}
        />
      </h2>
      <p>
        {t('educatorFeed.fit.text')} <Link to="/teacher/dashboard">{t('educatorFeed.fit.toDashboard')}</Link>
      </p>
      <div className="recs">
        {recommendations(posts, sign).map((post) => (
          <article className="rec" key={post.id}>
            <span className="ty">
              {post.kind === 'unit' ? t('educatorFeed.kinds.unit') : t('educatorFeed.kinds.lesson')} ·{' '}
              {post.authorName}
            </span>
            <h3>{post.title}</h3>
            {post.gain ? (
              <>
                <Gain gain={post.gain} />
                <small>{t('educatorFeed.fit.gain', { sign, count: post.classes })}</small>
              </>
            ) : (
              <small>
                {t('educatorFeed.fit.used', {
                  count: post.classes,
                  thanks: t('educatorFeed.post.thanks', { count: post.thanks }),
                })}
              </small>
            )}
            <div className="row">
              <button
                type="button"
                className="btn sbtn"
                onClick={() => {
                  onAssign(post);
                }}
              >
                {post.kind === 'unit'
                  ? t('educatorFeed.post.assignToClass')
                  : t('educatorFeed.post.forTomorrow')}
              </button>
              <button
                type="button"
                className="ib"
                onClick={() => {
                  onGo(post.id);
                }}
              >
                {t('educatorFeed.post.details')}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
