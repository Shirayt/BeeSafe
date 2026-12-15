import { useTranslation } from 'react-i18next';
import type { FeedTab, PhoneFeedText } from '../../../content/types.ts';
import { AppBar } from './AppBar.tsx';
import { FeedArt, GalleryPicture } from './feed-art.tsx';
import type { PhoneNavigation, PixoState } from './screen.ts';
import { Tap } from './Tap.tsx';

/* The clue of the small "sponsored" label (T('ad') on the old page) */
const AD_CLUE = 'ad';

export interface PixoAppProps {
  story: PhoneFeedText;
  name: string;
  pixo: PixoState;
  navigation: PhoneNavigation;
}

/** Pixo, the photo app: the feed, Noa's profile and her activity */
export function PixoApp({ story, name, pixo, navigation }: PixoAppProps) {
  const { t } = useTranslation();
  const tabs: readonly [FeedTab, string][] = [
    ['feed', t('phoneFeed.tabs.home')],
    ['me', t('phoneInvestigation.phone.myProfile')],
    ['act', t('phoneFeed.tabs.activity')],
  ];
  return (
    <>
      <AppBar title={name} go={navigation.go} />
      <div className="ftabs">
        {tabs.map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            data-tab={tab}
            aria-current={pixo.tab === tab}
            onClick={() => {
              navigation.setTab(tab);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {pixo.tab === 'feed' ? (
        <Feed story={story} pixo={pixo} navigation={navigation} />
      ) : pixo.tab === 'me' ? (
        <Profile story={story} />
      ) : (
        <Activity story={story} />
      )}
    </>
  );
}

function Feed({ story, pixo, navigation }: Omit<PixoAppProps, 'name'>) {
  const { t } = useTranslation();
  return (
    <div className="fd">
      {story.posts.map((post, i) => {
        const flipped = pixo.flipped.has(i);
        return (
          <div key={post.account} className="post">
            <div className="ph2">
              <span className="ava" style={{ background: post.color }}>
                {post.initial}
              </span>
              <span>
                <b>{post.account}</b>
                <small>{post.detail}</small>
              </span>
              {post.sponsored && (
                <Tap element="span" className="adtag" item={{ clue: AD_CLUE }}>
                  {t('phoneFeed.post.sponsored')}
                </Tap>
              )}
            </div>
            <div className={flipped ? 'pimg flip' : 'pimg'} id={`pi${String(i)}`}>
              <div className="pin2">
                <div className="face">
                  <FeedArt name={post.image} />
                </div>
                <div className="face raw">
                  <FeedArt name={post.rawImage} />
                  <Tap className="anno" item={post.behindTheScenes} general={story.ordinary.post}>
                    {post.behindTheScenes.text}
                  </Tap>
                </div>
              </div>
            </div>
            <div className="pact">
              <button
                type="button"
                className="bts"
                data-bts={i}
                onClick={() => {
                  navigation.toggleFlipped(i);
                }}
              >
                {flipped ? t('phoneFeed.post.backToPost') : t('phoneFeed.post.behind')}
              </button>
              <button
                type="button"
                className="whyb"
                data-why={i}
                onClick={() => {
                  navigation.toggleWhy(i);
                }}
              >
                {t('phoneFeed.post.why')}
              </button>
              <span className="lk">♥ {post.likes}</span>
            </div>
            <div className="cap">
              <b>{post.account}</b> {post.caption}
            </div>
            <Tap
              element="button"
              className="whyp"
              item={post.reason}
              general={story.ordinary.reason}
              hidden={!pixo.whys.has(i)}
            >
              <b className="why-label">{t('phoneFeed.post.why')}</b>
              {post.reason.text}
            </Tap>
          </div>
        );
      })}
    </div>
  );
}

function Profile({ story }: { story: PhoneFeedText }) {
  const { t } = useTranslation();
  const { name, initial, stats, photos, archive } = story.profile;
  return (
    <div className="pad">
      <div className="me-head">
        <span className="ava me-ava">{initial}</span>
        <div>
          <b className="me-name">{name}</b>
          <div className="stats me-stats">
            <span>
              <b>{stats.posts}</b>
              {t('phoneInvestigation.phone.posts')}
            </span>
            <span>
              <b>{stats.followers}</b>
              {t('phoneFeed.profile.followers')}
            </span>
            <span>
              <b>{stats.following}</b>
              {t('phoneFeed.profile.following')}
            </span>
          </div>
        </div>
      </div>
      <div className="gal me-gal">
        {photos.map((photo) => (
          <Tap key={photo} element="button" item={{}} general={story.ordinary.profilePhoto}>
            <GalleryPicture index={photo} />
          </Tap>
        ))}
      </div>
      <Tap className="cardx" item={{ clue: archive.clue }}>
        <small>{t('phoneFeed.profile.archive')}</small>
        <b>{archive.title}</b>
        {archive.detail}
      </Tap>
    </div>
  );
}

function Activity({ story }: { story: PhoneFeedText }) {
  const { t } = useTranslation();
  const { items, checks } = story.activity;
  return (
    <div className="list">
      {items.map(({ text, time }) => (
        <Tap key={text} className="row" item={{}} general={story.ordinary.activity}>
          <span className="m">
            <b>{text}</b>
          </span>
          <time>{time}</time>
        </Tap>
      ))}
      <Tap className="row" item={{ clue: checks.clue }}>
        <span className="m">
          <b>{checks.title}</b>
          <small>{checks.detail}</small>
        </span>
        <time>{t('phoneGeneric.today')}</time>
      </Tap>
    </div>
  );
}
