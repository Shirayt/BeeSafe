import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBee } from '../../../queenb/use-bee.ts';

/** The two answers to a message: landing on the creature that brings it blocks it, touching it lets it in */
export type Answer = 'land' | 'touch';

/* Where the creature stands. In "touch" there is room beside it for QueenB */
const CREATURE_X: Record<Answer, number> = { land: 120, touch: 146 };

function Flower({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)})`}>
      <path className="isle-stem" d="M0 18V4" />
      <g className="isle-petals">
        <circle cx="-5" r="4.5" />
        <circle cx="5" r="4.5" />
        <circle cy="-5" r="4.5" />
        <circle cy="5" r="4.5" />
      </g>
      <circle className="isle-heart" r="3.5" />
    </g>
  );
}

/**
 * An island of the kingdom where QueenB, dressed as the player dressed her, shows one answer. The creature is the
 * same on both islands and only its message differs, as the game is about the message and not about looks.
 * A drawing only: the words under it say what it shows
 */
export function AnswerIsland({ answer }: { answer: Answer }) {
  const { look } = useBee();
  const x = CREATURE_X[answer];
  return (
    <div className="isle" aria-hidden="true">
      <svg viewBox="0 0 240 170">
        <ellipse className="isle-shade" cx="120" cy="164" rx="62" ry="5" />
        <path
          className="isle-earth"
          d="M30 118C36 134 58 134 70 144 84 156 104 158 120 156 138 158 158 154 170 143 184 133 204 134 210 118Z"
        />
        <path
          className="isle-stone"
          d="M88 138a6 4 0 1 0 12 0a6 4 0 1 0-12 0M140 144a7 4 0 1 0 14 0a7 4 0 1 0-14 0"
        />
        <Flower x={40} y={92} />
        <Flower x={206} y={94} />
        <path
          className="isle-grass"
          d="M28 108H212C224 108 224 122 213 123 206 124 206 131 197 131 188 131 189 123 180 123 170 123 172 134 160 134 149 134 151 124 140 124 129 124 131 131 120 131 109 131 111 123 100 123 89 123 91 135 79 135 68 135 70 124 60 124 50 124 51 130 42 130 33 130 34 123 27 123 16 122 16 108 28 108Z"
        />
        <g transform={`translate(${String(x)} 0)`}>
          <g className="isle-creature">
            <path className="isle-line" d="M-14 102v7M0 104v6M14 102v7" />
            <path className="isle-shell" d="M-28 102C-28 74 28 74 28 102Z" />
            <path className="isle-line" d="M4 82V101" />
            <circle className="isle-ink" cx="-3" cy="93" r="3.5" />
            <circle className="isle-ink" cx="13" cy="89" r="3" />
            <circle className="isle-ink" cx="17" cy="97" r="2.5" />
            <path className="isle-ink" d="M-28 102C-31 90-22 84-14 85-11 91-11 97-13 102Z" />
            <circle className="isle-eye" cx="-20" cy="94" r="3.5" />
          </g>
        </g>
        {/* The message it brings: with a red flag, or an ordinary one */}
        <path
          className="isle-note"
          d="M170 26H222a9 9 0 0 1 9 9V55a9 9 0 0 1-9 9H190L174 76 176 64H170a9 9 0 0 1-9-9V35a9 9 0 0 1 9-9Z"
        />
        {answer === 'land' ? (
          <>
            <path className="isle-line" d="M174 36V56" />
            <path className="isle-flag" d="M175 35 191 41 175 47Z" />
            <path className="isle-text" d="M198 40H220M184 52H212" />
          </>
        ) : (
          <path className="isle-text" d="M174 38H218M174 51H204" />
        )}
        <g transform="translate(222 64)">
          <g className="isle-mark">
            <circle r="13" />
            <path d={answer === 'land' ? 'M-5-5 5 5M5-5-5 5' : 'M-6 0-2 5 6-4'} />
          </g>
        </g>
      </svg>
      <span className="isle-bee">
        <QueenB look={look} expression={answer === 'land' ? 'wink' : 'happy'} still decorative />
      </span>
    </div>
  );
}
