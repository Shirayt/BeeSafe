import type { LegacyRepositories } from '../../../legacy/repositories/units.repository.ts';

/** Makes a fresh, empty set of repositories (with the app's ready-made content) for each test */
export type SetUp = () => Promise<LegacyRepositories>;

/** A date-time as ISO 8601, as every repository gives them */
export const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/**
 * The players the contracts save for. Player IDs are UUIDs, as in the database. A setUp on a
 * database creates them first, since a score or a unit points to its player there, and the services always
 * create the player before they save anything of hers
 */
export const PLAYER_1 = '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0e01';
export const PLAYER_2 = '0b1f6a1e-5c3d-4e2a-9f10-6a7b8c9d0e02';
