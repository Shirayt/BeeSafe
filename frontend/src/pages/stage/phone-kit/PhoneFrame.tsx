import { useCallback, useRef, type ReactNode } from 'react';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';

export interface PhoneFrameProps {
  /** The time on the status bar */
  clock: string;
  /** The language of what the screen shows */
  lang: string;
  /** Says which screen is shown: a new key is a new screen, which comes in with a zoom (.view.in) */
  screenKey: string;
  /** The app shown, or home: the status bar takes its colour */
  statusApp: string;
  /** A thread of messages opens at its last message */
  scrollToEnd: boolean;
  /** The label of the bar at the bottom, which goes home */
  homeLabel: string;
  onHome: () => void;
  children: ReactNode;
}

/**
 * The phone of stage 1: its status bar, the screen shown, and the bar at the bottom that goes home. When the screen
 * changes while focus is in it, focus goes to the new screen, since the button pressed is gone
 */
export function PhoneFrame({
  clock,
  lang,
  screenKey,
  statusApp,
  scrollToEnd,
  homeLabel,
  onHome,
  children,
}: PhoneFrameProps) {
  const langAttributes = useLangAttributes(lang);
  const hadFocusRef = useRef(false);
  /* Called when each screen's view appears, and before it goes */
  const attachView = useCallback(
    (view: HTMLDivElement | null) => {
      if (!view) return;
      if (scrollToEnd) view.scrollTop = view.scrollHeight;
      if (hadFocusRef.current) view.focus({ preventScroll: true });
      hadFocusRef.current = false;
      return () => {
        hadFocusRef.current = view.contains(document.activeElement);
      };
    },
    [scrollToEnd],
  );
  return (
    <div className="phone">
      <div className="screen" {...langAttributes}>
        <div className="status-bar" id="statusBar" data-app={statusApp}>
          <span>{clock}</span>
          <span>●●● 4G ▮▮▯ 23%</span>
        </div>
        <div className="view in" id="view" tabIndex={-1} key={screenKey} ref={attachView}>
          {children}
        </div>
        <button
          type="button"
          className="home-btn"
          id="homeBtn"
          data-home=""
          aria-label={homeLabel}
          onClick={onHome}
        >
          <i />
        </button>
      </div>
    </div>
  );
}
