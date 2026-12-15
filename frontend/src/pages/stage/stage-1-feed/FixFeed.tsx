import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { FeedActionId, Stage1FeedText } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { METER_GOOD, meterColour, meterLevel, meterOf, previewOf } from './feed-case.ts';

export interface FixFeedProps {
  story: Stage1FeedText;
  storyLang: string;
  chosen: ReadonlySet<FeedActionId>;
  /** An action chosen or taken back; `button` is the action's own */
  onToggle: (id: FeedActionId, button: HTMLButtonElement) => void;
  /** What the last choice did */
  message: ReactNode;
  /** The end is shown: it cannot be asked for again */
  ended: boolean;
  onDone: () => void;
}

/**
 * Fixing Noa's feed: actions to choose, a meter of how the feed feels, and a preview of it. Not every action
 * helps. The feed is good enough from 80
 */
export function FixFeed({ story, storyLang, chosen, onToggle, message, ended, onDone }: FixFeedProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(storyLang);
  const meter = meterOf(chosen, story.actions);
  return (
    <section className="fix on" id="tl">
      <div className="head" {...lang}>
        <h2>{story.fix.title}</h2>
        <p>{story.fix.intro}</p>
      </div>
      <div className="fixgrid">
        <div className="mbox box">
          <div className="mtop">
            <b {...lang}>{story.fix.meter}</b>
            <span id="mval" dir="ltr">
              {meter}%
            </span>
          </div>
          <div className="meter">
            <i id="mfill" className={meterColour(meter)} style={{ width: `${String(meter)}%` }} />
          </div>
          <div className="mlab" id="mlab">
            {t(`stage1Feed.meter.${meterLevel(meter)}`)}
          </div>
          <div className="mini" id="mini" {...lang}>
            {previewOf(chosen, story.preview).map((entry, i) =>
              entry.kind === 'banner' ? (
                <div key={entry.text} className={entry.night ? 'mban night' : 'mban'}>
                  {entry.text}
                </div>
              ) : (
                // A friend's post can show twice (her reply and her post), so the place is part of its key
                <div key={`${String(i)} ${entry.post.name}`} className="mp">
                  <i style={{ background: entry.post.color }} />
                  <span>
                    <b>{entry.post.name}</b>
                    <small>
                      {entry.post.text}
                      {entry.post.likes && !chosen.has('likes') && ` · ♥ ${entry.post.likes}`}
                    </small>
                  </span>
                </div>
              ),
            )}
          </div>
        </div>
        <div className="acts" id="acts" {...lang}>
          {story.actions.map((action) => {
            const on = chosen.has(action.id);
            return (
              <button
                key={action.id}
                type="button"
                className={action.harmful ? 'act bad' : 'act'}
                data-act={action.id}
                aria-pressed={on}
                onClick={(event) => {
                  onToggle(action.id, event.currentTarget);
                }}
              >
                <span className="ck">{on ? (action.harmful ? '✗' : '✓') : ''}</span>
                <span>
                  <b>{action.title}</b>
                  {action.detail && <small>{action.detail}</small>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="tlmsg" id="tlmsg" aria-live="polite">
        {message}
      </div>
      <div className="fix-next">
        <button
          type="button"
          className="btn"
          id="fixDone"
          disabled={ended || meter < METER_GOOD}
          onClick={onDone}
          {...lang}
        >
          {story.fix.done}
        </button>
      </div>
    </section>
  );
}
