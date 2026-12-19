import { AnimatePresence } from 'motion/react';
import { useEffect, useId, useRef, useState, type DragEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { CasePair } from '../../../content/types.ts';
import { isLinked, LINKS_TO_WIN, type CaseBoard } from './case-board.ts';
import type { CaseItem } from './case-item.ts';
import { DRAG_TYPE } from './collect-context.ts';
import { CompletedLinks } from './CompletedLinks.tsx';
import { ConnectionWorkspace, type LinkEditor } from './ConnectionWorkspace.tsx';
import { BoardCard, type CardStory } from './EvidenceCard.tsx';
import { evidenceHint } from './evidence-hints.ts';

export interface EvidenceBoardProps {
  board: CaseBoard;
  items: ReadonlyMap<string, CaseItem>;
  /** The pairs, and what the cards' icons and pictures need */
  story: CardStory & { pairs: readonly CasePair[] };
  /** The links that solve the case */
  needed?: number;
  /** The cards picked for the link being made, in their places */
  picked: readonly string[];
  editor: LinkEditor;
  /** How many tries were refused so far */
  refusals: number;
  boardRef: RefObject<HTMLElement | null>;
  onDrop: (id: string) => void;
  onPick: (id: string) => void;
  onRemove: (id: string) => void;
  onExplain: (option: string) => void;
}

/**
 * The investigation board: QueenB's guiding question, the place where two cards are linked, the cards collected,
 * and the links found
 */
export function EvidenceBoard({
  board,
  items,
  story,
  needed = LINKS_TO_WIN,
  picked,
  editor,
  refusals,
  boardRef,
  onDrop,
  onPick,
  onRemove,
  onExplain,
}: EvidenceBoardProps) {
  const { t } = useTranslation();
  const cardsTitleId = useId();
  const editorRef = useRef<HTMLDivElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const questionId = editor.kind === 'question' ? editor.id : null;
  useEffect(() => {
    if (questionId !== null) editorRef.current?.scrollIntoView({ block: 'nearest' });
  }, [questionId]);
  /* The cards still being worked on: a card leaves once its link is found, and stays in the links found */
  const cards = board.cards.flatMap((id) => (isLinked(board, id) ? [] : (items.get(id) ?? [])));
  const pickedItems = picked.flatMap((id) => items.get(id) ?? []);
  return (
    <section className="board box" id="board" aria-labelledby="boardTitle" ref={boardRef}>
      <header className="board-head">
        <h2 id="boardTitle">{t('phoneInvestigation.board.title')}</h2>
        <p className="goal" role="status">
          {t('phoneInvestigation.board.goal', { count: needed })}
        </p>
      </header>

      <ConnectionWorkspace
        picked={pickedItems}
        story={story}
        editor={editor}
        refusals={refusals}
        editorRef={editorRef}
        onUnpick={onPick}
        onExplain={onExplain}
      />
      <section className="collected" aria-labelledby={cardsTitleId}>
        <h3 id={cardsTitleId}>
          {t('phoneInvestigation.board.cardsTitle')}
          <span className="count-chip">{cards.length}</span>
        </h3>
        <p className="sub">{t('phoneInvestigation.board.drag')}</p>
        <div
          className={dragOver ? 'cards over' : 'cards'}
          id="cards"
          onDragOver={(event: DragEvent) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            setDragOver(true);
          }}
          onDragLeave={(event: DragEvent) => {
            if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)))
              setDragOver(false);
          }}
          onDrop={(event: DragEvent) => {
            event.preventDefault();
            setDragOver(false);
            onDrop(event.dataTransfer.getData(DRAG_TYPE));
          }}
        >
          <AnimatePresence initial={false}>
            {cards.map((item) => {
              const slot = picked.indexOf(item.id);
              return (
                <BoardCard
                  key={item.id}
                  item={item}
                  story={story}
                  slot={slot === -1 ? undefined : slot}
                  hint={evidenceHint(item, items, story.pairs, story.apps)}
                  onPick={onPick}
                  onRemove={onRemove}
                />
              );
            })}
          </AnimatePresence>
          {cards.length === 0 && (
            <div className="cards-empty">
              <svg className="cards-empty-art" viewBox="0 0 96 60" aria-hidden="true">
                <path d="M20 4 37 14v20L20 44 3 34V14z" />
                <path d="M48 16 65 26v20L48 56 31 46V26z" />
                <path d="M76 4 93 14v20L76 44 59 34V14z" />
              </svg>
              {t('phoneInvestigation.board.empty')}
            </div>
          )}
        </div>
      </section>
      <CompletedLinks
        links={board.links}
        items={items}
        pairs={story.pairs}
        story={story}
        picked={picked}
        onPick={onPick}
      />
    </section>
  );
}
