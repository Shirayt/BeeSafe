import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CaseWitness } from '../../../content/types.ts';
import { itemId } from './case-items.ts';
import { dragItem, useCollect } from './collect-context.ts';

export interface WitnessPanelProps {
  witnesses: readonly CaseWitness[];
  /** The witness chosen, by place; it stays chosen when the panel closes */
  witness: number;
  onWitness: (witness: number) => void;
  onClose: () => void;
}

/**
 * The witnesses, in place of the phone's screen: choose a person, ask a question, and put the answer on the board.
 * It closes with its button or Escape
 */
export function WitnessPanel({ witnesses, witness, onWitness, onClose }: WitnessPanelProps) {
  const { t } = useTranslation();
  const { onBoard, collect } = useCollect();
  const [question, setQuestion] = useState<number | null>(null);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const chosen = witnesses[witness];
  if (!chosen) return null;
  const answer = question === null ? undefined : chosen.answers[question];
  const answerId = question === null ? '' : itemId.witnessAnswer(witness, question);
  const added = onBoard.has(answerId);
  return (
    <>
      <div className="witness-head">
        <h2>{t('phoneInvestigation.witness.title')}</h2>
        <button type="button" data-close onClick={onClose}>
          {t('phoneInvestigation.witness.backToPhone')}
        </button>
      </div>
      <p>{t('phoneInvestigation.witness.intro')}</p>
      <div className="witness-people">
        {witnesses.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            data-witness={index}
            aria-pressed={index === witness}
            onClick={() => {
              setQuestion(null);
              onWitness(index);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <h3>{chosen.name}</h3>
      <div className="witness-questions">
        {chosen.answers.map(({ question: text }, index) => (
          <button
            key={text}
            type="button"
            data-question={index}
            onClick={() => {
              setQuestion(index);
            }}
          >
            {text}
          </button>
        ))}
      </div>
      {/* The answer can be dragged to the board, as an item of the phone can; its button is the other way */}
      <div
        className="witness-answer"
        aria-live="polite"
        draggable={!!answer}
        onDragStart={dragItem(answerId)}
      >
        {answer && (
          <>
            <small>{t('phoneInvestigation.witness.notFact')}</small>
            <p>{answer.answer}</p>
            <button
              type="button"
              data-collect={answerId}
              disabled={added}
              onClick={() => {
                collect(answerId);
              }}
            >
              {added ? `✓ ${t('phoneInvestigation.board.added')}` : `＋ ${t('phoneInvestigation.board.add')}`}
            </button>
          </>
        )}
      </div>
    </>
  );
}
