import type { UnitV5 } from '@beesafe/shared';
import type { CertificateText } from '../../content/types.ts';

/** The skills the certificate names: the unit's own, or the general ones when it has none */
export const certificateSkills = (
  unit: Pick<UnitV5, 'skills'>,
  content: CertificateText,
): readonly string[] => unit.skills ?? content.skills;
