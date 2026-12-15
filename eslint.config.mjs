import eslintReact from '@eslint-react/eslint-plugin';
import js from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import noHardcodedText from './eslint-rules/no-hardcoded-text.mjs';

/* The project's own rules */
const beesafe = { rules: { 'no-hardcoded-text': noHardcodedText } };

export default defineConfig([
  // Generated files are type-checked, not linted: their style is the generator's
  globalIgnores([
    'legacy/assets/vendor/',
    '**/dist/',
    '**/coverage/',
    '**/*.generated.ts',
    'e2e/test-results/',
    'e2e/playwright-report/',
  ]),
  {
    // TypeScript in shared/, backend/ and frontend/: typescript-eslint's strictest rules, with type information
    // from each package's tsconfig.json (projectService finds the nearest one)
    files: ['**/*.ts', '**/*.tsx'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      // `const { id: _id, ...rest } = unit` is how to copy an object without some of its fields
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      // One declaration per statement, so each can be read, moved and deleted on its own line
      'one-var': ['error', 'never'],
    },
  },
  {
    // The React app: React's rules (with the React Compiler's checks of hooks), accessibility, and TanStack Query's
    files: ['frontend/src/**/*.{ts,tsx}'],
    extends: [
      eslintReact.configs['strict-type-checked'],
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      jsxA11y.configs.recommended,
      pluginQuery.configs['flat/recommended'],
    ],
    languageOptions: { globals: globals.browser },
    rules: {
      // A loader says "not found" by throwing React Router's data(null, { status: 404 }), as its docs do
      '@typescript-eslint/only-throw-error': [
        'error',
        { allow: [{ from: 'package', package: 'react-router', name: 'DataWithResponseInit' }] },
      ],
    },
  },
  {
    // Text the user sees comes from the locales (frontend/src/i18n). Content files are text; tests check text
    files: ['frontend/src/**/*.{ts,tsx}'],
    ignores: ['frontend/src/content/**', 'frontend/src/**/*.test.{ts,tsx}', 'frontend/src/test/**'],
    plugins: { beesafe },
    rules: { 'beesafe/no-hardcoded-text': 'error' },
  },
  {
    // Config files and tests run in Node
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['legacy/js/**/*.js', 'legacy/locales/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      // Classic scripts, not ES modules: modules do not load when index.html is opened from disk
      sourceType: 'script',
      globals: {
        ...globals.browser,
        // Set on window by legacy/assets/vendor, legacy/locales and legacy/js/shared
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
    files: ['legacy/js/pages/**/*.js', 'legacy/js/shared/**/*.js'],
    rules: { strict: ['error', 'function'] },
  },
  {
    // Text the user sees comes from legacy/locales/ (see legacy/js/shared/i18n.js); content files and locales are text
    files: ['legacy/js/pages/**/*.js', 'legacy/js/shared/**/*.js'],
    plugins: { beesafe },
    rules: { 'beesafe/no-hardcoded-text': 'error' },
  },
]);
