/* The texts and the content of the existing site, read as they are. Modules run in import order,
   so legacy-globals runs first and the scripts below find window.Content and window.Locales. */
import './legacy-globals';
import '../../locales/he.js';
import '../../js/content/he/stage-3.js';
import type { Stage3Content } from './stage3/types';

export const locales = window.Locales.he;
export const stage3Content = window.Content.get('stage3') as unknown as Stage3Content;
