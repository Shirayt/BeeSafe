import { isRichUnit, type StoredUnit } from '@beesafe/shared';
import type { MemoryText } from '../../content/types.ts';

/** The skills the certificate names: the rich unit's from the content, a unit in the template its own, or the shared ones */
export function certificateSkills(unit: StoredUnit, content: MemoryText): readonly string[] {
  if (isRichUnit(unit)) return content.skills;
  return unit.s5.skills ?? content.otherUnits.skills;
}
