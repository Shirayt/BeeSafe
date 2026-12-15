import { useEffect, useState } from 'react';

/** False until the first frame after the page shows, then true: the bars start at 0 and grow to their size (the old page set them on the next frame) */
export function useDrawn(): boolean {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setDrawn(true);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);
  return drawn;
}
