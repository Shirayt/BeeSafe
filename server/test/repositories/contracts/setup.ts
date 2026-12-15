import type { Repositories } from '../../../src/repositories/repositories.ts';

/** Makes a fresh, empty set of repositories (with the app's ready-made content) for each test */
export type SetUp = () => Promise<Repositories>;

/** A date-time as ISO 8601, as every repository gives them */
export const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
