import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../components/Modal.tsx';
import { useToast } from '../../../components/toast-context.ts';
import type { DashboardText } from '../../../content/types.ts';
import { lessonAsText, lessonSigns, sampleLesson, type Lesson } from './lesson.ts';

/** How long the lesson "takes to prepare", as it did on the old page without AI */
const PREPARING_MS = 1400;
const TOAST_MS = 2800;

export interface LessonDialogProps {
  content: DashboardText;
  /** The signs the lesson is about, by name */
  names: readonly string[];
  onClose: () => void;
}

/** A ten-minute lesson on the signs the class finds hardest: made, with its goal and three parts, and ready to copy or print */
export function LessonDialog({ content, names, onClose }: LessonDialogProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  /* Asking for another wording starts the wait again */
  const [round, setRound] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [first, second] = lessonSigns(content.signs, names);
    if (!first) return;
    const timer = setTimeout(() => {
      setLesson(sampleLesson(content.sampleLesson, content.impersonationSign, first, second));
      /* The old page moved the focus to "close" once the lesson was there */
      if (dialogRef.current?.contains(document.activeElement))
        dialogRef.current.querySelector<HTMLElement>('#lclose')?.focus();
    }, PREPARING_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [content, names, round]);

  const minutes = (n: number) => t('dashboard.lesson.minutes', { n });
  const copy = async () => {
    if (!lesson) return;
    const text = lessonAsText(lesson, {
      goal: t('dashboard.lesson.goal'),
      minutes,
      boardCopy: (board) => t('dashboard.lesson.boardCopy', { text: board }),
    });
    try {
      await navigator.clipboard.writeText(text);
      toast.show(t('dashboard.lesson.copied'), { duration: TOAST_MS });
    } catch {
      toast.show(t('dashboard.lesson.copyFailed'), { duration: TOAST_MS });
    }
  };

  return (
    <Modal id="lesson" titleId="lt" className="lesson" focus="#lclose" onClose={onClose}>
      <div className="card" ref={dialogRef}>
        <h3 id="lt">{lesson ? lesson.title : t('dashboard.lesson.preparing')}</h3>
        <div className="src" id="lsrc">
          {lesson ? (
            <>
              <span className="demo">{t('dashboard.lesson.sample')}</span> {t('dashboard.lesson.noAi')}
            </>
          ) : (
            t('dashboard.lesson.claudeReading')
          )}
        </div>
        <div className="lp" id="lbody" aria-busy={!lesson}>
          {lesson ? (
            <>
              <p className="lesson-goal">
                <b>{t('dashboard.lesson.goal')}</b> {lesson.goal}
              </p>
              {lesson.parts.map((part) => (
                <section className={part.take ? 'take' : undefined} key={part.title}>
                  <h4>
                    {part.title}
                    <span>{minutes(part.minutes)}</span>
                  </h4>
                  <p>{part.text}</p>
                  {part.board && (
                    <div className="board">
                      <small>
                        {t('dashboard.lesson.board')}
                        {part.boardFrom ? ` · ${part.boardFrom}` : ''}
                      </small>
                      &quot;{part.board}&quot;
                    </div>
                  )}
                  {part.questions && (
                    <ul>
                      {part.questions.map((question) => (
                        <li key={question}>{question}</li>
                      ))}
                    </ul>
                  )}
                  {part.take && (
                    <p className="lesson-take">
                      <b>{part.take}</b>
                    </p>
                  )}
                </section>
              ))}
            </>
          ) : (
            <>
              <div className="skel skel-70" />
              <div className="skel" />
              <div className="skel skel-85" />
              <div className="skel skel-60" />
            </>
          )}
        </div>
        <div className="mrow">
          <button type="button" className="btn alt" id="lclose" onClick={onClose}>
            {t('common.close')}
          </button>
          <button
            type="button"
            className="btn alt"
            id="lagain"
            onClick={() => {
              setLesson(null);
              setRound((before) => before + 1);
            }}
          >
            {t('dashboard.lesson.again')}
          </button>
          <button
            type="button"
            className="btn alt"
            id="lprint"
            onClick={() => {
              window.print();
            }}
          >
            {t('dashboard.lesson.print')}
          </button>
          <button type="button" className="btn" id="lcopy" disabled={!lesson} onClick={() => void copy()}>
            {t('dashboard.lesson.copy')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
