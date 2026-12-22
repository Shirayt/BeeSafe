import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import { throwConfetti } from '../../../effects/confetti.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import { dayNameOf } from './day-name.ts';
import { buildTimeMachinePlan } from './levels.ts';
import { FuturePhoto, SignComb, TimeDial, TimeTape } from './MachineParts.tsx';
import { Screen } from './scene/Screen.tsx';
import page from './time-machine.css?inline';
import { summaryByDay, XP_PER_SIGN, type TimeMachineResult } from './time-machine.ts';
import { TimeMachineEnd } from './TimeMachineEnd.tsx';
import { WhyBackDialog } from './WhyBackDialog.tsx';
import { useTimeMachine, type TimeMachineCue } from './use-time-machine.ts';

const SHEETS = stageSheets(page);

/** The part of the machine each step of the tour is about, by the step's `target` in the content */
const TOUR_SPOTS: Readonly<Record<string, 'screen' | 'controls' | 'dial'>> = {
  '#scr': 'screen',
  '#micw': 'controls',
  '#dialw': 'dial',
};
const END_MELODY = [523, 659, 784, 1046];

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

  const plan = useMemo(() => buildTimeMachinePlan(timeMachine, content), [content, timeMachine]);
  const dayName = useCallback(
    (day: number) => dayNameOf(contentLang, day, (other) => t('timeMachine.room.dayNumber', { day: other })),
    [contentLang, t],
  );
  const formatList = useCallback(
    (items: readonly string[]) =>
      new Intl.ListFormat(contentLang === 'en-XA' ? 'he' : contentLang).format(items),
    [contentLang],
  );

  const sound = useSound();
  const tone = useCallback(
    (frequency: number, seconds: number, type?: OscillatorType, volume?: number) => {
      sound.tone(frequency, seconds, type, volume);
    },
    [sound],
  );
  /* The machine's sounds: a soft blip for each message, a happy run of notes for a sign caught, a low buzz for a
     stop on a normal message, a chime for each day, and a falling whoosh when the time goes back */
  const cue = useCallback(
    (what: TimeMachineCue) => {
      switch (what) {
        case 'message':
          tone(880, 0.05, 'sine', 0.05);
          break;
        case 'caught':
          sound.melody([660, 880, 1175], 60, (frequency) => {
            tone(frequency, 0.1);
          });
          break;
        case 'wrong':
          sound.melody([300, 220], 90, (frequency) => {
            tone(frequency, 0.16, 'sawtooth', 0.06);
          });
          break;
        case 'day':
          sound.melody([523, 784], 120, (frequency) => {
            tone(frequency, 0.14, 'triangle', 0.08);
          });
          break;
        case 'rewind':
          sound.play(900, 0.6, { type: 'sine', volume: 0.08, slideTo: 180 });
          break;
        case 'missed':
          tone(330, 0.18, 'triangle', 0.08);
          break;
        case 'reply':
          sound.chirp(700, 0.12);
          break;
      }
    },
    [sound, tone],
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
      sound.melody(END_MELODY, 130, (frequency) => {
        tone(frequency, 0.25);
      });
      throwConfetti();
    },
    [saveXp, setXp, sound, tone],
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
    cue,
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
  const dayNames = useMemo(() => plan.levels.map((level) => dayName(level.day)), [plan.levels, dayName]);
  const inPast = phase === 'replay' || phase === 'thanks';
  /* In the tour, the part the step speaks of is lit, and the rest of the machine dims */
  const spot = phase === 'tour' && tourStep ? TOUR_SPOTS[tourStep.target] : undefined;
  const weekGone =
    phase === 'play' && game.dayIndex >= 0
      ? (game.dayIndex + 1) / Math.max(1, plan.levels.length)
      : phase === 'whyBack' || phase === 'send'
        ? 1
        : 0;

  return (
    <>
      <title>{t('timeMachine.pageTitle')}</title>
      <StageHeader unit={unit} stage={stage} xp={xp} done={phase === 'end'} onHelp={game.hold} />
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
          <div className="machine" data-phase={phase} data-mic={mic.status}>
            <div className="device-top" aria-hidden="true">
              <span className="antenna" />
              <span className="plate">{t('timeMachine.machine.name')}</span>
              <span className="model" dir="ltr">
                {t('timeMachine.parts.model')}
              </span>
            </div>

            <div className="parts">
              <FuturePhoto caught={game.caughtCount} total={game.totalSigns} done={inPast} />
              <TimeTape progress={inPast ? 0 : weekGone} running={phase === 'play' || phase === 'replay'} />
              <TimeDial
                /* A new dial when it wakes, so it starts on the last day */
                key={phase === 'send' ? 'turn' : 'show'}
                days={dayNames}
                current={phase === 'whyBack' ? dayNames.length - 1 : game.dayIndex}
                inPast={inPast}
                active={phase === 'send'}
                onPast={game.next}
                spot={spot === 'dial'}
              />
            </div>

            <div className="bezel" data-spot={spot === 'screen'}>
              <Screen view={game.view} label={t('timeMachine.machine.name')} />
            </div>
            {/* The canvas has no text: what is on it now is here, for a screen reader */}
            <div className="visually-hidden" role="status" {...lang}>
              {game.onScreen}
            </div>

            {phase === 'whyBack' && (
              <WhyBackDialog
                title={content.whySendBack.title}
                text={content.whySendBack.text}
                lang={lang}
                onClose={game.next}
              />
            )}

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

              {(phase === 'play' || spot === 'controls') && (
                <div className="controls" data-spot={spot === 'controls'}>
                  <button type="button" className="stop" id="stop" onClick={game.stop}>
                    {t('timeMachine.mic.stop')}
                  </button>
                  {mic.supported && (
                    <button
                      type="button"
                      className="mic"
                      aria-pressed={mic.status !== 'off'}
                      onClick={mic.status === 'off' ? mic.start : mic.stop}
                    >
                      <span className="visually-hidden">{t('timeMachine.mic.label')} · </span>
                      <span className="mic-icon" aria-hidden="true">
                        🎤
                      </span>
                      <span>
                        {mic.status === 'off'
                          ? t('timeMachine.mic.off')
                          : mic.status === 'waiting'
                            ? t('timeMachine.mic.waiting')
                            : t('timeMachine.mic.listening')}
                      </span>
                    </button>
                  )}
                  {mic.errorKey && <p className="note">{t(`timeMachine.mic.${mic.errorKey}`)}</p>}
                  <div className="lamps">
                    <small>{t('timeMachine.parts.caught')}</small>
                    <SignComb caught={game.caughtCount} total={game.totalSigns} />
                    <span id="lamps" dir="ltr">
                      {game.caughtCount}/{game.totalSigns}
                    </span>
                  </div>
                </div>
              )}

              {phase === 'send' && <p className="note dial-hint">{t('timeMachine.parts.dialHint')}</p>}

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
