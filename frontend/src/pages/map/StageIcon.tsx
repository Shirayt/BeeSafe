import type { GameId } from '@beesafe/shared';
import type { ReactNode } from 'react';

/* The picture of each game on its stage's cell. Decorative: the cell says the stage's name */

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="stage-icon" viewBox="0 0 32 32" aria-hidden="true">
    {children}
  </svg>
);

const DRAWINGS: Record<GameId, ReactNode> = {
  /* A phone under a magnifying glass */
  evidence: (
    <Icon>
      <rect x="5" y="2.5" width="15" height="26" rx="3.5" />
      <path d="M10.5 6h4" />
      <circle cx="20" cy="17" r="6" />
      <path d="M24.5 21.5 29 26" />
    </Icon>
  ),
  /* The crown of the bee's kingdom */
  sort: (
    <Icon>
      <path d="M5 24 3 10l7.5 5.5L16 6l5.5 9.5L29 10l-2 14z" />
      <path d="M6 28.5h20" />
      <circle cx="16" cy="19.5" r="1.2" />
    </Icon>
  ),
  /* A clock that runs back */
  'time-machine': (
    <Icon>
      <circle cx="17" cy="16.5" r="11.5" />
      <path d="M17 9.5v7l4.5 3" />
      <path className="no-fill" d="M2.5 9.5 5.700 14l4.300-3.600" />
    </Icon>
  ),
  /* A jar of honey */
  swarm: (
    <Icon>
      <path d="M8 9h16c3 2.5 4 5 4 9 0 7-3 11-6 11H10c-3 0-6-4-6-11 0-4 1-6.5 4-9z" />
      <rect x="7" y="3" width="18" height="6" rx="2.5" />
      <path d="M16 13.5l4.300 2.5v5L16 23.5 11.700 21v-5z" />
    </Icon>
  ),
};

export const StageIcon = ({ game }: { game: GameId }) => DRAWINGS[game];
