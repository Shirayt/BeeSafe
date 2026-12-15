import { isRichUnit, STAGE_COUNT } from '@beesafe/shared';
import { Fragment, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../../content/content.ts';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { throwConfetti } from '../../../effects/confetti.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useArrows } from '../../../i18n/arrows.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { Flight } from '../kit/Flight.tsx';
import { flightBetween, type FlightPath } from '../kit/flight-path.ts';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import { QueenBEnding, QueenBOpening } from '../kit/QueenBLines.tsx';
import { replayAnimation } from '../kit/replay-animation.ts';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import { useTitledToast } from '../kit/use-titled-toast.tsx';
import type { StagePageProps } from '../stage-page-props.ts';
import { Phone, type Screen } from './Phone.tsx';
import { phoneCase as buildPhoneCase, type Clue, type PhoneMessage } from './phone-case.ts';
import pageExtra from './phone-generic-extra.css?inline';
import page from './phone-generic.css?inline';

const SHEETS = stageSheets(page, pageExtra);

/* XP and timing, as the old page had them */
const CLUE_XP = 20;
const WRONG_XP = -5;
const END_XP = 50;
const FLIGHT_MS = 620;
const END_DELAY_MS = 1700;
const END_MELODY = [523, 659, 784, 1046];

type Phase = 'brief' | 'game' | 'end';

/** Brings the end into view when it appears (a ref callback: a function of the module, so React calls it once) */
const scrollIntoView = (element: HTMLElement | null) => {
  element?.scrollIntoView({ block: 'start', behavior: 'smooth' });
};

/**
 * Stage 1 for a unit in the template (legacy/pages/student/stage-1-generic.html): an investigation in the phone of
 * someone in trouble. The unit's clues hide among ordinary messages in three apps; each found clue goes up on the
 * board, and the end shows the pattern they make
 */
export function PhoneGenericPage({ unit, stage }: StagePageProps) {
  if (isRichUnit(unit)) throw new Error(`Unit ${unit.id} is rich: it has its own stage 1`);
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: text, lang: textLang } = useContent('phoneGeneric');
  const textLangAttributes = useLangAttributes(textLang);
  const unitLang = useLangAttributes(unit.lang);
  const arrows = useArrows();
  const sound = useSound();
  const titledToast = useTitledToast();
  const timeouts = useTimeouts();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);

  const [phase, setPhase] = useState<Phase>('brief');
  const [level, setLevel] = useState<Level>('easy');
  const [screen, setScreen] = useState<Screen>('home');
  const [found, setFound] = useState<readonly string[]>([]);
  /* How many of the found clues have reached the board; each lands when its flight ends */
  const [landed, setLanded] = useState(0);
  const [flights, setFlights] = useState<readonly FlightPath[]>([]);
  const [endXp, setEndXp] = useState(0);
  const flightIdRef = useRef(0);
  const viewRef = useRef<HTMLDivElement>(null);
  const slotsRef = useRef<HTMLDivElement>(null);

  const phoneCase = buildPhoneCase(unit);
  const { clues } = phoneCase;
  const total = clues.length;
  const foundSet = new Set(found);
  const tone = (frequency: number, seconds: number, type?: OscillatorType) => {
    sound.chirp(frequency, seconds, type, 0.18);
  };

  const start = () => {
    timeouts.clear();
    setFound([]);
    setLanded(0);
    setFlights([]);
    resetXp();
    setScreen('home');
    setPhase('game');
    tone(440, 0.1);
  };

  const end = () => {
    const finalXp = addXp(END_XP);
    setEndXp(finalXp);
    setPhase('end');
    saveXp(finalXp);
    sound.melody(END_MELODY, 130, (frequency) => {
      tone(frequency, 0.25);
    });
    throwConfetti();
  };

  const open = (next: Screen) => {
    setScreen(next);
    tone(520, 0.08);
  };

  const findClue = (clue: Clue, element: HTMLElement) => {
    if (foundSet.has(clue.key)) return;
    const slotIndex = found.length;
    const nowFound = [...found, clue.key];
    setFound(nowFound);
    tone(660, 0.12);
    timeouts.after(() => {
      tone(990, 0.18);
    }, 110);
    addXp(CLUE_XP);
    const slot = slotsRef.current?.querySelector(`[data-i="${String(slotIndex)}"]`);
    if (slot) {
      const id = ++flightIdRef.current;
      setFlights((before) => [...before, flightBetween(id, clue.title, element, slot)]);
      timeouts.after(() => {
        setFlights((before) => before.filter((flight) => flight.id !== id));
      }, FLIGHT_MS);
    }
    timeouts.after(() => {
      setLanded((count) => count + 1);
    }, FLIGHT_MS);
    titledToast(t('phoneGeneric.found', { title: clue.title }), clue.why, true);
    if (nowFound.length === total) timeouts.after(end, END_DELAY_MS);
  };

  const tapOrdinary = (why: string, element: HTMLElement) => {
    replayAnimation(element, 'shake');
    tone(220, 0.18, 'sawtooth');
    const body = t('phoneGeneric.looksFineWhy', { why });
    if (level === 'hard') {
      addXp(WRONG_XP);
      titledToast(t('phoneGeneric.notClue', { xp: '\u200e−5' }), body);
    } else titledToast(t('phoneGeneric.looksFine'), body);
  };

  const tap = (message: PhoneMessage, element: HTMLElement) => {
    if (message.kind === 'clue') findClue(message, element);
    else tapOrdinary(message.why, element);
  };

  /* Lights up where the next clue is: the message, else its app on the home screen, else the way home */
  const hint = () => {
    const next = clues.find((clue) => !foundSet.has(clue.key));
    const view = viewRef.current;
    if (!next || !view) return;
    const target =
      view.querySelector(`[data-clue="${next.key}"]`) ??
      view.querySelector(`[data-app="${next.app}"] .ic`) ??
      view.querySelector('[data-home]');
    if (target) {
      replayAnimation(target, 'glow');
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    tone(440, 0.1);
  };

  return (
    <>
      <title>{t('phoneInvestigation.pageTitle')}</title>
      <StageHeader unit={unit} stage={stage} xp={xp} />
      <main className="stage" id="stage">
        {phase === 'brief' && (
          <section className="brief box" id="brief">
            <QueenBOpening unit={unit} stage={stage} />
            <span className="tag" {...textLangAttributes}>
              {text.brief.tag}
            </span>
            <h2 {...unitLang}>{unit.s1.case}</h2>
            <p {...unitLang}>{unit.s1.intro}</p>
            <p {...textLangAttributes}>{text.otherUnits.instructions}</p>
            <div className="mission">
              <b>{total}</b>
              <span {...textLangAttributes}>{text.otherUnits.mission}</span>
            </div>
            <LevelButtons
              level={level}
              onChange={(picked) => {
                setLevel(picked);
                tone(600, 0.06);
              }}
              hints={{ easy: t('phoneGeneric.brief.easy'), hard: t('phoneGeneric.brief.hard') }}
            />
            <button type="button" className="btn" id="go" onClick={start}>
              {t('phoneGeneric.brief.start')}
            </button>
          </section>
        )}

        {phase === 'game' && (
          <section className="game on" id="game">
            <Phone
              phoneCase={phoneCase}
              screen={screen}
              found={foundSet}
              unitLang={unit.lang}
              onOpen={open}
              onTap={tap}
              viewRef={viewRef}
            />
            <div className="side">
              <div className="board box">
                <h2>{t('phoneGeneric.board.title')}</h2>
                <p className="hint-line">{t('phoneGeneric.board.intro')}</p>
                <div className="slots" id="slots" ref={slotsRef}>
                  {clues.map((_, i) => {
                    const clue = i < landed ? clues.find((each) => each.key === found[i]) : undefined;
                    return clue ? (
                      <div key={clue.key} className="slot full" data-i={i} {...unitLang}>
                        <b>{clue.title}</b>
                        {clue.why}
                      </div>
                    ) : (
                      // The slots are places on the board, filled in order
                      // eslint-disable-next-line @eslint-react/no-array-index-key
                      <div key={i} className="slot" data-i={i}>
                        ?
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="tools">
                <span className="count" id="count">
                  {t('phoneGeneric.count', { found: found.length, total })}
                </span>
                <button
                  type="button"
                  className="btn"
                  id="hint"
                  disabled={level === 'hard' || found.length === total}
                  onClick={hint}
                >
                  {t('phoneInvestigation.game.hint')}
                </button>
              </div>
            </div>
          </section>
        )}

        {phase === 'end' && (
          <section className="reveal box on" id="reveal" ref={scrollIntoView}>
            <QueenBEnding />
            <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
            <h2 {...textLangAttributes}>{text.otherUnits.endingTitle}</h2>
            <p className="lead" {...textLangAttributes}>
              {text.otherUnits.endingText}
            </p>
            <div className="chain" id="chain" {...unitLang}>
              {phoneCase.chain.map(([title, under], i) => (
                // The links are the pattern's steps, in order
                // eslint-disable-next-line @eslint-react/no-array-index-key
                <Fragment key={i}>
                  {i > 0 && (
                    <span className="arr" style={{ animationDelay: `${String(i * 0.35 - 0.15)}s` }}>
                      {arrows.next}
                    </span>
                  )}
                  <div className="link" style={{ animationDelay: `${String(i * 0.35)}s` }}>
                    <b>{title}</b>
                    <span>{under}</span>
                  </div>
                </Fragment>
              ))}
            </div>
            <div className="key" {...unitLang}>
              {unit.s1.lesson ?? unit.summary}
            </div>
            <div className="done">
              <span className="xp" id="xpEnd" dir="ltr">
                {t('common.xp', { xp: endXp })}
              </span>
              <button type="button" className="btn alt" id="again" onClick={start}>
                {t('stage.playAgain')}
              </button>
              <NextStageLink unitId={unit.id} stage={stage} />
              <span className="saved-note">{t('stage.saved')}</span>
              <MapLink />
            </div>
          </section>
        )}
      </main>
      {flights.map((flight) => (
        <Flight key={flight.id} flight={flight} endScale={0.6} endOpacity={0.2} />
      ))}
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
