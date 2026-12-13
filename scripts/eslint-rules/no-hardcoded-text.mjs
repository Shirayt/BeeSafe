// ESLint rule: no Hebrew text written in the code. Text the user sees goes in locales/he.js and is read with
// I18n.t('key'); learning content goes in js/content. Comments are not checked.
// For text that is not shown to users (developer documentation), turn the rule off for those lines with
// a reason: /* eslint-disable beesafe/no-hardcoded-text -- why */
const HEBREW = /[\u0590-\u05FF]/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow Hebrew text in code; use I18n.t() with a key in locales/he.js' },
    messages: {
      hardcoded: 'Text "{{text}}" is written in the code. Add it to locales/he.js and use I18n.t().',
    },
    schema: [],
  },
  create(context) {
    const report = (node, text) =>
      context.report({ node, messageId: 'hardcoded', data: { text: text.trim().slice(0, 40) } });
    return {
      Literal(node) {
        if (typeof node.value === 'string' && HEBREW.test(node.value)) report(node, node.value);
      },
      TemplateElement(node) {
        if (HEBREW.test(node.value.cooked ?? node.value.raw)) report(node, node.value.raw);
      },
    };
  },
};
