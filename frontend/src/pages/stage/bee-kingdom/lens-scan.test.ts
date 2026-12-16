import { describe, expect, test } from 'vitest';
import { beeKingdom } from '../../../content/he/bee-kingdom.ts';
import type { KingdomMessage } from '../../../content/types.ts';
import { scanMessage, scanText } from './lens-scan.ts';

const message = (fields: Partial<KingdomMessage>): KingdomMessage => ({
  from: 'מישהו',
  text: '',
  flag: true,
  why: 'כי',
  ...fields,
});
const lens = { warningSigns: beeKingdom.warningSigns, impersonationSign: beeKingdom.impersonationSign };
const marked = (parts: { text: string; marked: boolean }[]) =>
  parts.filter((p) => p.marked).map((p) => p.text);

describe('the text in parts', () => {
  test('marks every match, keeps the rest, and names each sign once', () => {
    const scan = scanText('סוד ועוד סוד', [{ sign: 'סודיות', pattern: /סוד/ }]);
    expect(scan.parts).toEqual([
      { text: 'סוד', marked: true },
      { text: ' ועוד ', marked: false },
      { text: 'סוד', marked: true },
    ]);
    expect(scan.signs).toEqual(['סודיות']);
  });

  test('of matches that overlap, the first wins', () => {
    const scan = scanText('abcdef', [
      { sign: 'second', pattern: /cde/ },
      { sign: 'first', pattern: /abcd/ },
    ]);
    expect(marked(scan.parts)).toEqual(['abcd']);
    expect(scan.signs).toEqual(['first']);
  });

  test('a text with nothing found is one part, and no signs', () => {
    expect(scanText('שלום', [])).toEqual({ parts: [{ text: 'שלום', marked: false }], signs: [] });
    expect(scanText('', [])).toEqual({ parts: [{ text: '', marked: false }], signs: [] });
  });
});

describe('the content’s messages', () => {
  test('are scanned for the warning signs', () => {
    const scan = scanMessage(message({ text: 'שיהיה סוד בינינו, טוב?' }), { ...lens, ownMessages: false });
    expect(marked(scan.parts)).toEqual(['סוד', 'בינינו']);
    expect(scan.signs).toEqual(['בקשת סודיות']);
  });

  test('a red flag that pretends to be someone else shows it first; a safe one that does not pretend, nothing', () => {
    const pretending = message({ text: 'שלחי לי את הקוד', realSender: 'חשבון חדש' });
    expect(scanMessage(pretending, { ...lens, ownMessages: false }).signs).toEqual([
      'התחזות',
      'בקשת קוד או סיסמה',
    ]);
    const real = message({ text: 'האימון מחר', flag: false, realSender: 'המאמנת' });
    expect(scanMessage(real, { ...lens, ownMessages: false }).signs).toEqual([]);
  });
});

describe('a unit’s own messages', () => {
  test('show their own sign and mark their own words, even with symbols in them', () => {
    const own = message({ text: 'תשלחי (עכשיו) תמונה', sign: 'לחץ', words: '(עכשיו)' });
    const scan = scanMessage(own, { ...lens, ownMessages: true });
    expect(marked(scan.parts)).toEqual(['(עכשיו)']);
    expect(scan.signs).toEqual(['לחץ']);
  });

  test('are not scanned for the content’s signs, and a safe one shows none', () => {
    const safe = message({ text: 'זה סוד', flag: false, sign: 'לא אמור להופיע', words: 'סוד' });
    expect(scanMessage(safe, { ...lens, ownMessages: true })).toEqual({
      parts: [{ text: 'זה סוד', marked: false }],
      signs: [],
    });
  });

  test('a red flag without a sign or words names nothing', () => {
    expect(scanMessage(message({ text: 'בואי' }), { ...lens, ownMessages: true }).signs).toEqual([]);
  });
});
