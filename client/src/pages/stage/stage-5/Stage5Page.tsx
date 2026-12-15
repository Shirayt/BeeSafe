import { isRichUnit } from '@beesafe/shared';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StageHeader } from '../../../components/StageHeader.tsx';
import { useContent } from '../../../content/content.ts';
import { throwConfetti } from '../../../effects/confetti.ts';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { useStageProgress } from '../../../hooks/use-stage-progress.ts';
import { useTimeouts } from '../../../hooks/use-timeouts.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { useSound } from '../../../sound/sound-context.ts';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import { QueenBOpening } from '../kit/QueenBLines.tsx';
import { stageSheets } from '../kit/stage-sheets.ts';
import { UnlockDialog } from '../kit/UnlockDialog.tsx';
import { useStageXp } from '../kit/use-stage-xp.ts';
import type { StagePageProps } from '../stage-page-props.ts';
import { CertificateSection, type GameResult } from './CertificateSection.tsx';
import { Clock, type ClockState } from './Clock.tsx';
import {
  deal,
  deadlineIn,
  deckFor,
  kindLabelKey,
  LEVELS,
  matchXp,
  memoryReducer,
  msUntil,
  newBoard,
  outcome,
  pairsIn,
  timeBonus,
  type MemoryAction,
  type MemoryBoard,
} from './memory-game.ts';
import { MemoryCardButton } from './MemoryCardButton.tsx';
import pageExtra from './stage-5-extra.css?inline';
import page from './stage-5.css?inline';
import { TimeUpDialog } from './TimeUpDialog.tsx';

const SHEETS = stageSheets(page, pageExtra);

/* Timing, as the old page had it */
const PEEK_START_MS = 300;
const PEEK_EACH_MS = 40;
const PEEK_END_MS = 2600;
const MATCH_MS = 380;
const MISS_MS = 420;
const TURN_BACK_MS = 1100;
const END_MS = 900;
const MATCH_MELODY = [660, 880, 1100];
const END_MELODY = [523, 659, 784, 1046, 1318];

type Phase = 'brief' | 'game' | 'cert';

const READY: ClockState = { status: 'ready' };

/** The streak badge: the streak it shows, and whether it is shown (it fades out on a miss) */
interface Combo {
  count: number;
  on: boolean;
}
const EMPTY_BOARD = newBoard([], { peeking: false });

/**
 * Stage 5 (legacy/pages/student/stage-5.html): a memory game of situations and the right responses, against the
 * clock, and a certificate at the end. A rich unit plays the content's pairs, a unit in the template its own
 */
export function Stage5Page({ unit, stage }: StagePageProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const { data: content, lang: contentLang } = useContent('stage5');
  const lang = useLangAttributes(contentLang);
  const pairsLang = useLangAttributes(isRichUnit(unit) ? contentLang : unit.lang);
  const sound = useSound();
  const timeouts = useTimeouts();
  const { xp, add: addXp, reset: resetXp } = useStageXp();
  const { saveXp, unlocked, closeUnlocked } = useStageProgress(unit.id, stage);

  const deck = deckFor(unit, content);
  const [phase, setPhase] = useState<Phase>('brief');
  const [level, setLevel] = useState<Level>('easy');
  /* The board is decided on in the click that changes it, before React renders: it is kept in a ref too */
  const [board, setBoard] = useState<MemoryBoard>(EMPTY_BOARD);
  const boardRef = useRef(EMPTY_BOARD);
  const [clock, setClock] = useState<ClockState>(READY);
  const clockRef = useRef<ClockState>(READY);
  const [combo, setCombo] = useState<Combo | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [result, setResult] = useState<GameResult | null>(null);

  const rules = LEVELS[level];
  const pairs = pairsIn(deck, level);
  const tone = (frequency: number, seconds: number, type?: OscillatorType) => {
    sound.chirp(frequency, seconds, type);
  };

  const dispatch = (action: MemoryAction) => {
    const next = memoryReducer(boardRef.current, action);
    boardRef.current = next;
    setBoard(next);
    return next;
  };
  const setClockState = (next: ClockState) => {
    clockRef.current = next;
    setClock(next);
  };
  const cardText = (place: number) => {
    const card = boardRef.current.cards[place];
    return card ? `${t(kindLabelKey(card.kind))}: ${card.text}` : '';
  };

  const startClock = () => {
    setClockState({ status: 'running', deadline: deadlineIn(rules.seconds) });
  };

  const start = () => {
    timeouts.clear();
    resetXp();
    const cards = deal(pairs);
    boardRef.current = newBoard(cards, { peeking: rules.peek });
    setBoard(boardRef.current);
    setClockState(READY);
    setCombo(null);
    setAnnouncement('');
    setResult(null);
    setPhase('game');
    tone(440, 0.1);
    if (!rules.peek) {
      startClock();
      return;
    }
    cards.forEach((_, place) => {
      timeouts.after(
        () => {
          dispatch({ type: 'peek', card: place });
        },
        PEEK_START_MS + place * PEEK_EACH_MS,
      );
    });
    timeouts.after(() => {
      dispatch({ type: 'endPeek' });
      startClock();
    }, PEEK_END_MS);
  };

  const win = () => {
    const now = clockRef.current;
    const secondsLeft = now.status === 'running' ? timeBonus(msUntil(now.deadline)) : 0;
    setClockState(READY);
    const finalXp = addXp(secondsLeft);
    const { found, tries } = boardRef.current;
    setResult({ pairs: found.length, tries, secondsLeft });
    setPhase('cert');
    saveXp(finalXp);
    sound.melody(END_MELODY, 120, (frequency) => {
      tone(frequency, 0.25);
    });
    throwConfetti();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const turn = (place: number) => {
    const before = boardRef.current;
    const turned = dispatch({ type: 'turn', card: place });
    if (turned === before) return;
    tone(500 + before.open.length * 120, 0.06);
    const decided = outcome(turned);
    if (decided === null) {
      setAnnouncement(cardText(place));
      return;
    }
    if (decided === 'match') {
      timeouts.after(() => {
        const matched = dispatch({ type: 'match' });
        const pair = pairs[matched.found.at(-1) ?? -1];
        addXp(matchXp(matched.streak));
        sound.melody(MATCH_MELODY, 70, (frequency) => {
          tone(frequency, 0.12);
        });
        if (matched.streak > 1) setCombo({ count: matched.streak, on: true });
        setAnnouncement(t('stage5.announce.match', { card: cardText(place), lesson: pair?.lesson ?? '' }));
        if (matched.found.length === pairs.length) timeouts.after(win, END_MS);
      }, MATCH_MS);
      return;
    }
    setCombo((shown) => shown && { ...shown, on: false });
    timeouts.after(() => {
      dispatch({ type: 'miss' });
      setAnnouncement(t('stage5.announce.noMatch', { card: cardText(place) }));
      tone(220, 0.18, 'sawtooth');
    }, MISS_MS);
    timeouts.after(() => {
      dispatch({ type: 'turnBack' });
    }, TURN_BACK_MS);
  };

  const onTimeUp = () => {
    setClockState({ status: 'up' });
    tone(200, 0.5, 'sawtooth');
  };
  const continueWithoutClock = useCallback(() => {
    clockRef.current = { status: 'off' };
    setClock(clockRef.current);
  }, []);

  return (
    <>
      <title>{t('stage5.pageTitle')}</title>
      <StageHeader unit={unit} stage={stage} xp={xp} done={phase === 'cert'} />
      <main className="stage">
        {phase === 'brief' && (
          <section className="brief box" id="brief">
            <QueenBOpening unit={unit} stage={stage} />
            <span className="tag" {...lang}>
              {content.brief.tag}
            </span>
            <h2 {...lang}>{content.brief.title}</h2>
            <p {...lang}>{content.brief.text}</p>
            <div className="legend">
              <span className="s">
                <b>{t('stage5.legend.situation')}</b>
                <span>{t('stage5.legend.situationText')}</span>
              </span>
              <span className="r">
                <b>{t('stage5.legend.response')}</b>
                <span>{t('stage5.card.response')}</span>
              </span>
            </div>
            <LevelButtons
              level={level}
              onChange={(picked) => {
                setLevel(picked);
                tone(600, 0.06);
              }}
              hints={{
                easy: t('stage5.brief.easy', {
                  pairs: pairsIn(deck, 'easy').length,
                  seconds: LEVELS.easy.seconds,
                }),
                hard: t('stage5.brief.hard', {
                  pairs: pairsIn(deck, 'hard').length,
                  seconds: LEVELS.hard.seconds,
                }),
              }}
            />
            <button type="button" className="btn" id="go" onClick={start}>
              {t('stage5.brief.start')}
            </button>
          </section>
        )}

        {phase === 'game' && (
          <section className="game on" id="game">
            <div>
              <div className="hud">
                <Clock seconds={rules.seconds} clock={clock} onTimeUp={onTimeUp} />
                {/* A new streak replaces the badge, so its animation plays again */}
                <span key={combo?.count} className={combo?.on ? 'combo on' : 'combo'} id="combo">
                  {combo ? t('stage5.hud.streak', { count: combo.count }) : t('stage5.hud.combo')}
                </span>
                <span className="pairs" id="pairs">
                  {t('stage5.hud.pairs', { found: board.found.length, total: pairs.length })}
                </span>
              </div>
              <div className="grid" id="grid">
                {board.cards.map((card, place) => (
                  <MemoryCardButton
                    // The board is dealt once per game, so a card's place is the card
                    // eslint-disable-next-line @eslint-react/no-array-index-key
                    key={place}
                    card={card}
                    place={place}
                    up={board.up.has(place)}
                    matched={board.matched.has(place)}
                    wrong={board.wrong.has(place)}
                    textLang={pairsLang}
                    onTurn={turn}
                  />
                ))}
              </div>
              <div className="visually-hidden" id="live" role="status">
                {announcement}
              </div>
            </div>
            <aside className="side box">
              <h2>{t('stage5.learn.title')}</h2>
              <ul className="learn" id="learn">
                {pairs.map((_, i) => {
                  const pair = pairs[board.found[i] ?? -1];
                  return pair ? (
                    <li key={pair.situation} className="full">
                      {pair.stage !== undefined && <em>{t('stage5.learn.stage', { n: pair.stage })}</em>}
                      <span {...pairsLang}>{pair.lesson}</span>
                    </li>
                  ) : (
                    // The places still empty, one for each pair not found yet
                    // eslint-disable-next-line @eslint-react/no-array-index-key
                    <li key={i}>?</li>
                  );
                })}
              </ul>
            </aside>
          </section>
        )}
        {clock.status === 'up' && <TimeUpDialog onContinue={continueWithoutClock} />}

        {phase === 'cert' && result && (
          <CertificateSection
            unitTitle={unit.title}
            skills={deck.skills}
            xp={xp}
            result={result}
            onPlayAgain={start}
          />
        )}
      </main>
      {unlocked.length > 0 && <UnlockDialog items={unlocked} onClose={closeUnlocked} />}
    </>
  );
}
