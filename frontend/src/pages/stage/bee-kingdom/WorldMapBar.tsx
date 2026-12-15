import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useArrows } from '../../../i18n/arrows.ts';
import { WORLD_COUNT, type WorldIndex } from './worlds.ts';

export interface WorldMapBarProps {
  chosen: WorldIndex;
  /** The chosen world's name */
  name: string;
  open: boolean;
  onChoose: (world: WorldIndex) => void;
  onPlay: () => void;
}

/** The bar under the world map, as toMap() and setSel() made it: the world chosen, the way to the others, and play */
export function WorldMapBar({ chosen, name, open, onChoose, onPlay }: WorldMapBarProps) {
  const { t } = useTranslation();
  const arrows = useArrows();
  const playRef = useRef<HTMLButtonElement>(null);
  /* The map opens with "play" in focus, as it did */
  useEffect(() => {
    playRef.current?.focus();
  }, []);
  const choose = (world: number) => {
    onChoose(Math.max(0, Math.min(WORLD_COUNT - 1, world)) as WorldIndex);
  };
  return (
    <div className="mapbar">
      <button
        type="button"
        className="mnav"
        id="mprev"
        aria-label={t('beeKingdom.map.previous')}
        onClick={() => {
          choose(chosen - 1);
        }}
      >
        {arrows.backTriangle}
      </button>
      <span className="mtx">
        <b id="mname">{t('beeKingdom.map.world', { n: chosen + 1, name })}</b>
        <small id="mnote">{open ? '' : t('beeKingdom.map.afterPrevious')}</small>
      </span>
      <button
        type="button"
        className="mnav"
        id="mnext"
        aria-label={t('beeKingdom.map.next')}
        onClick={() => {
          choose(chosen + 1);
        }}
      >
        {arrows.nextTriangle}
      </button>
      <button ref={playRef} type="button" className="btn" id="play" disabled={!open} onClick={onPlay}>
        {t('beeKingdom.map.play')}
      </button>
    </div>
  );
}
