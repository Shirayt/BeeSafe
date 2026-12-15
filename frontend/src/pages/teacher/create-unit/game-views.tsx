import type { GameId, Unit } from '@beesafe/shared';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Editable } from './Editable.tsx';
import { useReview } from './review-context.ts';

/* The items of a unit's lists are edited in place and never added, removed or reordered on this page, so an
   item's place in its list is its identity, and the lists below are keyed by it */

/** A text with its label in front: "The sign: …" */
function Labeled({ label, path, value }: { label: string; path: string; value: string | undefined }) {
  return (
    <>
      <span className="lbl">{label}</span> <Editable path={path} value={value ?? ''} label={label} />
    </>
  );
}

function Evidence({ part }: { part: Unit['s1'] }) {
  const { t } = useTranslation();
  return (
    <>
      <p>
        <Editable path="s1.case" value={part.case} tag="b" />
        <br />
        <Editable path="s1.intro" value={part.intro} />
      </p>
      <div className="items">
        {part.clues.map((clue, i) => (
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <div className="it" key={i}>
            <Editable path={`s1.clues.${String(i)}.title`} value={clue.title} tag="b" />
            <Editable path={`s1.clues.${String(i)}.text`} value={clue.text} />
            <small>
              <Editable path={`s1.clues.${String(i)}.why`} value={clue.why} />
            </small>
            <small>
              <Labeled
                label={t('createUnit.games.evidence.step')}
                path={`s1.clues.${String(i)}.step`}
                value={clue.step}
              />
            </small>
          </div>
        ))}
      </div>
    </>
  );
}

/** Who sent a message of the time machine, and in which app. Optional: without a sender the general one shows */
function Sender({ path, from, app }: { path: string; from: string | undefined; app: string | undefined }) {
  const { t } = useTranslation();
  return (
    <>
      <Editable path={`${path}.from`} value={from ?? ''} label={t('createUnit.review.senderOptional')} /> ·{' '}
      <Editable path={`${path}.app`} value={app ?? ''} label={t('createUnit.review.appOptional')} />:{' '}
    </>
  );
}

function SortMessage({ message, index }: { message: Unit['s2']['messages'][number]; index: number }) {
  const { t } = useTranslation();
  const review = useReview();
  const path = `s2.messages.${String(index)}`;
  return (
    <div className="it">
      <b>
        <Editable path={`${path}.from`} value={message.from} label={t('createUnit.review.sender')} />
        <button
          type="button"
          className={`flag ${message.flag ? 'r' : 'g'}`}
          onClick={() => {
            review.toggleFlag(path);
          }}
        >
          {message.flag ? t('createUnit.review.redFlag') : t('createUnit.review.fine')}
        </button>
      </b>
      <Editable path={`${path}.text`} value={message.text} />
      {message.flag && (
        <small>
          <Labeled label={t('createUnit.review.sign')} path={`${path}.sign`} value={message.sign} /> ·{' '}
          <Labeled label={t('createUnit.review.words')} path={`${path}.words`} value={message.words} />
        </small>
      )}
      <small>
        <Editable path={`${path}.why`} value={message.why} />
      </small>
    </div>
  );
}

function Sort({ part }: { part: Unit['s2'] }) {
  return (
    <div className="items">
      {part.messages.map((message, i) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <SortMessage key={i} message={message} index={i} />
      ))}
    </div>
  );
}

function TimeMachine({ part }: { part: Unit['s3'] }) {
  const { t } = useTranslation();
  return (
    <>
      <p>
        <Labeled
          label={t('createUnit.games.timeMachine.chatName')}
          path="s3.chatName"
          value={part.chatName}
        />{' '}
        ·{' '}
        <Labeled
          label={t('createUnit.games.timeMachine.groupName')}
          path="s3.groupName"
          value={part.groupName}
        />
      </p>
      <div className="items">
        {part.warnings.map((warning, i) => {
          const path = `s3.warnings.${String(i)}`;
          return (
            <div className="it" key={`w${String(i)}`}>
              <b>
                <span className="flag r">{t('createUnit.games.timeMachine.warning')}</span>{' '}
                <Editable path={`${path}.sign`} value={warning.sign} />
              </b>
              <Sender path={path} from={warning.from} app={warning.app} />
              <Editable path={`${path}.text`} value={warning.text} />
              <small>
                <Labeled
                  label={t('createUnit.games.timeMachine.reply')}
                  path={`${path}.reply`}
                  value={warning.reply}
                />
              </small>
              <small>
                <Editable path={`${path}.why`} value={warning.why} />
              </small>
            </div>
          );
        })}
        {(part.tricky ?? []).map((tricky, i) => {
          const path = `s3.tricky.${String(i)}`;
          return (
            <div className="it" key={`t${String(i)}`}>
              <b>
                <span className="flag g">{t('createUnit.games.timeMachine.tricky')}</span>
              </b>
              <Sender path={path} from={tricky.from} app={tricky.app} />
              <Editable path={`${path}.text`} value={tricky.text} />
              <small>
                <Editable path={`${path}.why`} value={tricky.why} />
              </small>
            </div>
          );
        })}
      </div>
    </>
  );
}

function SwarmAction({
  kind,
  action,
  index,
}: {
  kind: 'helpful' | 'harmful';
  action: Unit['s4']['helpful'][number];
  index: number;
}) {
  const { t } = useTranslation();
  const path = `s4.${kind}.${String(index)}`;
  return (
    <div className="it">
      <b>
        <span className={`flag ${kind === 'helpful' ? 'g' : 'r'}`}>
          {kind === 'helpful' ? t('createUnit.games.swarm.helps') : t('createUnit.games.swarm.doesNotHelp')}
        </span>{' '}
        <Editable path={`${path}.text`} value={action.text} />
      </b>
      <small>
        <Editable path={`${path}.why`} value={action.why} />
      </small>
    </div>
  );
}

function Swarm({ part }: { part: Unit['s4'] }) {
  const { t } = useTranslation();
  return (
    <>
      <p>
        <Labeled label={t('createUnit.games.swarm.friend')} path="s4.friend" value={part.friend} />
        <br />
        <Editable path="s4.scenario" value={part.scenario} />
      </p>
      <div className="items">
        {part.helpful.map((action, i) => (
          <SwarmAction key={`h${String(i)}`} kind="helpful" action={action} index={i} />
        ))}
        {part.harmful.map((action, i) => (
          <SwarmAction key={`x${String(i)}`} kind="harmful" action={action} index={i} />
        ))}
      </div>
    </>
  );
}

function Memory({ part }: { part: Unit['s5'] }) {
  const { t } = useTranslation();
  const [firstSkill, ...otherSkills] = part.skills ?? [];
  return (
    <>
      <div className="pairs">
        {part.pairs.map((pair, i) => (
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <Fragment key={i}>
            <div className="s">
              <Editable path={`s5.pairs.${String(i)}.situation`} value={pair.situation} />
            </div>
            <div className="r">
              <Editable path={`s5.pairs.${String(i)}.response`} value={pair.response} />
            </div>
          </Fragment>
        ))}
      </div>
      {firstSkill !== undefined && (
        <p>
          <Labeled label={t('createUnit.games.memory.skills')} path="s5.skills.0" value={firstSkill} />
          {otherSkills.map((skill, i) => (
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <span key={i}>
              {' · '}
              <Editable path={`s5.skills.${String(i + 1)}`} value={skill} />
            </span>
          ))}
        </p>
      )}
    </>
  );
}

/** Every text of a stage that students will see, for the teacher to edit. One body per game */
export function StageBody({ gameId, unit }: { gameId: GameId; unit: Unit }) {
  switch (gameId) {
    case 'evidence':
      return <Evidence part={unit.s1} />;
    case 'sort':
      return <Sort part={unit.s2} />;
    case 'time-machine':
      return <TimeMachine part={unit.s3} />;
    case 'swarm':
      return <Swarm part={unit.s4} />;
    case 'memory':
      return <Memory part={unit.s5} />;
  }
}
