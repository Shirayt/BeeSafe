import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import { throwConfetti } from '../../../effects/confetti.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import { dayNameOf } from './day-name.ts';
import { planFor } from './levels.ts';
import { Screen } from './scene/Screen.tsx';
import page from './time-machine.css?inline';
import { summaryByDay, XP_PER_SIGN, type TimeMachineResult } from './time-machine.ts';
import { TimeMachineEnd } from './TimeMachineEnd.tsx';
import { useTimeMachine } from './use-time-machine.ts';

const SHEETS = stageSheets(page);

/**
 * Stage 3, the time machine: the messages QueenB got during a week go by on a camera screen, and the player stops
 * the time on each warning sign (the hand button, the space key, or "עצור!" aloud). Then the signs are sent to the
 * past, and QueenB answers each one herself. The game is Shira's (PR #5); the rest is the stage kit's
 */
export function TimeMachinePage({ unit, stage, timeMachine }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: content, lang: contentLang } = useContent('timeMachine');
  const lang = useLangAttributes(contentLang);
  const { xp, add: addXp, set: setXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);

  const plan = useMemo(() => planFor(unit, content, timeMachine), [unit, content, timeMachine]);
  const dayName = useCallback(
    (day: number) => dayNameOf(contentLang, day, (other) => t('timeMachine.room.dayNumber', { day: other })),
    [contentLang, t],
  );
  const formatList = useCallback(
    (items: readonly string[]) =>
      new Intl.ListFormat(contentLang === 'en-XA' ? 'he' : contentLang).format(items),
    [contentLang],
  );

  const [useMic, setUseMic] = useState(false);
  const [result, setResult] = useState<TimeMachineResult | null>(null);
  const [caughtSigns, setCaughtSigns] = useState<ReadonlySet<string>>(() => new Set());

  const onCatch = useCallback(() => {
    addXp(XP_PER_SIGN);
  }, [addXp]);
  const onEnd = useCallback(
    (finished: TimeMachineResult, caught: ReadonlySet<string>) => {
      setResult(finished);
      setCaughtSigns(caught);
      const total = setXp(finished.xp);
      saveXp(total);
      throwConfetti();
    },
    [saveXp, setXp],
  );
  const speech = useMemo(
    () => ({ lang: content.speechLang, words: content.stopWords }),
    [content.speechLang, content.stopWords],
  );

  const game = useTimeMachine({
    levels: plan.levels,
    story: plan.story,
    onCatch,
    onEnd,
    dayName,
    tourLength: content.tour.length,
    speech,
  });
  const { phase, mic } = game;

  const play = () => {
    resetXp();
    setResult(null);
    void game.begin(useMic && mic.supported);
  };

  /* The space key stops the time too, while the messages go by (not on a button: there it presses the button) */
  const { stop } = game;
  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        stop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [phase, stop]);

  const days = useMemo(() => summaryByDay(plan.levels, caughtSigns), [plan.levels, caughtSigns]);

  const tourStep = content.tour[game.tourStep];

  return (
    <>
      <title>{t('timeMachine.pageTitle')}</title>
      <StageHeader unit={unit} stage={stage} xp={xp} done={phase === 'end'} />
      <main className="stage">
        {phase === 'end' && result ? (
          <TimeMachineEnd
            unitId={unit.id}
            stage={stage}
            result={result}
            days={days}
            lesson={plan.lesson}
            xp={xp}
            contentLang={lang}
            dayName={dayName}
            formatList={formatList}
            onPlayAgain={play}
          />
        ) : (
          <div className="machine">
            <Screen view={game.view} label={t('timeMachine.machine.name')} />
            {/* The canvas has no text: what is on it now is here, for a screen reader */}
            <div className="visually-hidden" role="status" {...lang}>
              {game.onScreen}
            </div>

            <aside className="side">
              <div className="guide box" aria-live="polite">
                <small>{t('timeMachine.guide.from')}</small>
                <p {...lang}>{game.guide}</p>
              </div>

              {phase === 'brief' && (
                <div className="panel box">
                  <h2 {...lang}>{content.brief.title}</h2>
                  <p {...lang}>{content.brief.text}</p>
                  <label className="mic-choice">
                    <input
                      type="checkbox"
                      checked={useMic && mic.supported}
                      disabled={!mic.supported}
                      onChange={(event) => {
                        setUseMic(event.target.checked);
                      }}
                    />
                    <span>
                      {mic.supported ? t('timeMachine.power.useMic') : t('timeMachine.power.noMicSupport')}
                    </span>
                  </label>
                  {useMic && mic.supported && <p className="note">{t('timeMachine.power.micNote')}</p>}
                  <button type="button" className="btn" id="go" onClick={play}>
                    {t('timeMachine.power.start')}
                  </button>
                </div>
              )}

              {phase === 'plea' && (
                <button type="button" className="btn" id="willHelp" onClick={game.next}>
                  {t('timeMachine.story.willHelp')}
                </button>
              )}

              {phase === 'tour' && tourStep && (
                <div className="panel box">
                  <small>{t('timeMachine.tour.label')}</small>
                  <h3 {...lang}>{tourStep.title}</h3>
                  <p {...lang}>{tourStep.text}</p>
                  <button type="button" className="btn" id="tourNext" onClick={game.next}>
                    {game.tourStep < content.tour.length - 1
                      ? t('timeMachine.tour.next')
                      : t('timeMachine.tour.done')}
                  </button>
                </div>
              )}

              {phase === 'play' && (
                <div className="controls">
                  <button type="button" className="stop" id="stop" onClick={game.stop}>
                    {t('timeMachine.mic.stop')}
                  </button>
                  {mic.supported && (
                    <button
                      type="button"
                      className="btn ghost"
                      aria-pressed={mic.status !== 'off'}
                      onClick={mic.status === 'off' ? mic.start : mic.stop}
                    >
                      {t('timeMachine.mic.label')} ·{' '}
                      {mic.status === 'off'
                        ? t('timeMachine.mic.off')
                        : mic.status === 'waiting'
                          ? t('timeMachine.mic.waiting')
                          : t('timeMachine.mic.listening')}
                    </button>
                  )}
                  {mic.errorKey && <p className="note">{t(`timeMachine.mic.${mic.errorKey}`)}</p>}
                  <p className="lamps" id="lamps" dir="ltr">
                    {game.caughtCount}/{game.totalSigns}
                  </p>
                </div>
              )}

              {phase === 'whyBack' && (
                <div className="panel box">
                  <small>{t('timeMachine.story.whyBackLabel')}</small>
                  <h3 {...lang}>{content.whySendBack.title}</h3>
                  <p {...lang}>{content.whySendBack.text}</p>
                  <button type="button" className="btn" id="whyNext" onClick={game.next}>
                    {t('timeMachine.story.whyBackGo')}
                  </button>
                </div>
              )}

              {phase === 'send' && (
                <button type="button" className="btn send" id="send" onClick={game.next}>
                  {t('timeMachine.controls.sendToPast')}
                </button>
              )}

              {phase === 'thanks' && (
                <button type="button" className="btn" id="toSummary" onClick={game.next}>
                  {t('timeMachine.story.toSummary')}
                </button>
              )}
            </aside>
          </div>
        )}
      </main>
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
