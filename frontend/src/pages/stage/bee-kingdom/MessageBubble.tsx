import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import type { KingdomMessage } from '../../../content/types.ts';
import { useArrows } from '../../../i18n/arrows.ts';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import type { LensScan } from './lens-scan.ts';

export interface BubbleView {
  /** The creature's place among the world's: a new creature, a new bubble */
  id: number;
  message: KingdomMessage;
  /** The lens is on it: the sender unmasked, the signs marked */
  scanned: boolean;
  /** At night, unread: its text blurred */
  dark: boolean;
}

export interface MessageBubbleProps {
  bubble: BubbleView;
  scan: LensScan;
  /** lang and dir of the messages */
  lang: LangAttributes;
  /** Put in place by the arena when it appears, and on every frame */
  ref: (element: HTMLDivElement | null) => void;
}

/** Who the message says it is from; under the lens, who is really behind the account */
function Sender({ message, scanned }: { message: KingdomMessage; scanned: boolean }) {
  const arrows = useArrows();
  const { from, realSender, flag } = message;
  if (!from) return null;
  if (!scanned || !realSender) return <small>{from}</small>;
  return flag ? (
    <small className="unmask">
      <s>{from}</s> {arrows.next} {realSender}
    </small>
  ) : (
    <small>
      {from} · <span className="okid">{realSender}</span>
    </small>
  );
}

/** The message's text, the warning signs marked. A part's key is where it starts in the text */
function ScannedText({ scan }: { scan: LensScan }) {
  let start = 0;
  return scan.parts.map(({ text, marked }) => {
    const key = start;
    start += text.length;
    return marked ? <mark key={key}>{text}</mark> : <Fragment key={key}>{text}</Fragment>;
  });
}

/** The message over the nearest creature, as bubbles() and lensBubble() in stage-2.js showed it */
export function MessageBubble({ bubble, scan, lang, ref }: MessageBubbleProps) {
  const { t } = useTranslation();
  const { message, scanned, dark } = bubble;
  return (
    <div
      ref={ref}
      className={`bubble${scanned ? ' scan' : ''}${dark ? ' dark' : ''}`}
      data-id={bubble.id}
      {...lang}
    >
      <Sender message={message} scanned={scanned} />
      {scanned ? (
        <>
          <ScannedText scan={scan} />
          <span className="finds">
            {scan.signs.length ? (
              scan.signs.map((sign) => <i key={sign}>{sign}</i>)
            ) : (
              <i className="none">{t('beeKingdom.lens.nothingFound')}</i>
            )}
          </span>
        </>
      ) : (
        <>
          <span className="tx">{message.text}</span>
          <span className="hint">{t('beeKingdom.lens.readHint')}</span>
        </>
      )}
    </div>
  );
}
