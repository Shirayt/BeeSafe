import { STAGES, GENERATION_AGE_GROUPS, GENERATION_LIMITS, type GenerationAgeGroup } from '@beesafe/shared';
import { useState, type SubmitEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../../content/content.ts';
import { GAME_COLORS } from './game-texts.ts';

/** What each template in the list on the side is doing while the unit is made */
export type TemplateState = '' | 'work' | 'ok';

export interface DetailsStepProps {
  /** The text under the topic field, when the topic cannot be made into a unit */
  topicError: string;
  /** The template list while the unit is made, one entry per stage; empty when nothing is being made */
  templates: readonly TemplateState[];
  message: string;
  busy: boolean;
  onGenerate: (details: { topic: string; keys: string; age: GenerationAgeGroup }) => void;
  /** The teacher is typing a new topic: an old error no longer fits */
  onTopicChange: () => void;
}

/** How much of a field's room is used, so a pasted text is never cut without the teacher seeing it */
const Counter = ({ id, length, max }: { id: string; length: number; max: number }) => (
  <div className={length >= max ? 'count full' : 'count'} id={id}>
    <bdi dir="ltr">
      {length}/{max}
    </bdi>
  </div>
);

const SafetyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" strokeWidth="2.2" aria-hidden="true">
    <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const SparkIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="#FFD95A"
    stroke="#2D2545"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" />
  </svg>
);

/** Step 1: the topic, the grades and what to stress; and, beside it, the four templates filling in */
export function DetailsStep({
  topicError,
  templates,
  message,
  busy,
  onGenerate,
  onTopicChange,
}: DetailsStepProps) {
  const { t } = useTranslation();
  const { data: content } = useContent('createUnit');
  const { data: stageTexts } = useContent('stages');
  /* A topic the class's topics panel sent the teacher here with (ClassTopicsPanel), for her to change or keep */
  const [searchParams] = useSearchParams();
  const [topic, setTopic] = useState(() =>
    (searchParams.get('topic') ?? '').slice(0, GENERATION_LIMITS.topic.max),
  );
  const [keys, setKeys] = useState('');
  const [age, setAge] = useState<GenerationAgeGroup>('13-15');
  const [emptyTopic, setEmptyTopic] = useState(false);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = topic.trim();
    setEmptyTopic(trimmed === '');
    if (trimmed) onGenerate({ topic: trimmed, keys: keys.trim(), age });
  };
  const error = emptyTopic ? t('createUnit.form.topicNeeded') : topicError;

  return (
    <div className="two">
      <form className="card form" noValidate onSubmit={submit}>
        <h1>{t('createUnit.form.title')}</h1>
        <p className="lead">{t('createUnit.v5.lead')}</p>
        <div className="fld">
          <label htmlFor="topic">{t('createUnit.form.topic')}</label>
          <input
            type="text"
            id="topic"
            maxLength={GENERATION_LIMITS.topic.max}
            autoComplete="off"
            placeholder={t('createUnit.form.topicExample')}
            value={topic}
            aria-invalid={error ? true : undefined}
            aria-describedby="topic-error topic-count"
            onChange={(event) => {
              setTopic(event.target.value);
              setEmptyTopic(false);
              onTopicChange();
            }}
          />
          <div className="sugg">
            {content.topics.map((suggestion) => (
              <button
                type="button"
                key={suggestion.label}
                onClick={() => {
                  setTopic(suggestion.label);
                  setEmptyTopic(false);
                  onTopicChange();
                }}
              >
                {suggestion.label}
              </button>
            ))}
          </div>
          <Counter id="topic-count" length={topic.length} max={GENERATION_LIMITS.topic.max} />
          <div className="err" id="topic-error" aria-live="polite">
            {error}
          </div>
        </div>
        <div className="fld">
          <div className="fld-title" id="age-title">
            {t('createUnit.v5.age')}
          </div>
          <div className="seg" role="group" aria-labelledby="age-title">
            {GENERATION_AGE_GROUPS.map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={option === age}
                onClick={() => {
                  setAge(option);
                }}
              >
                <bdi dir="ltr">{option}</bdi>
              </button>
            ))}
          </div>
        </div>
        <div className="fld">
          <label htmlFor="keys">
            <span>{t('createUnit.form.keys')}</span> <small>{t('createUnit.form.keysHint')}</small>
          </label>
          <textarea
            id="keys"
            maxLength={GENERATION_LIMITS.instructions}
            aria-describedby="keys-count"
            placeholder={t('createUnit.form.keysExample')}
            value={keys}
            onChange={(event) => {
              setKeys(event.target.value);
              onTopicChange();
            }}
          />
          <Counter id="keys-count" length={keys.length} max={GENERATION_LIMITS.instructions} />
        </div>
        <div className="safe">
          <SafetyIcon />
          <span>{t('createUnit.form.safety')}</span>
        </div>
        <button className="btn" type="submit" disabled={busy}>
          <SparkIcon />
          <span>{t('createUnit.form.generate')}</span>
        </button>
      </form>

      <aside className="card tpls">
        <h2>{t('createUnit.templates.title')}</h2>
        <p>{t('createUnit.templates.text')}</p>
        <div>
          {STAGES.map((stage, i) => {
            const state = templates[i] ?? '';
            const text = stageTexts[i];
            return (
              <div key={stage.key} className={`tp ${state}`}>
                <span className="n" style={{ background: GAME_COLORS[stage.gameId] }}>
                  {stage.n}
                </span>
                <span>
                  <b>{text?.name}</b>
                  <small>{text?.goal}</small>
                </span>
                <span className="st">
                  {state === 'ok'
                    ? t('createUnit.templates.ready')
                    : state === 'work'
                      ? t('createUnit.templates.working')
                      : ''}
                </span>
              </div>
            );
          })}
        </div>
        <p className="genmsg" aria-live="polite">
          {message}
        </p>
      </aside>
    </div>
  );
}
