/**
 * QueenB's chat bee: the floating bee, what she says (greeting, hints, praise), and the
 * chat. She answers with her ready-made lines. The chat is safe by design: a message goes through the safety check
 * first, then her ready-made answers; only a question none of them answers is sent to the chat on the server, when it
 * is on (server-chat.ts). Nothing is saved, and the chat of the visit is kept in memory only.
 */
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { contentFor, useContent } from '../../content/content.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { useTimeouts } from '../../hooks/use-timeouts.ts';
import { DEFAULT_LANG } from '../../i18n/languages.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import type { Expression } from '../drawing.ts';
import { QueenB } from '../QueenB.tsx';
import { useBee } from '../use-bee.ts';
import {
  greetingExpression,
  greetingText,
  hintsFor,
  replyTo,
  safetyWordsFrom,
  serverFirst,
  suggestedQuestions,
  type Reply,
} from './answers.ts';
import type { BuddyEvent, BuddyPlace } from './buddy-bus.ts';
import { useBuddyBus } from './buddy-context.ts';
import buddyCss from './buddy.css?inline';
import { BuddyChat } from './BuddyChat.tsx';
import {
  conversationReducer,
  EMPTY_CONVERSATION,
  endsWithSafetyReply,
  type Conversation,
  type ConversationAction,
} from './conversation.ts';
import { askServer, localTrace, serverChatOn, type ChatTrace } from './server-chat.ts';
import { noteTopicsOf } from '../../api/class-topics.ts';
import { useBuddyListener } from './use-buddy.ts';
import { usePhone } from './use-phone.ts';

const SHEETS = [buddyCss];

/* The pauses (ms) */
const GREETING_DELAY_MS = 900;
const GREETING_MS = 4800;
const SAY_MS = 5000;
const HINT_MS = 7000;
const PRAISE_MS = 1600;
const IDLE_MS = 45_000;
const HINT_GAP_MS = 20_000;
const ANSWER_DELAY_MS = 700;
const FACE_MS = 3500;
const SAFETY_FACE_MS = 4000;
/** The praise after one right line in four */
const PRAISE_CHANCE = 0.25;
/** Wrong lines in a row before she gives a hint */
const MISSES_FOR_HINT = 2;
/** Where a game is on */
const GAME_ON = '.game.on,#game.on,.stage .on';
/** The stages whose header holds the bee on a phone, so she does not cover the buttons of the game */
const DOCKED_STAGES: readonly number[] = [2, 3, 4];

const now = () => Date.now();
const noop = () => () => undefined;
const findSlot = () => document.querySelector('.top .bd-slot');
/* The keys the bee takes are not the page's: a game listening to the whole page would take Enter and the space key */
const keepForBee = (event: KeyboardEvent) => {
  event.stopPropagation();
};

interface Bubble {
  /** A new one each time, so the same words twice restart the timer */
  id: number;
  text: string;
  title?: string;
  more?: string;
  hint: boolean;
  /** Pressing it opens the chat and asks this */
  ask?: string;
  ms: number;
}
interface SayOptions {
  expression?: Expression;
  ms?: number;
  hint?: boolean;
  title?: string;
  more?: string;
  ask?: string;
}

/** The chat bee, once a page has said it has her: nothing until then, and nothing on a page that does not */
export function Buddy() {
  const bus = useBuddyBus();
  const place = useSyncExternalStore(bus.subscribe, bus.getPlace);
  const [conversation, dispatch] = useReducer(conversationReducer, EMPTY_CONVERSATION);
  if (!place) return null;
  const key = place.kind === 'stage' ? `stage-${place.unitId}-${String(place.stage)}` : place.kind;
  return <BuddyBee key={key} place={place} placeKey={key} conversation={conversation} dispatch={dispatch} />;
}

interface BuddyBeeProps {
  place: BuddyPlace;
  placeKey: string;
  conversation: Conversation;
  dispatch: (action: ConversationAction) => void;
}

function BuddyBee({ place, placeKey, conversation, dispatch }: BuddyBeeProps) {
  const { t } = useTranslation();
  usePageStyles(SHEETS);
  const bus = useBuddyBus();
  const { look, stats, player } = useBee();
  const { data: lines, lang: linesLangCode } = useContent('queenb');
  const linesLang = useLangAttributes(linesLangCode);
  const { data: stages } = useContent('stages');
  const timeouts = useTimeouts();
  const stage = place.kind === 'stage' ? place.stage : null;

  const [open, setOpen] = useState(false);
  const [mood, setMood] = useState<Expression>('happy');
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const beeRef = useRef<HTMLButtonElement>(null);
  const moodTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hintIndexRef = useRef(0);
  const lastHintRef = useRef(0);
  const missesRef = useRef(0);
  const bubbleIdsRef = useRef(0);

  /* Detect in the active language and keep the reviewed default-language phrases as a fallback. */
  const words = safetyWordsFrom(lines, contentFor('queenb', DEFAULT_LANG).data);
  const hints = place.kind === 'stage' ? hintsFor(place.lines, place.stage, lines) : undefined;
  const where =
    stage !== null
      ? t('buddy.where.stage', { n: stage, name: stages[stage - 1]?.name ?? '' })
      : place.kind === 'closet'
        ? t('buddy.where.closet')
        : t('buddy.where.map');

  /* ===== Her face ===== */
  const feel = useCallback((expression: Expression, ms?: number) => {
    clearTimeout(moodTimerRef.current);
    setMood(expression);
    if (ms)
      moodTimerRef.current = setTimeout(() => {
        setMood('happy');
      }, ms);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(moodTimerRef.current);
    },
    [],
  );

  /* ===== What she says next to the bee ===== */
  const say = (text: string, options: SayOptions = {}) => {
    const ms = options.ms ?? SAY_MS;
    setBubble({
      id: ++bubbleIdsRef.current,
      text,
      hint: options.hint ?? false,
      ms,
      ...(options.title && { title: options.title }),
      ...(options.more && { more: options.more }),
      ...(options.ask && { ask: options.ask }),
    });
    feel(options.expression ?? 'happy', ms);
  };
  useEffect(() => {
    if (!bubble) return;
    const timer = setTimeout(() => {
      setBubble(null);
    }, bubble.ms);
    return () => {
      clearTimeout(timer);
    };
  }, [bubble]);

  /** The next hint of the stage, with its bubble: the title, "press me for more", and the question */
  const nextHint = () => {
    if (!hints?.length) return undefined;
    return hints[hintIndexRef.current++ % hints.length];
  };
  const hint = (force: boolean) => {
    if (!force && now() - lastHintRef.current < HINT_GAP_MS) return;
    const text = nextHint();
    if (text === undefined) return;
    lastHintRef.current = now();
    say(text, {
      hint: true,
      title: t('buddy.hint.title'),
      more: t('buddy.hint.more'),
      expression: 'think',
      ms: HINT_MS,
      ask: t('buddy.hint.ask'),
    });
    missesRef.current = 0;
  };

  /* ===== What happens in the page ===== */
  useBuddyListener((event: BuddyEvent) => {
    switch (event.type) {
      case 'wrong':
        missesRef.current++;
        feel('think', 2500);
        if (missesRef.current >= MISSES_FOR_HINT) hint(false);
        break;
      case 'right': {
        feel('joy', 1800);
        if (Math.random() < PRAISE_CHANCE) {
          const praise = lines.praise[Math.floor(Math.random() * lines.praise.length)];
          if (praise) say(praise, { expression: 'joy', ms: PRAISE_MS });
        }
        break;
      }
      case 'finished':
        feel('joy', 6000);
        say(lines.stageFinished, { expression: 'joy', ms: 3500 });
        break;
      case 'say':
        say(event.text, { hint: true, expression: event.expression ?? 'happy' });
        break;
      case 'engaged':
        break;
    }
  });

  /* ===== The greeting, once for each page of the visit ===== */
  const greet = useEffectEvent(() => {
    if (bus.greetedAt(placeKey)) return;
    const hour = new Date().getHours();
    const text = greetingText(lines, {
      hour,
      streak: stats.streak,
      inStage: stage !== null,
      random: Math.random,
    });
    say(text, { expression: greetingExpression(hour), ms: GREETING_MS });
  });
  useEffect(() => {
    const timer = setTimeout(greet, GREETING_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [placeKey]);

  /* ===== A hint after a while without a touch, in a stage with a game on. No timer runs while the chat is open or
     the tab is hidden ===== */
  const idleHint = place.kind === 'stage' && place.idleHint;
  const hintIfPlaying = useEffectEvent(() => {
    if (document.querySelector(GAME_ON)) hint(false);
  });
  useEffect(() => {
    if (!idleHint || open) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(timer);
      timer = document.hidden ? undefined : setTimeout(hintIfPlaying, IDLE_MS);
    };
    const onVisibility = () => {
      arm();
    };
    document.addEventListener('pointerdown', arm, { passive: true });
    document.addEventListener('keydown', arm, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    arm();
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', arm);
      document.removeEventListener('keydown', arm);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [idleHint, open]);

  /* ===== The chat ===== */
  /** The question asked of the server, aborted when she leaves the page */
  const pendingRef = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      pendingRef.current?.abort();
    },
    [],
  );
  /** How the last reply was made, for the developer panel in `npm run dev` only */
  const [trace, setTrace] = useState<ChatTrace | null>(null);

  const askTheServer = (text: string, fallback: () => Reply) => {
    dispatch({ type: 'asked', text, thinking: true });
    const controller = new AbortController();
    pendingRef.current = controller;
    const asked = { message: text, messages: conversation.messages, place, lang: linesLangCode };
    void askServer(asked, fallback, controller.signal).then(({ reply, trace: how }) => {
      pendingRef.current = null;
      /* Answered also after she left the page, so the question is not left waiting when the chat opens again */
      dispatch({ type: 'answered', reply });
      if (controller.signal.aborted) return;
      feel(reply.expression, reply.safe ? SAFETY_FACE_MS : FACE_MS);
      setTrace(how);
    });
  };

  /**
   * Sends a message; false while a reply from the server is still awaited, and then nothing is sent. Her own safety
   * replies come first. With the server's chat on, a message the server answers better goes to it first
   * (serverFirst: a disclosure only the shared check finds, a question about a topic her danger reply would take,
   * a question a ready-made answer covers only in part); so does one she has no answer to. The client never answers from the server's words itself: they are not all reviewed
   */
  const send = (text: string): boolean => {
    if (pendingRef.current) return false;
    /* The class's topics: the names of the message's topics, found here, never its words */
    noteTopicsOf(text);
    const answer = () => replyTo(text, { lines, words, nextHint });
    if (serverChatOn() && serverFirst(text, { lines, words })) {
      askTheServer(text, answer);
      return true;
    }
    const reply = answer();
    if (reply.source === 'none' && serverChatOn()) {
      askTheServer(text, () => reply);
      return true;
    }
    setTrace(localTrace(reply));
    dispatch({ type: 'asked', text, thinking: !reply.immediate });
    if (reply.immediate) {
      dispatch({ type: 'answered', reply });
      feel(reply.expression, SAFETY_FACE_MS);
    } else {
      timeouts.after(() => {
        dispatch({ type: 'answered', reply });
        feel(reply.expression, FACE_MS);
      }, ANSWER_DELAY_MS);
    }
    return true;
  };
  const engage = () => {
    bus.emit({ type: 'engaged' });
    setBubble(null);
  };
  const openChat = (ask?: string) => {
    engage();
    setOpen(true);
    if (ask) send(ask);
  };

  /* The focus goes back to the bee when the chat closes */
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (wasOpenRef.current && !open) beeRef.current?.focus();
    wasOpenRef.current = open;
  }, [open]);

  /* ===== On a phone, in the header of a game or of the map, so she does not cover its buttons or the bee that goes
     along the path. Not in the first visit, whose dialog covers the header ===== */
  const phone = usePhone();
  const slot = useSyncExternalStore(noop, findSlot);
  const hasPlace = stage !== null ? DOCKED_STAGES.includes(stage) : place.kind === 'map' && player.beeChosen;
  const docked = hasPlace && phone && slot !== null;
  useEffect(() => {
    if (!docked) return;
    document.documentElement.classList.add('bd-docked');
    return () => {
      document.documentElement.classList.remove('bd-docked');
    };
  }, [docked]);

  const questions = suggestedQuestions(
    lines,
    stage !== null ? 'stage' : place.kind === 'closet' ? 'closet' : 'map',
    endsWithSafetyReply(conversation),
  );
  const welcome = stage !== null ? lines.welcome.inStage : lines.welcome.other;

  const bee = (
    <button
      ref={beeRef}
      type="button"
      className="bd"
      aria-label={t('buddy.open')}
      aria-haspopup="dialog"
      style={open ? { visibility: 'hidden' } : undefined}
      onClick={() => {
        openChat();
      }}
      onMouseEnter={() => {
        feel('wink', 1200);
      }}
      onKeyDown={keepForBee}
      onKeyUp={keepForBee}
    >
      <span className="av">
        <QueenB look={look} expression={mood} decorative />
      </span>
    </button>
  );

  return (
    <>
      {docked ? createPortal(bee, slot) : bee}
      {bubble && !open && (
        // Pressing the bubble does what pressing the bee does, which is a button; so it needs no key of its own
        // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-noninteractive-element-interactions
        <div
          key={bubble.id}
          className={bubble.hint ? 'bd-say hint' : 'bd-say'}
          role="status"
          {...linesLang}
          onClick={() => {
            openChat(bubble.ask);
          }}
        >
          {bubble.title && <b>{bubble.title}</b>}
          {bubble.text}
          {bubble.more && <small>{bubble.more}</small>}
        </div>
      )}
      {open && (
        <BuddyChat
          look={look}
          where={where}
          conversation={conversation}
          welcome={welcome}
          questions={questions}
          linesLang={linesLang}
          trace={import.meta.env.DEV ? trace : null}
          onSend={send}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
