import type { AssignableUnits } from '../../src/services/unit-access.ts';
import type { UnitsRepository } from '../repositories/units.repository.ts';

/** The units of the live app, from its units repository */
export const assignableFromRepository = (units: UnitsRepository): AssignableUnits => ({
  readyUnits: async (teacherId, lang) =>
    (await units.listForPlayer(teacherId, lang))
      .filter(({ createdBy }) => createdBy === null)
      .map(({ unit }) => ({ id: unit.id, title: unit.title })),
  titleOf: async (unitId, lang) => (await units.findById(unitId, lang))?.unit.title ?? null,
  /* The live app assigns ready-made units only */
  isAssignable: async (_teacherId, unitId) => (await units.findById(unitId))?.createdBy === null,
});
