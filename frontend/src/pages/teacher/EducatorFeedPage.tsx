import type { FeedPostView } from '@beesafe/shared';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { feedQuery, usePublishPost, useReaction } from '../../api/feed.ts';
import { useUpdateMe } from '../../api/me.ts';
import { TeacherHeader } from '../../components/TeacherHeader.tsx';
import { useToast } from '../../components/toast-context.ts';
import { useContent } from '../../content/content.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useFormat } from '../../i18n/format.ts';
import { DEFAULT_LANG } from '../../i18n/languages.ts';
import { TEACHER_PAGE } from '../../styles/sheets.ts';
import { prefersReducedMotion } from '../stage/kit/reduced-motion.ts';
import { defaultDueDate, parseDueDate } from './create-unit/create-unit.ts';
import { DEMO_CLASSES } from './demo-classes.ts';
import { AssignDialog } from './educator-feed/AssignDialog.tsx';
import { FeedBars } from './educator-feed/FeedBars.tsx';
import { FitPanel } from './educator-feed/FitPanel.tsx';
import feedExtraCss from './educator-feed/educator-feed-extra.css?inline';
import feedCss from './educator-feed/educator-feed.css?inline';
import { PostCard, type PostActions } from './educator-feed/PostCard.tsx';
import {
  ageOf,
  filterPosts,
  formatAge,
  postsInLanguage,
  tagButtons,
  withOwnTag,
  type KindFilter,
} from './educator-feed/posts.ts';
import { ShareDialog } from './educator-feed/ShareDialog.tsx';
import { SideCards } from './educator-feed/SideCards.tsx';

/* In the order their rules count on: the shared sheets, then the page's own, which may change the shared look */
const SHEETS = [...TEACHER_PAGE, feedCss, feedExtraCss];

/* Every message on this page stays a little longer than the shared default: some have a link to click */
const TOAST_MS = 4200;
/* The posts' top is scrolled to a little under the top of the screen, so the sticky bar does not cover it */
const SCROLL_MARGIN_PX = 90;

type Dialog = { kind: 'assign'; post: FeedPostView } | { kind: 'share' } | null;

/** /teacher/feed: units and lessons other teachers shared, what suits the teacher's class, and sharing her own */
export function EducatorFeedPage() {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  return (
    <>
      <title>{t('educatorFeed.pageTitle')}</title>
      <TeacherHeader school />
      <EducatorFeed />
    </>
  );
}

function EducatorFeed() {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  const format = useFormat();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: sent } = useSuspenseQuery(feedQuery());
  const { data: feedText } = useContent('educatorFeed');
  const { data: createUnitText } = useContent('createUnit');
  const reaction = useReaction();
  const publish = usePublishPost();
  const updateMe = useUpdateMe();

  const [tag, setTag] = useState<string | null>(null);
  const [kind, setKind] = useState<KindFilter>('all');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  /* A post to scroll to; a new object each time, so asking for the same post twice scrolls twice */
  const [target, setTarget] = useState<{ id: string } | null>(null);
  const [now] = useState(() => Date.now());
  const [defaultDue] = useState(() => defaultDueDate(new Date()));
  const postsRef = useRef<HTMLDivElement>(null);

  const ownTag = t('units.feedPost.mineTag');
  const posts = useMemo(
    () => postsInLanguage(sent, lang).map((post) => withOwnTag(post, ownTag)),
    [sent, lang, ownTag],
  );
  const filters = { tag, kind, query: search.trim() };
  const shown = filterPosts(posts, filters, lang);

  useEffect(() => {
    if (!target) return;
    const element = document.getElementById(target.id);
    if (!element) return;
    const still = prefersReducedMotion();
    element.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    if (!still)
      element.animate([{ boxShadow: '0 0 0 6px #FFD95A' }, { boxShadow: '0 3px 0 var(--pop)' }], {
        duration: 1400,
      });
  }, [target]);

  const clearFilters = () => {
    setTag(null);
    setKind('all');
  };
  /* Shows a post in the feed: the filters that hide it are cleared first */
  const go = (postId: string) => {
    clearFilters();
    setSearch('');
    setTarget({ id: postId });
  };

  const tryAsStudent = (unitId: string) => {
    updateMe.mutate(
      { currentUnitId: unitId },
      {
        onSuccess: () => {
          void navigate('/');
        },
      },
    );
  };

  const actions: PostActions = {
    thank: (post) => {
      reaction.mutate({ postId: post.id, kind: 'thanks', on: !post.thankedByMe });
    },
    save: (post) => {
      const on = !post.savedByMe;
      reaction.mutate(
        { postId: post.id, kind: 'save', on },
        {
          onSuccess: () => {
            toast.show(t(on ? 'educatorFeed.toast.saved' : 'educatorFeed.toast.unsaved'), {
              duration: TOAST_MS,
            });
          },
        },
      );
    },
    tryAsStudent,
    assign: (post) => {
      if (post.kind === 'unit') {
        setDialog({ kind: 'assign', post });
        return;
      }
      /* A lesson is not assigned: it is added to tomorrow's lesson plan */
      toast.show(
        <>
          {t('educatorFeed.toast.lessonAdded', { title: post.title })}{' '}
          <Link to="/teacher/dashboard">{t('educatorFeed.toast.toDashboard')}</Link>
        </>,
        { duration: TOAST_MS },
      );
    },
  };

  const assigned = (post: FeedPostView, due: string) => {
    setDialog(null);
    const date = parseDueDate(due);
    const { unitId } = post;
    toast.show(
      <>
        {t('educatorFeed.toast.assigned', {
          title: post.title,
          className: t(DEMO_CLASSES[0].nameKey),
          date: date ? format.date(date, { day: 'numeric', month: 'numeric', timeZone: 'UTC' }) : '',
        })}{' '}
        {unitId !== null && (
          <Link
            to="/"
            onClick={(event) => {
              event.preventDefault();
              tryAsStudent(unitId);
            }}
          >
            {t('educatorFeed.toast.seeAsStudent')}
          </Link>
        )}
      </>,
      { duration: TOAST_MS },
    );
  };

  const share = ({ unitId, say }: { unitId: string; say: string }) => {
    const { name, role, grade } = createUnitText.demoTeacher;
    publish.mutate(
      { unitId, ...(say && { say }), authorName: name, authorRole: role, grade },
      {
        onSuccess: () => {
          setDialog(null);
          clearFilters();
          toast.show(t('educatorFeed.toast.shared'), { duration: TOAST_MS });
          const top = postsRef.current?.getBoundingClientRect().top ?? 0;
          window.scrollTo({
            top: top + window.scrollY - SCROLL_MARGIN_PX,
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          });
        },
      },
    );
  };

  const closeDialog = () => {
    setDialog(null);
  };

  return (
    <>
      <main className="wrap">
        <div className="head">
          <div>
            <h1>
              <span>{t('teacher.nav.feed')}</span> <span className="demo">{t('teacher.demoData')}</span>
            </h1>
            <p>{t('educatorFeed.lead')}</p>
          </div>
          <button
            type="button"
            className="btn"
            id="share"
            onClick={() => {
              setDialog({ kind: 'share' });
            }}
          >
            {t('educatorFeed.shareButton')}
          </button>
        </div>
        <FitPanel posts={posts} myClass={feedText.myClass} onAssign={actions.assign} onGo={go} />
        <div className="fgrid">
          <section aria-label={t('educatorFeed.label')}>
            <FeedBars
              filters={filters}
              search={search}
              tags={tagButtons(posts)}
              onSearch={setSearch}
              onTag={setTag}
              onKind={setKind}
            />
            <div className="posts" id="posts" ref={postsRef}>
              {shown.length > 0 ? (
                shown.map((post) => {
                  const age = ageOf(post.createdAt, now);
                  return (
                    <PostCard
                      key={post.id}
                      post={post}
                      ago={age ? formatAge(age, lang) : t('units.feedPost.now')}
                      actions={actions}
                    />
                  );
                })
              ) : (
                <div className="card empty">{t('educatorFeed.empty')}</div>
              )}
            </div>
          </section>
          <SideCards posts={posts} onGo={go} />
        </div>
      </main>
      {dialog?.kind === 'assign' && (
        <AssignDialog
          post={dialog.post}
          defaultDue={defaultDue}
          onClose={closeDialog}
          onAssign={(due) => {
            assigned(dialog.post, due);
          }}
        />
      )}
      {dialog?.kind === 'share' && (
        <Suspense fallback={null}>
          <ShareDialog busy={publish.isPending} onClose={closeDialog} onShare={share} />
        </Suspense>
      )}
    </>
  );
}
