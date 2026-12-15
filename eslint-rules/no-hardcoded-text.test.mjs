// Run with: node --test "eslint-rules/*.test.mjs" (part of npm test)
import { RuleTester } from 'eslint';
import { test } from 'node:test';
import tseslint from 'typescript-eslint';
import rule from './no-hardcoded-text.mjs';

const tester = new RuleTester({
  languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

test('no-hardcoded-text', () => {
  tester.run('no-hardcoded-text', rule, {
    valid: [
      "t('map.reset')",
      '<p>{t("map.reset")}</p>',
      '<p className="box">BeeSafe ✿</p>',
      '// שלום (a comment)\nconst a = 1;',
    ],
    invalid: [
      { code: "const text = 'שלום';", errors: [{ messageId: 'hardcoded' }] },
      { code: 'const text = `שלום ${name}`;', errors: [{ messageId: 'hardcoded' }] },
      { code: '<p>שלום</p>', errors: [{ messageId: 'hardcoded' }] },
      { code: '<img alt="תמונה" />', errors: [{ messageId: 'hardcoded' }] },
    ],
  });
});
