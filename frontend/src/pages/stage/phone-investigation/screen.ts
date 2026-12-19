import type { CaseAppId } from '../../../content/types.ts';
import type { PhoneScreen } from '../phone-kit/collect-context.ts';

/** What Noa's phone shows: the home screen or one of its apps */
export type Screen = PhoneScreen<CaseAppId>;
