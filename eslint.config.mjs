import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import noHardcodedText from './scripts/eslint-rules/no-hardcoded-text.mjs';

export default defineConfig([
  // frontend/, backend/ and shared/ are TypeScript, checked by tsc and their own tests (npm run check in each)
  globalIgnores(['assets/vendor/', 'frontend/', 'backend/', 'shared/']),
  {
    // Config files and tests run in Node
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['js/**/*.js', 'locales/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      // Classic scripts, not ES modules: modules do not load when index.html is opened from disk
      sourceType: 'script',
      globals: {
        ...globals.browser,
        // Set on window by assets/vendor, locales and js/shared
        Buddy: 'readonly',
        Content: 'readonly',
        I18n: 'readonly',
        i18next: 'readonly',
        JsonSchema: 'readonly',
        Locales: 'readonly',
        Models3D: 'readonly',
        QB: 'readonly',
        SQU: 'readonly',
        Sound: 'readonly',
        StageProgress: 'readonly',
        THREE: 'readonly',
        UNIT: 'readonly',
        UnitTemplate: 'readonly',
        Utils: 'readonly',
      },
    },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'prefer-const': 'error',
      // A classic script shares one global scope with every other script on the page. Only window.Name = ...
      // adds to it, on purpose (see globals above)
      'no-implicit-globals': 'error',
    },
  },
  {
    // Each page script and shared script runs inside its own function, in strict mode:
    // (() => { 'use strict'; ... })();  A function declared in a bare { } block would become a global
    files: ['js/pages/**/*.js', 'js/shared/**/*.js'],
    rules: { strict: ['error', 'function'] },
  },
  {
    // Text the user sees comes from locales/ (see js/shared/i18n.js); content files and locales are text
    files: ['js/pages/**/*.js', 'js/shared/**/*.js'],
    plugins: { beesafe: { rules: { 'no-hardcoded-text': noHardcodedText } } },
    rules: { 'beesafe/no-hardcoded-text': 'error' },
  },
]);
