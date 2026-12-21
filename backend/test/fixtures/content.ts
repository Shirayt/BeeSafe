import { loadReadyContentV5 } from '../../src/content/ready-content-v5.ts';
import { draftV5 } from './units-v5.ts';

export const content = await loadReadyContentV5();
export const newUnit = (title = 'יחידה חדשה') => draftV5('bully', 'he', title);
