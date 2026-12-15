/* The games the new frontend can play: game id → component and title. A unit (shared/unit.ts) says which
   games it has and in what order; this file only says how to draw each one. Each game loads on its own
   (lazy), so a page brings only the libraries of the game it shows. */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameProps } from '../../../shared/game.ts';
import type { GameInputs } from '../../../shared/unit.ts';

type Registry = {
  [Id in keyof GameInputs]: {
    Component: LazyExoticComponent<ComponentType<GameProps<GameInputs[Id]>>>;
    /* The title in the header, a key in locales */
    titleKey: string;
  };
};

export const GAMES: Registry = {
  'time-machine': {
    Component: lazy(() => import('./time-machine/TimeMachine')),
    titleKey: 'stage3.pageTitle',
  },
};

export const isPlayable = (gameId: string): gameId is keyof GameInputs => gameId in GAMES;
