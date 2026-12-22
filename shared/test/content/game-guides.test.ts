import { expect, test } from 'vitest';
import { GAME_GUIDES, gameGuidesFor, type GameGuides } from '../../src/content/game-guides.ts';
import { STAGES } from '../../src/stages.ts';
import { FIELD_VISIBILITY } from '../../src/unit/visibility.ts';

const LANGS = Object.keys(GAME_GUIDES) as (keyof typeof GAME_GUIDES)[];

/** The shape of a value: its keys and the lengths of its lists, with every text as '' */
const shape = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(shape)
    : typeof value === 'object' && value !== null
      ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]))
      : typeof value === 'string'
        ? ''
        : value;

/** Every text in a value, with where it is */
function texts(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => texts(item, path ? `${path}.${key}` : key));
}

test('Hebrew and Arabic have the same guides: the same parts, lists of the same length, no empty text', () => {
  expect(LANGS).toEqual(['he', 'ar']);
  for (const lang of LANGS) {
    expect(shape(GAME_GUIDES[lang]), lang).toEqual(shape(GAME_GUIDES.he));
    for (const [path, text] of texts(GAME_GUIDES[lang])) expect(text.trim(), `${lang} ${path}`).not.toBe('');
  }
});

test('a guide for every stage and every game, and hints for every stage', () => {
  for (const lang of LANGS) {
    const guides: GameGuides = GAME_GUIDES[lang];
    expect(guides.stages).toHaveLength(STAGES.length);
    expect(Object.keys(guides.games).sort()).toEqual(STAGES.map(({ gameId }) => gameId).sort());
    for (const { n } of STAGES) {
      expect(guides.hints[n].length, lang).toBeGreaterThan(0);
    }
  }
});

test('a translation keeps every {placeholder} of the Hebrew text, where the game puts a name', () => {
  const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  const hebrew = new Map(texts(GAME_GUIDES.he));
  for (const lang of LANGS)
    for (const [path, text] of texts(GAME_GUIDES[lang]))
      expect(placeholders(text), `${lang} ${path}`).toEqual(placeholders(hebrew.get(path) ?? ''));
  expect(GAME_GUIDES.ar.games.swarm.howToPlay[0].text).toContain('{friend}');
});

test('the guides in a language, or whole in Hebrew when there are none in it', () => {
  expect(gameGuidesFor('ar')).toBe(GAME_GUIDES.ar);
  expect(gameGuidesFor('he')).toBe(GAME_GUIDES.he);
  expect(gameGuidesFor('en')).toBe(GAME_GUIDES.he);
  expect(gameGuidesFor('toString')).toBe(GAME_GUIDES.he);
});

test('what gives a game away is never visible: the red flag, the sign, why, and where a clue hides', () => {
  expect(FIELD_VISIBILITY.sort['messages[].flag']).toBe('answer');
  expect(FIELD_VISIBILITY.sort['messages[].sign']).toBe('answer');
  expect(FIELD_VISIBILITY.evidence['items[].clue']).toBe('answer');
  for (const { gameId } of STAGES)
    for (const [path, visibility] of Object.entries(FIELD_VISIBILITY[gameId]))
      if (path.endsWith('.why')) expect(visibility, `${gameId} ${path}`).toBe('answer');
});
