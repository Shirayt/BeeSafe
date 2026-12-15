import { useEffect, useState } from 'react';
import { PlaneIcon } from './icons.tsx';

/** How long the plane flies before it is taken away */
const FLIGHT_MS = 950;

export interface PlaneProps {
  id: number;
  /** Where it starts: the corner of the button the cheer was sent from */
  left: number;
  top: number;
  /** Called once, with `id`, when it has flown. Must not change between renders, or the flight starts again */
  onLanded: (id: number) => void;
}

/** The paper plane that flies up and away from the cheer button, and fades (the old page's .plane) */
export function Plane({ id, left, top, onLanded }: PlaneProps) {
  const [flying, setFlying] = useState(false);
  useEffect(() => {
    /* Two frames, so it is drawn where it starts before it moves */
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        setFlying(true);
      });
    });
    const done = setTimeout(() => {
      onLanded(id);
    }, FLIGHT_MS);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      clearTimeout(done);
    };
  }, [id, onLanded]);
  return (
    <div
      className="plane"
      aria-hidden="true"
      style={{
        left,
        top,
        ...(flying && { transform: 'translate(-260px,-240px) rotate(-20deg) scale(1.4)', opacity: 0 }),
      }}
    >
      <PlaneIcon />
    </div>
  );
}
