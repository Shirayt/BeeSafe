/**
 * CSS as prettier formats it, made comparable with the minified CSS the old site kept in strings: without comments
 * and white space, without the last ';' of each rule, with the leading 0 prettier adds taken out, and with the
 * quotes and the letter case prettier changes made the same
 */
export const normalizeCss = (text: string): string =>
  text
    .replaceAll(/\/\*[\s\S]*?\*\//g, '')
    .replaceAll(/\s+/g, '')
    .replaceAll(';}', '}')
    .replaceAll(/(?<![\d.])0\./g, '.')
    .replaceAll('"', "'")
    .toLowerCase();
