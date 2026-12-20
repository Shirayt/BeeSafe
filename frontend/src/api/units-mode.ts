/**
 * Which units the app plays: the live ones (version 4, with their stages beside them), or the version 5 demo (docs/phone-catalog.md,
 * step 9d), where a unit is one whole version 5 document and every unit plays the same four pages.
 *
 * It is decided when the app is built (`vite build --mode v5demo`, or `npm run dev:v5`) and must match how the server was
 * started (UNITS_V5_DEMO). It is one mode for the whole app: nothing in a unit chooses it. At the cutover the demo's way is
 * the only way and this goes.
 */
export const unitsV5Demo = (): boolean => import.meta.env.VITE_UNITS_V5_DEMO === '1';
