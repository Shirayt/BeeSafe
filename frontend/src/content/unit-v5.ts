import { isRecord, type UnitV5 } from '@beesafe/shared';

// The server validates the full document. Check the version and required
// stages here before passing the localized content to the game pages.
type StageDocument = Pick<UnitV5, 'templateVersion' | 's1' | 's2' | 's3' | 's4'> & { id: string };

function hasV5Stages(unit: unknown): unit is StageDocument {
  return (
    isRecord(unit) &&
    typeof unit.id === 'string' &&
    unit.templateVersion === 5 &&
    isRecord(unit.s1) &&
    isRecord(unit.s2) &&
    isRecord(unit.s3) &&
    isRecord(unit.s4)
  );
}

export function stagesOfUnitV5(unit: { id: string }) {
  if (!hasV5Stages(unit)) throw new Error(`The unit "${unit.id}" does not contain all four version 5 stages`);
  return { phoneCase: unit.s1, beeKingdom: unit.s2, timeMachine: unit.s3, swarm: unit.s4 };
}
