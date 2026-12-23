import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { prefersReducedMotion } from '../kit/reduced-motion.ts';
import { loadCanvasFonts, MAX_PIXEL_RATIO, NO_SPRITES, readPalette } from './arena-setup.ts';
import { Garden } from './Garden.tsx';
import { measureText } from './measure-text.ts';
import { DEMO_VIEW, DEMO_VIEW_TOP, STILL_AT, SwarmDemo, type DemoAction } from './swarm-demo.ts';
import { drawArena, type Palette, type Sprites } from './swarm-draw.ts';
import { MAX_FRAME } from './swarm-game.ts';

export interface HowToPlayProps {
  sprites: Sprites | null;
  dark: boolean;
  /** The width QueenB's picture should have, in device pixels */
  onSpriteWidth: (width: number) => void;
}

/**
 * "How to play?" in the brief: a short demo of the game's two actions that plays over and over, only to watch, and the
 * controls of each. With reduced motion the demo is one still picture
 */
export function HowToPlay({ sprites, dark, onSpriteWidth }: HowToPlayProps) {
  const { t, i18n } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [action, setAction] = useState<DemoAction>('collect');
  const spriteWidth = useEffectEvent(onSpriteWidth);
  /* The loop reads the newest of these on every frame */
  const spritesRef = useRef(sprites);
  const paletteRef = useRef<Palette | null>(null);
  const darkRef = useRef(dark);
  useEffect(() => {
    spritesRef.current = sprites;
  }, [sprites]);
  useEffect(() => {
    darkRef.current = dark;
    paletteRef.current = null;
  }, [dark]);

  const helps = t('swarm.brief.demoHelps');
  const avoid = t('swarm.brief.demoAvoid');
  const dir = i18n.dir();
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let demo: SwarmDemo | null = null;
    let width = 0;
    let frame = 0;
    let last = 0;
    let stopped = false;
    /* The pictures in the still drawing: it is drawn again only when something in it changed */
    let drawnWith: Sprites | null | undefined;
    /* A new width starts the demo again */
    const prepare = () => {
      const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(DEMO_VIEW * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, -DEMO_VIEW_TOP * ratio);
      demo = new SwarmDemo(width, { helps, avoid }, measureText);
      spriteWidth(Math.round(demo.game.fSize * ratio * 1.5));
    };
    const loop = (ms: number) => {
      frame = requestAnimationFrame(loop);
      const still = prefersReducedMotion();
      if (still && canvas.clientWidth === width && paletteRef.current && drawnWith === spritesRef.current)
        return;
      if (canvas.clientWidth && (canvas.clientWidth !== width || !demo || still)) prepare();
      if (!demo) return;
      const now = still ? 0 : ms / 1000;
      if (still) for (let at = 0; at < STILL_AT; at += MAX_FRAME) demo.step(MAX_FRAME);
      else if (last) demo.step(Math.min(MAX_FRAME, now - last));
      last = now;
      paletteRef.current ??= readPalette(darkRef.current);
      drawArena(ctx, demo.game, paletteRef.current, spritesRef.current ?? NO_SPRITES, now, dir);
      drawnWith = spritesRef.current;
      setAction(demo.action);
    };
    void loadCanvasFonts(helps + avoid).then(() => {
      if (!stopped) frame = requestAnimationFrame(loop);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [helps, avoid, dir]);

  return (
    <section className="how" aria-labelledby="howTitle">
      <h3 id="howTitle">{t('swarm.brief.howTitle')}</h3>
      <div className="screen how-demo">
        <Garden open={0} />
        <canvas ref={canvasRef} role="img" aria-label={t('swarm.brief.demo')} style={{ height: DEMO_VIEW }} />
      </div>
      <ul className="how-keys">
        <li data-on={action === 'collect'}>
          <svg viewBox="0 0 56 38" aria-hidden="true">
            <g className="key">
              <rect x="20" y="1" width="16" height="16" rx="4" />
              <rect x="2" y="20" width="16" height="16" rx="4" />
              <rect x="20" y="20" width="16" height="16" rx="4" />
              <rect x="38" y="20" width="16" height="16" rx="4" />
            </g>
            <path className="mark" d="M25 11l3-4 3 4M12 25l-4 3 4 3M25 26l3 4 3-4M44 25l4 3-4 3" />
          </svg>
          <span>
            <b>{t('swarm.brief.move')}</b>
            <span className="with-touch">{t('swarm.brief.moveKeys')}</span>
            <span className="no-touch">{t('swarm.brief.moveKeysPc')}</span>
          </span>
        </li>
        <li data-on={action === 'honey'}>
          <span className="how-honey" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C9 7 5.5 10.5 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10.5 15 7 12 2Z" />
            </svg>
            <kbd>{t('swarm.brief.space')}</kbd>
          </span>
          <span>
            <b>{t('swarm.brief.honey')}</b>
            <span className="with-touch">{t('swarm.brief.honeyKeys')}</span>
            <span className="no-touch">{t('swarm.brief.honeyKeysPc')}</span>
          </span>
        </li>
      </ul>
    </section>
  );
}
