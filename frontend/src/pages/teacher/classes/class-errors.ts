import { isApiError } from '../../../api/http.ts';

/** True when the server says there is no such class of hers: 404, or 400 for an ID that is not one */
export const isMissingClass = (error: unknown) => isApiError(error, 404) || isApiError(error, 400);
