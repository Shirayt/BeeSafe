import { m } from 'motion/react';
import { useId, type RefObject, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBee } from '../../../queenb/use-bee.ts';
import type { CaseItem } from './case-item.ts';
import { MiniCard, type CardStory } from './EvidenceCard.tsx';
import { HexCheck, LinkMark } from './Honeycomb.tsx';
import { APPEAR, SHAKE, SOFT } from './motion.ts';

/** What the space under the two places shows: nothing, a line about the last step, the question, or a link found */
export type LinkEditor =
  | { kind: 'none' }
  | { kind: 'status'; message: string; bad?: boolean }
  | {
      kind: 'question';
      /** A new one for each pair tried, so its form starts empty */
      id: number;
      first: CaseItem;
      second: CaseItem;
      /** The right explanation and the wrong ones, shuffled once */
      options: readonly string[];
      /** The pair's own question, when the story gives one; else the general one */
      question?: string | undefined;
      /** The language of the options and of the pair's question, when it can differ from the page's */
      lang?: string | undefined;
      /** The last explanation chosen was wrong */
      wrong: boolean;
    }
  | {
      kind: 'linked';
      /** A new one for each link, so its movement plays again */
      id: number;
      message: string;
      first: CaseItem;
      second: CaseItem;
      /** The XP the link gave */
      xp: number;
    };

/* The same shake under two names: changing from one to the other plays it again (see `refusals`) */
const SHAKES = { still: { x: 0 }, shakeA: SHAKE, shakeB: SHAKE };
const shakeFor = (refusals: number) => (refusals === 0 ? 'still' : refusals % 2 ? 'shakeA' : 'shakeB');

export interface ConnectionWorkspaceProps {
  /** The cards in the two places, in order; fewer than two leaves places empty */
  picked: readonly CaseItem[];
  story: CardStory;
  editor: LinkEditor;
  /** How many tries were refused, so far: each one shakes the places, or the question, a little */
  refusals: number;
  editorRef: RefObject<HTMLDivElement | null>;
  onUnpick: (id: string) => void;
  onExplain: (option: string) => void;
}

/**
 * Where two cards are linked: two places for the cards picked on the board, the mark between them, and under
 * them the question about their link, or what happened. No lines are drawn between cards on the board
 */
export function ConnectionWorkspace({
  picked,
  story,
  editor,
  refusals,
  editorRef,
  onUnpick,
  onExplain,
}: ConnectionWorkspaceProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const [first, second] = picked;
  const asking = editor.kind === 'question';
  const both = first !== undefined && second !== undefined;
  return (
    <section className={asking ? 'workspace asking' : 'workspace'} aria-labelledby={titleId}>
      <h3 id={titleId}>{t('phoneInvestigation.board.workspaceTitle')}</h3>
      <p className="ws-help">{t('phoneInvestigation.board.pickTwo')}</p>
      <m.div
        className="slots"
        variants={SHAKES}
        animate={editor.kind === 'status' && editor.bad ? shakeFor(refusals) : 'still'}
      >
        <Slot item={first} place={0} story={story} full={asking} onUnpick={onUnpick} />
        <m.span
          className={both ? 'ws-mark on' : 'ws-mark'}
          animate={both ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          transition={{ duration: 0.35 }}
        >
          <LinkMark />
        </m.span>
        <Slot item={second} place={1} story={story} full={asking} onUnpick={onUnpick} />
      </m.div>
      <div id="linkEditor" ref={editorRef}>
        <EditorView
          key={
            editor.kind === 'question' || editor.kind === 'linked'
              ? `${editor.kind}${String(editor.id)}`
              : 'line'
          }
          editor={editor}
          story={story}
          refusals={refusals}
          onExplain={onExplain}
        />
      </div>
    </section>
  );
}

/** One of the two places: empty, with what goes in it, or the card picked, with a button that takes it out */
function Slot({
  item,
  place,
  story,
  full,
  onUnpick,
}: {
  item: CaseItem | undefined;
  place: 0 | 1;
  story: CardStory;
  full: boolean;
  onUnpick: (id: string) => void;
}) {
  const { t } = useTranslation();
  const label =
    place === 0 ? t('phoneInvestigation.board.slotFirst') : t('phoneInvestigation.board.slotSecond');
  if (!item)
    return (
      <div className="slot empty">
        <span className="slot-num" aria-hidden="true">
          {place + 1}
        </span>
        <span>{label}</span>
      </div>
    );
  return (
    <m.div key={item.id} className="slot" {...APPEAR}>
      <MiniCard item={item} story={story} full={full}>
        <button
          type="button"
          className="slot-out"
          data-unpick={item.id}
          aria-label={t('phoneInvestigation.board.unpick', { place: label })}
          onClick={() => {
            onUnpick(item.id);
          }}
        >
          ×
        </button>
      </MiniCard>
    </m.div>
  );
}

function EditorView({
  editor,
  story,
  refusals,
  onExplain,
}: {
  editor: LinkEditor;
  story: CardStory;
  refusals: number;
  onExplain: (option: string) => void;
}) {
  switch (editor.kind) {
    case 'none':
      return null;
    case 'status':
      return (
        <m.p role="status" className={editor.bad ? 'link-status bad' : 'link-status'} {...APPEAR}>
          <span className="status-dot" aria-hidden="true" />
          {editor.message}
        </m.p>
      );
    case 'question':
      return <Question editor={editor} refusals={refusals} onExplain={onExplain} />;
    case 'linked':
      return <Linked editor={editor} story={story} />;
  }
}

/** QueenB asks what links the two cards; the explanations are cards to choose from, and one button checks */
function Question({
  editor,
  refusals,
  onExplain,
}: {
  editor: Extract<LinkEditor, { kind: 'question' }>;
  refusals: number;
  onExplain: (option: string) => void;
}) {
  const { t } = useTranslation();
  const { look } = useBee();
  const headingId = useId();
  const { options, wrong, question } = editor;
  const lang = useLangAttributes(editor.lang);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = options[Number(new FormData(event.currentTarget).get('relation'))];
    if (chosen !== undefined) onExplain(chosen);
  };
  return (
    <m.div className="ws-question" {...APPEAR}>
      <div className="qbb ws-bee">
        <span className="qbb-bee">
          <QueenB look={look} expression={wrong ? 'think' : 'happy'} still decorative />
        </span>
        <span className="qbb-say">
          {question === undefined ? (
            <h3 id={headingId}>{t('phoneInvestigation.board.whatLink')}</h3>
          ) : (
            <h3 id={headingId} {...lang}>
              {question}
            </h3>
          )}
        </span>
      </div>
      <m.form onSubmit={submit} variants={SHAKES} animate={wrong ? shakeFor(refusals) : 'still'}>
        <div className="options" role="radiogroup" aria-labelledby={headingId}>
          {options.map((option, index) => (
            <label key={option} className="link-option">
              <input type="radio" name="relation" value={index} required />
              <span {...lang}>{option}</span>
            </label>
          ))}
        </div>
        <button type="submit" className="btn">
          {t('phoneInvestigation.board.check')}
        </button>
        <p className={wrong ? 'link-feedback on' : 'link-feedback'} role="status">
          {wrong ? t('phoneInvestigation.board.wrongReason') : ''}
        </p>
      </m.form>
    </m.div>
  );
}

/** A link found: the two cards come together around a cell of honey, with what links them and the XP it gave */
function Linked({ editor, story }: { editor: Extract<LinkEditor, { kind: 'linked' }>; story: CardStory }) {
  const { t, i18n } = useTranslation();
  /* Each card comes in from its own side, toward the other */
  const toEnd = i18n.dir() === 'rtl' ? -1 : 1;
  const from = 28;
  return (
    <div className="ws-success">
      <div className="merge">
        <m.div
          className="merge-card"
          initial={{ x: -toEnd * from, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={SOFT}
        >
          <MiniCard item={editor.first} story={story} />
        </m.div>
        <m.span
          className="merge-mark"
          initial={{ scale: 0.4, rotate: -30, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ ...SOFT, delay: 0.16 }}
        >
          <HexCheck className="merge-hex" />
        </m.span>
        <m.div
          className="merge-card"
          initial={{ x: toEnd * from, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={SOFT}
        >
          <MiniCard item={editor.second} story={story} />
        </m.div>
      </div>
      <p role="status" className="link-status good">
        <span className="status-dot" aria-hidden="true" />
        {editor.message}
      </p>
      <m.span
        className="xp-gain"
        dir="ltr"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.25 }}
      >
        +{t('common.xp', { xp: editor.xp })}
      </m.span>
    </div>
  );
}
