import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['assets/vendor/']),
  {
    // Config files and tests run in Node
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['js/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      // Classic scripts, not ES modules: modules do not load when index.html is opened from disk
      sourceType: 'script',
      globals: {
        ...globals.browser,
        // Set on window by assets/vendor and js/shared
        Buddy: 'readonly',
        Content: 'readonly',
        JsonSchema: 'readonly',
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
    },
  },
]);
