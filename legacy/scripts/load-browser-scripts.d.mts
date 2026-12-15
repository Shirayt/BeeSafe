// Types for load-browser-scripts.mjs, for the TypeScript tests in shared/ that compare with the old site
// (shared/test/legacy-parity.test.ts). Deleted with legacy/.

/** Runs the site's classic scripts in a fake window and returns it, with whatever the scripts set on it */
export function loadBrowserScripts(
  files: string[],
  globals?: Record<string, unknown>,
): Record<string, unknown>;

/** A value made inside the fake window, copied into Node's own objects */
export function plain<T>(value: T): T;

export const I18N_SCRIPTS: string[];

export function browserGlobals(options?: {
  search?: string;
  languages?: string[];
  saved?: Record<string, string>;
}): Record<string, unknown>;
