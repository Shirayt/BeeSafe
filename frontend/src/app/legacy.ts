/* The interface texts of the current site, read as they are. Modules run in import order,
   so legacy-globals runs first and he.js finds window.Locales. The content no longer comes from here:
   the units are JSON (content/he/units/), served by the backend. */
import './legacy-globals';
import '../../../locales/he.js';

export const locales = window.Locales.he;
