import type { StoredUnit } from '@beesafe/shared';
import type { CertificateText } from '../../content/types.ts';

/** The skills the certificate names: the unit's own, or the general ones when it has none */
export const certificateSkills = (unit: StoredUnit, content: CertificateText): readonly string[] =>
  unit.skills ?? content.skills;
