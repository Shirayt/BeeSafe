import { useEffect, useId, useRef, type ReactNode } from 'react';

export interface GameCardProps {
  title: string;
  /** What the card says and its buttons */
  children: ReactNode;
}

/**
 * The card over a game's arena: "ready?", a pause, "try again", a world finished. A dialog that is not modal: only
 * the arena waits behind it, and the game's keys still work. Focus goes to its first button
 */
export function GameCard({ title, children }: GameCardProps) {
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cardRef.current?.querySelector('button')?.focus();
  }, []);
  return (
    <div className="over">
      <div ref={cardRef} className="card" role="dialog" aria-labelledby={titleId}>
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}
