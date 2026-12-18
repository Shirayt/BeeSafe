import { STAGES, type FeedPostView } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { Gain } from './Gain.tsx';
import { SaveIcon, ThanksIcon } from './icons.tsx';
import { BADGE_CLASS, initialOf } from './posts.ts';
import { useTagLabel } from './tag-label.ts';

/** What the buttons of a post do. The page decides, as it holds the feed and the dialogs */
export interface PostActions {
  thank: (post: FeedPostView) => void;
  save: (post: FeedPostView) => void;
  tryAsStudent: (unitId: string) => void;
  assign: (post: FeedPostView) => void;
}

export interface PostCardProps {
  post: FeedPostView;
  /** How long ago it was written, already in words */
  ago: string;
  actions: PostActions;
}

/** One post of the feed: who wrote it, what it is, how well it worked, and what the teacher can do with it */
export function PostCard({ post, ago, actions }: PostCardProps) {
  const { t } = useTranslation();
  const tagLabel = useTagLabel();
  const isUnit = post.kind === 'unit';
  const { unitId } = post;
  const thanks = t('educatorFeed.post.thanks', { count: post.thanks });
  return (
    <article className="card post" id={post.id}>
      <div className="ph">
        <span className="av" style={{ background: post.color }}>
          {initialOf(post.authorName)}
        </span>
        <span>
          <b>{post.mine ? t('educatorFeed.post.mine', { name: post.authorName }) : post.authorName}</b>
          <small>
            {post.authorRole} · {ago}
          </small>
        </span>
        <span className={`badge ${BADGE_CLASS[post.kind]}`}>
          {isUnit ? t('educatorFeed.kinds.unit') : t('educatorFeed.kinds.lesson')}
        </span>
      </div>
      <h3>{post.title}</h3>
      <p className="sum">{post.summary}</p>
      {post.say && <p className="say">{`"${post.say}"`}</p>}
      {isUnit ? (
        post.peek && (
          <div className="peek">
            <small>{t('educatorFeed.post.fromUnit')}</small>
            {post.peek}
          </div>
        )
      ) : (
        <div className="lsn">
          {post.parts?.map((part) => (
            <span key={part}>{part}</span>
          ))}
        </div>
      )}
      <div className="tags">
        {post.tags.map((tag) => (
          <span key={tag}>{tagLabel(tag)}</span>
        ))}
        <span>{post.grade}</span>
      </div>
      {post.gain && (
        <div className="post-gain">
          <Gain gain={post.gain} />
          <small>{t('educatorFeed.post.gain', { count: post.classes })}</small>
        </div>
      )}
      <div className="meta">
        <span className="ok">{t('educatorFeed.post.checked', { count: STAGES.length })}</span>
        <span>{t('educatorFeed.post.classes', { count: post.classes })}</span>
        <span className="grow"></span>
        <button
          type="button"
          className="ib ty"
          aria-pressed={post.thankedByMe}
          aria-label={thanks}
          onClick={() => {
            actions.thank(post);
          }}
        >
          <ThanksIcon />
          <span>{post.thanks}</span>
        </button>
        <button
          type="button"
          className="ib"
          aria-pressed={post.savedByMe}
          onClick={() => {
            actions.save(post);
          }}
        >
          <SaveIcon />
          {post.savedByMe ? t('educatorFeed.post.saved') : t('educatorFeed.post.save')}
        </button>
        {unitId !== null && (
          <button
            type="button"
            className="ib"
            onClick={() => {
              actions.tryAsStudent(unitId);
            }}
          >
            {t('educatorFeed.post.tryAsStudent')}
          </button>
        )}
        <button
          type="button"
          className="btn sbtn"
          onClick={() => {
            actions.assign(post);
          }}
        >
          {isUnit ? t('educatorFeed.post.assign') : t('educatorFeed.post.forTomorrow')}
        </button>
      </div>
    </article>
  );
}
