import { Application, extend, useApplication, useTick } from '@pixi/react';
import { Container } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';
import { HEIGHT, WIDTH, drawScreen, type Animated } from './draw';
import { loadFonts } from './fonts';
import type { ScreenView } from '../view';

extend({ Container });

/* The screen of the time machine: a Pixi canvas that draws the view it gets */
export function Screen({ view, label }: { view: ScreenView; label: string }) {
  return (
    <div className="screen" role="img" aria-label={label}>
      <Application width={WIDTH} height={HEIGHT} background={0x2a2148} antialias resolution={2} autoDensity>
        <Scene view={view} />
      </Application>
    </div>
  );
}

function Scene({ view }: { view: ScreenView }) {
  const root = useRef<Container>(null);
  const animated = useRef<Animated | null>(null);
  const shownAt = useRef(0);
  const { app } = useApplication();
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    void loadFonts().then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    if (!root.current || !fontsReady) return;
    animated.current = drawScreen(root.current, view);
    shownAt.current = performance.now();
  }, [view, app, fontsReady]);

  useTick(() => {
    const a = animated.current;
    if (!a) return;
    const now = performance.now();
    const since = now - shownAt.current;
    for (const glow of a.live) glow.alpha = 0.35 + 0.35 * Math.sin(now / 160);
    if (a.stamp) a.stamp.scale.set(Math.min(1, 0.4 + since / 220));
    if (a.dayCard) a.dayCard.alpha = Math.min(1, since / 250);
    if (a.stripes) a.stripes.y = (now / 6) % 28;
  });

  return <pixiContainer ref={root} />;
}
