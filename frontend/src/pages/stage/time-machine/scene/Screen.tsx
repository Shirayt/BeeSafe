import { Application, extend, useApplication, useTick } from '@pixi/react';
import { Container } from 'pixi.js';
/* Pixi builds its shaders with new Function(), which the site's security policy (CSP) forbids. This replaces
   that with code written in advance, so the policy can stay strict */
import 'pixi.js/unsafe-eval';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ARABIC } from '../../../../i18n/languages.ts';
import { prefersReducedMotion } from '../../kit/reduced-motion.ts';
import { HEIGHT, WIDTH, animate, drawScreen, type Animated } from './draw.ts';
import { loadFonts } from './fonts.ts';
import type { ScreenView } from './view.ts';

extend({ Container });

const BACKGROUND = 0x2a2148;
/* As in the other games: a sharper screen only where the display can show it */
const MAX_PIXEL_RATIO = 2;

/** The screen of the time machine: a Pixi canvas that draws the view it gets. `label` is what a screen reader says */
export function Screen({ view, label }: { view: ScreenView; label: string }) {
  return (
    <div className="screen" role="img" aria-label={label}>
      <Application
        width={WIDTH}
        height={HEIGHT}
        background={BACKGROUND}
        antialias
        resolution={Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1)}
        autoDensity
      >
        <Scene view={view} />
      </Application>
    </div>
  );
}

function Scene({ view }: { view: ScreenView }) {
  const rootRef = useRef<Container>(null);
  const animatedRef = useRef<Animated | null>(null);
  const shownAtRef = useRef(0);
  const { app } = useApplication();
  const [fontsReady, setFontsReady] = useState(false);
  const { i18n } = useTranslation();
  const arabic = i18n.resolvedLanguage === ARABIC;

  useEffect(() => {
    void loadFonts(arabic).then(() => {
      setFontsReady(true);
    });
  }, [arabic]);

  /* The whole screen is drawn again for each view: a view changes a few times a second at most */
  useEffect(() => {
    if (!rootRef.current || !fontsReady) return;
    animatedRef.current = drawScreen(rootRef.current, view);
    shownAtRef.current = performance.now();
  }, [view, app, fontsReady]);

  useTick(() => {
    const current = animatedRef.current;
    if (!current) return;
    const now = performance.now();
    animate(current, now, now - shownAtRef.current, prefersReducedMotion());
  });

  return <pixiContainer ref={rootRef} />;
}
