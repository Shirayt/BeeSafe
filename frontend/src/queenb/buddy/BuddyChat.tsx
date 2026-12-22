import { useEffect, useRef, useState, type SyntheticEvent, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { keepTabInside } from '../../components/focus-trap.ts';
import type { LangAttributes } from '../../i18n/lang-attributes.ts';
import type { FullLook } from '../items.ts';
import { QueenB } from '../QueenB.tsx';
import { CALL_NUMBERS, type Call } from './answers.ts';
import type { Conversation } from './conversation.ts';
import { ChatTracePanel } from './ChatTracePanel.tsx';
import type { ChatTrace } from './server-chat.ts';

export interface BuddyChatProps {
  look: FullLook;
  /** Where she is, under her name */
  where: string;
  conversation: Conversation;
  /** What she says first, when nothing was said yet */
  welcome: string;
  /** The questions under the messages, ready to press */
  questions: readonly string[];
  /** The language of her lines, for a screen reader */
  linesLang: LangAttributes;
  /** How the last reply was made: shown under the chat in development only, null otherwise */
  trace?: ChatTrace | null;
  /** False when the message was not taken (a reply is still awaited): it then stays in the field */
  onSend: (text: string) => boolean;
  onClose: () => void;
}

/* Keys typed here are for the chat: a game listening to the whole page must not take the space key or the letters */
const keepForChat = (event: KeyboardEvent) => {
  event.stopPropagation();
};

/**
 * The chat panel (.bdp): her messages and the child's, questions ready to press, and a field. It is a dialog
 * without a dark backdrop: Tab stays inside it, Escape closes it, and the bee takes the focus back
 */
export function BuddyChat({
  look,
  where,
  conversation,
  welcome,
  questions,
  linesLang,
  trace = null,
  onSend,
  onClose,
}: BuddyChatProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const { messages, thinking } = conversation;
  /* Her welcome stays at the top of this chat once it was there; a chat opened again with
     messages in it starts with them */
  const [welcomed] = useState(messages.length === 0);

  /* Focus goes to the field after the page's own focus moves (a pause card takes it for its button) */
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const list = messagesRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, thinking]);

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const typed = text.trim();
    if (!typed) return;
    if (onSend(typed)) setText('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape') onClose();
    else keepTabInside(event);
  };

  const callLabel: Record<Call, string> = {
    eran: t('buddy.safety.callEran'),
    hotline: t('buddy.safety.call105'),
  };

  return (
    // The panel only passes keys on to the dialog's own handling; every control in it is a real button or field
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <section
      className="bdp on"
      role="dialog"
      aria-label={t('buddy.chat.label')}
      onKeyDown={onKeyDown}
      onKeyUp={keepForChat}
    >
      <div className="bdp-h">
        <span className="av">
          <QueenB look={look} still decorative />
        </span>
        <span>
          <b>QueenB</b>
          <small>{where}</small>
        </span>
        <button type="button" className="bdp-x" aria-label={t('common.close')} onClick={onClose}>
          ×
        </button>
      </div>
      <div className="bdp-m" ref={messagesRef} role="log" aria-live="polite" aria-relevant="additions">
        {welcomed && (
          <div className="bm q" {...linesLang}>
            {welcome}
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`bm ${message.from === 'me' ? 'me' : 'q'}${message.safe ? ' safe' : ''}`}
            {...(message.from === 'queenb' && linesLang)}
          >
            {message.text}
            {message.calls.length > 0 && (
              <div className="acts">
                {message.calls.map((call, i) => (
                  <a key={call} className={i === 0 ? 'hot' : undefined} href={`tel:${CALL_NUMBERS[call]}`}>
                    {callLabel[call]}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onSend(t('buddy.safety.howToTell'));
                  }}
                >
                  {t('buddy.safety.howToTell')}
                </button>
              </div>
            )}
          </div>
        ))}
        {thinking && (
          <div className="typing" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
      <div className="bdp-c" {...linesLang}>
        {!thinking &&
          questions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => {
                onSend(question);
              }}
            >
              {question}
            </button>
          ))}
      </div>
      <form className="bdp-f" onSubmit={submit}>
        <input
          ref={inputRef}
          type="text"
          maxLength={300}
          value={text}
          placeholder={t('buddy.chat.placeholder')}
          aria-label={t('buddy.chat.message')}
          autoComplete="off"
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
        <button type="submit" aria-label={t('buddy.chat.send')}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
      <div className="bdp-n">{t('buddy.chat.note')}</div>
      {trace && <ChatTracePanel trace={trace} />}
    </section>
  );
}
