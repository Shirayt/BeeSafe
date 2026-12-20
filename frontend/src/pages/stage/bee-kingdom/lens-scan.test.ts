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
const lens = { impersonationSign: beeKingdom.impersonationSign };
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

describe('a message', () => {
  test('shows its own sign and marks its own words, even with symbols in them', () => {
    const own = message({ text: 'תשלחי (עכשיו) תמונה', sign: 'לחץ', words: '(עכשיו)' });
    const scan = scanMessage(own, lens);
    expect(marked(scan.parts)).toEqual(['(עכשיו)']);
    expect(scan.signs).toEqual(['לחץ']);
  });

  test('marks every phrase of its marks, each with its sign, in the order of the sign and then the marks', () => {
    const several = message({
      text: 'שיהיה סוד בינינו, ושלחי לי את הסיסמה',
      sign: 'בקשת סודיות',
      words: 'סוד בינינו',
      marks: [{ sign: 'בקשת קוד או סיסמה', words: 'הסיסמה' }],
    });
    const scan = scanMessage(several, lens);
    expect(marked(scan.parts)).toEqual(['סוד בינינו', 'הסיסמה']);
    expect(scan.signs).toEqual(['בקשת סודיות', 'בקשת קוד או סיסמה']);
  });

  test('a safe message shows no sign of its own, but can mark phrases (a grey case)', () => {
    const safe = message({ text: 'זה סוד', flag: false, sign: 'לא אמור להופיע', words: 'סוד' });
    expect(scanMessage(safe, lens)).toEqual({ parts: [{ text: 'זה סוד', marked: false }], signs: [] });
    const grey = message({ text: 'הקוד הגיע בנפרד', flag: false, marks: [{ sign: 'קוד', words: 'הקוד' }] });
    const scan = scanMessage(grey, lens);
    expect(marked(scan.parts)).toEqual(['הקוד']);
    expect(scan.signs).toEqual(['קוד']);
  });

  test('is not scanned for anything it does not say: a red flag without a sign or words names nothing', () => {
    expect(scanMessage(message({ text: 'בואי סוד' }), lens)).toEqual({
      parts: [{ text: 'בואי סוד', marked: false }],
      signs: [],
    });
  });

  test('a red flag that pretends to be someone else shows it first; a safe one that does not pretend, nothing', () => {
    const pretending = message({
      text: 'שלחי לי את הקוד',
      sign: 'קוד',
      words: 'הקוד',
      realSender: 'חשבון חדש',
    });
    expect(scanMessage(pretending, lens).signs).toEqual(['התחזות', 'קוד']);
    const real = message({ text: 'האימון מחר', flag: false, realSender: 'המאמנת' });
    expect(scanMessage(real, lens).signs).toEqual([]);
  });

  test('a red flag that only pretends shows the impersonation sign once', () => {
    const only = message({ text: 'בואי', sign: 'התחזות', realSender: 'חשבון חדש' });
    expect(scanMessage(only, lens).signs).toEqual(['התחזות']);
  });
});
