import { useEffect, useRef, type DragEvent, type SubmitEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { CasePair } from '../../../content/types.ts';
import { Visual, type StoryPictures } from './art.tsx';
import { isLinked, LINKS_TO_WIN, linkPair, type CaseBoard } from './case-board.ts';
import type { CaseItem } from './case-items.ts';
import { DRAG_TYPE } from './collect-context.ts';

/** What the space under "links" shows: nothing, a line about the last step, or the question about a pair */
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
      /** The last explanation chosen was wrong */
      wrong: boolean;
    };

export interface EvidenceBoardProps {
  board: CaseBoard;
  items: ReadonlyMap<string, CaseItem>;
  pairs: readonly CasePair[];
  /** What the cards' pictures need from the story */
  pictures: StoryPictures;
  /** The card picked first, waiting for a second */
  pending: string | null;
  editor: LinkEditor;
  question: string;
  boardRef: RefObject<HTMLElement | null>;
  onAsk: () => void;
  onDrop: (id: string) => void;
  onPick: (id: string) => void;
  onRemove: (id: string) => void;
  onExplain: (option: string) => void;
}

/**
 * The investigation board: the cards collected, QueenB's guiding question, picking two cards to link, the question
 * about their link, and the links found
 */
export function EvidenceBoard({
  board,
  items,
  pairs,
  pictures,
  pending,
  editor,
  question,
  boardRef,
  onAsk,
  onDrop,
  onPick,
  onRemove,
  onExplain,
}: EvidenceBoardProps) {
  const { t } = useTranslation();
  const editorRef = useRef<HTMLDivElement>(null);
  const questionId = editor.kind === 'question' ? editor.id : null;
  useEffect(() => {
    if (questionId !== null) editorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [questionId]);
  const cards = board.cards.flatMap((id) => items.get(id) ?? []);
  const textOf = (id: string) => items.get(id)?.text ?? '';
  return (
    <section className="board box" id="board" aria-labelledby="boardTitle" ref={boardRef}>
      <h2 id="boardTitle">{t('phoneInvestigation.board.title')}</h2>
      <div className="sub">{t('phoneInvestigation.board.drag')}</div>
      <div>{t('phoneInvestigation.board.goal', { count: LINKS_TO_WIN })}</div>
      <div className="bee-panel">
        <b>🐝 QueenB</b>
        <p id="beeQuestion">{question}</p>
        <button type="button" className="btn-small" id="beeBtn" onClick={onAsk}>
          {t('phoneInvestigation.board.beeButton')}
        </button>
      </div>
      <div
        className="cards"
        id="cards"
        onDragOver={(event: DragEvent) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={(event: DragEvent) => {
          event.preventDefault();
          onDrop(event.dataTransfer.getData(DRAG_TYPE));
        }}
      >
        {cards.length ? (
          cards.map(({ id, source, date, visual, text }) => (
            <div key={id} className={id === pending ? 'evidence selected' : 'evidence'}>
              <small>{`${source} ${date}`}</small>
              <Visual name={visual} pictures={pictures} />
              <p>{text}</p>
              <button
                type="button"
                className="btn-small"
                data-connect={id}
                onClick={() => {
                  onPick(id);
                }}
              >
                {t('phoneInvestigation.board.link')}
              </button>
              <button
                type="button"
                className="btn-small"
                data-remove={id}
                disabled={isLinked(board, id)}
                onClick={() => {
                  onRemove(id);
                }}
              >
                {t('phoneInvestigation.board.remove')}
              </button>
            </div>
          ))
        ) : (
          <div className="cards-empty">{t('phoneInvestigation.board.empty')}</div>
        )}
      </div>
      <h2>{t('phoneInvestigation.board.linksTitle')}</h2>
      <p>{t('phoneInvestigation.board.pickTwo')}</p>
      <div id="linkEditor" ref={editorRef}>
        <LinkEditorView key={questionId} editor={editor} onExplain={onExplain} />
      </div>
      <div className="links" id="links">
        {board.links.map((link) => (
          <div key={`${link.a}+${link.b}`} className="evidence linked">
            <b>✓ {t('phoneInvestigation.board.correctLink')}</b>
            <p>{textOf(link.a)}</p>
            <div>↕</div>
            <p>{textOf(link.b)}</p>
            <strong>{linkPair(link, items, pairs)?.answer}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function LinkEditorView({ editor, onExplain }: { editor: LinkEditor; onExplain: (option: string) => void }) {
  const { t } = useTranslation();
  if (editor.kind === 'none') return null;
  if (editor.kind === 'status')
    return (
      <p role="status" className={editor.bad ? 'link-status bad' : 'link-status'}>
        {editor.message}
      </p>
    );
  const { first, second, options, wrong } = editor;
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chosen = options[Number(new FormData(event.currentTarget).get('relation'))];
    if (chosen !== undefined) onExplain(chosen);
  };
  return (
    <>
      <div className="pair-preview">
        <b>{first.text}</b>
        <span>↔</span>
        <b>{second.text}</b>
      </div>
      <form onSubmit={submit}>
        <h3>{t('phoneInvestigation.board.whatLink')}</h3>
        {options.map((option, index) => (
          <label key={option} className="link-option">
            <input type="radio" name="relation" value={index} required /> {option}
          </label>
        ))}
        <button type="submit" className="btn">
          {t('phoneInvestigation.board.check')}
        </button>
        <p className="link-feedback" role="status">
          {wrong ? t('phoneInvestigation.board.wrongReason') : ''}
        </p>
      </form>
    </>
  );
}
