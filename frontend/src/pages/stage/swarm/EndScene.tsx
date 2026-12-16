import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../kit/reduced-motion.ts';
import { drawEndScene, type SpriteFrames } from './swarm-draw.ts';

const MAX_PIXEL_RATIO = 2.5;

export interface EndSceneProps {
  bees: number;
  happyFriend: SpriteFrames;
  label: string;
}

/** The small scene at the end: the happy friend, and her bees going round her, drawn on every frame */
export function EndScene({ bees, happyFriend, label }: EndSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    const loop = (ms: number) => {
      const size = canvas.clientWidth;
      const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1);
      const pixels = Math.round(size * ratio);
      if (pixels) {
        if (canvas.width !== pixels || canvas.height !== pixels) {
          canvas.width = pixels;
          canvas.height = pixels;
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawEndScene(ctx, size, bees, happyFriend, ms / 1000, prefersReducedMotion());
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [bees, happyFriend]);
  return <canvas ref={canvasRef} id="endScene" role="img" aria-label={label} />;
}
