// ESLint rule: no Hebrew text written in the code, JSX included. Text the user sees comes from the locales and is
// read with t('key') (frontend/) or I18n.t('key') (legacy/); learning content goes in the content files, which the
// rule does not check. Comments are not checked.
// For text that is not shown to users (developer documentation), turn the rule off for those lines with
// a reason: /* eslint-disable beesafe/no-hardcoded-text -- why */
const HEBREW = /[\u0590-\u05FF]/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow Hebrew text in code and JSX; use t() with a key in the locales' },
    messages: {
      hardcoded: 'Text "{{text}}" is written in the code. Add it to the locales and use t().',
    },
    schema: [],
  },
  create(context) {
    const report = (node, text) =>
      context.report({ node, messageId: 'hardcoded', data: { text: text.trim().slice(0, 40) } });
    return {
      // Strings, also as JSX attributes: title="..."
      Literal(node) {
        if (typeof node.value === 'string' && HEBREW.test(node.value)) report(node, node.value);
      },
      TemplateElement(node) {
        if (HEBREW.test(node.value.cooked ?? node.value.raw)) report(node, node.value.raw);
      },
      // Text between JSX tags: <p>...</p>
      JSXText(node) {
        if (HEBREW.test(node.value)) report(node, node.value);
      },
    };
  },
};
