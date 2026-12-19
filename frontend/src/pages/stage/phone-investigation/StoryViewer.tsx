import { m, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseHighlight } from '../../../content/types.ts';
import { Visual, type VisualProps } from '../phone-kit/art.tsx';

/* How long a story stays before the next one of its highlight; the last one stays until closed */
const STORY_MS = 5000;

/**
 * A highlight's stories, played over Noa's Instagram profile inside the phone, as in the app: a thin bar for each
 * story, her picture and name with the story's day, the photo with its caption, and a close button. A tap on either
 * side goes to the story before or after it, in this highlight only. With reduced motion, the stories change only by
 * a tap. Only a picture of the app: no replies or reactions, and nothing in it goes on the board
 */
export function StoryViewer({
  highlight,
  account,
  avatar,
  pictures,
  onClose,
}: {
  highlight: CaseHighlight;
  /** The account's name, shown at the top */
  account: string;
  avatar: ReactNode;
  pictures: VisualProps['pictures'];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const calm = useReducedMotion();
  const [at, setAt] = useState(0);
  const { stories } = highlight;
  const story = stories[at];
  const hasNext = at < stories.length - 1;
  const closeRef = useRef<HTMLButtonElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);

  /* It covers the screen of the app: the profile under it goes back to its top, and focus goes to the close button */
  useEffect(() => {
    const view = viewRef.current?.closest('.view');
    if (view) view.scrollTop = 0;
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  /* The next story after a while; each story starts its own timer, and closing stops it */
  useEffect(() => {
    if (calm || !hasNext) return;
    const timer = setTimeout(() => {
      setAt((current) => current + 1);
    }, STORY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [at, calm, hasNext]);

  if (!story) return null;
  return (
    <m.div
      ref={viewRef}
      className="story-viewer"
      role="dialog"
      aria-label={t('phoneInvestigation.phone.igStory', { label: highlight.label })}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        onClose();
      }}
    >
      <span className="story-bars" aria-hidden="true">
        {stories.map(({ date, caption }, each) => (
          <span key={`${date} ${caption}`} className="story-bar">
            {each <= at && (
              <i
                key={each === at ? `now ${String(at)}` : 'seen'}
                className={each === at && hasNext && !calm ? 'playing' : undefined}
                style={{ animationDuration: `${String(STORY_MS)}ms` }}
              />
            )}
          </span>
        ))}
      </span>
      <span className="story-head">
        {avatar}
        <b dir="ltr">{account}</b>
        <time>{story.date}</time>
        <button
          ref={closeRef}
          type="button"
          className="story-close"
          aria-label={t('common.close')}
          onClick={onClose}
        >
          ×
        </button>
      </span>
      <span className="story-photo">
        <Visual name={story.visual} pictures={pictures} className="photo-fill" />
        <span className="story-caption">{story.caption}</span>
      </span>
      {at > 0 && (
        <button
          type="button"
          className="story-tap prev"
          aria-label={t('phoneInvestigation.phone.igStoryPrev')}
          onClick={() => {
            setAt(at - 1);
          }}
        />
      )}
      {hasNext && (
        <button
          type="button"
          className="story-tap next"
          aria-label={t('phoneInvestigation.phone.igStoryNext')}
          onClick={() => {
            setAt(at + 1);
          }}
        />
      )}
    </m.div>
  );
}
