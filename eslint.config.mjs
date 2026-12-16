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

const BROWSER_STORAGE = ['localStorage', 'sessionStorage'];
const USE_THE_API = 'Save through the API (frontend/src/api/), not in the browser.';

export default defineConfig([
  // Generated files are type-checked, not linted: their style is the generator's
  globalIgnores([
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
    // What the player does is saved through the API. Only the language and the player's ID are kept in the browser
    // (the ID until there is login)
    files: ['frontend/src/**/*.{ts,tsx}'],
    ignores: [
      'frontend/src/i18n/choose-lang.ts',
      'frontend/src/api/player-id.ts',
      'frontend/src/**/*.test.{ts,tsx}',
      'frontend/src/test/**',
    ],
    rules: {
      'no-restricted-globals': ['error', ...BROWSER_STORAGE.map((name) => ({ name, message: USE_THE_API }))],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis'].flatMap((object) =>
          BROWSER_STORAGE.map((property) => ({ object, property, message: USE_THE_API })),
        ),
      ],
    },
  },
  {
    // Config files and tests run in Node
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
]);
