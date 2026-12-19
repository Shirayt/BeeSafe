import { isRecord, type UnitV5 } from '@beesafe/shared';

// The server validates the full document. Check the build mode and required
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
  if (!hasV5Stages(unit))
    throw new Error(
      `The unit "${unit.id}" is not a version 5 unit: the app was built for the version 5 demo, so the server must be started with UNITS_V5_DEMO`,
    );
  return { phoneCase: unit.s1, beeKingdom: unit.s2, timeMachine: unit.s3, swarm: unit.s4 };
}
