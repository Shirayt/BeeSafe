import type { GameId, Unit } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { recommendedCount } from './create-unit.ts';

/** The colour of a stage's number, by its game */
export const GAME_COLORS: Record<GameId, string> = {
  evidence: '#ECE6FF',
  sort: '#CFF5EE',
  'time-machine': '#CFF5EE',
  swarm: '#FFF3C4',
  memory: '#E7D6FF',
};

/** What the page says about a stage whose content is being written: how much of what the template asks for */
export function useWorkText(): (gameId: GameId) => string {
  const { t } = useTranslation();
  return (gameId) => {
    switch (gameId) {
      case 'evidence':
        return t('createUnit.games.evidence.work', { count: recommendedCount('s1.clues') });
      case 'sort':
        return t('createUnit.games.sort.work', { count: recommendedCount('s2.messages') });
      case 'time-machine':
        return t('createUnit.games.timeMachine.work', {
          warnings: recommendedCount('s3.warnings'),
          tricky: recommendedCount('s3.tricky'),
        });
      case 'swarm':
        return t('createUnit.games.swarm.work', {
          helpful: recommendedCount('s4.helpful'),
          harmful: recommendedCount('s4.harmful'),
        });
      case 'memory':
        return t('createUnit.games.memory.work', { count: recommendedCount('s5.pairs') });
    }
  };
}

/** How much a stage has in the unit, for the title of its section: "5 clues" */
export function useCountText(): (gameId: GameId, unit: Unit) => string {
  const { t } = useTranslation();
  return (gameId, unit) => {
    switch (gameId) {
      case 'evidence':
        return t('createUnit.games.evidence.count', { count: unit.s1.clues.length });
      case 'sort':
        return t('createUnit.games.sort.count', { count: unit.s2.messages.length });
      case 'time-machine':
        return t('createUnit.games.timeMachine.count', { count: unit.s3.warnings.length });
      case 'swarm':
        return t('createUnit.games.swarm.count', {
          count: unit.s4.helpful.length + unit.s4.harmful.length,
        });
      case 'memory':
        return t('createUnit.games.memory.count', { count: unit.s5.pairs.length });
    }
  };
}
