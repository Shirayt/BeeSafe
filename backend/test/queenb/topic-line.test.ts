import { expect, test } from 'vitest';
import { splitTopicLine } from '../../src/queenb/topic-line.ts';

test('takes the last line out, and keeps the topic names it lists', () => {
  expect(splitTopicLine('זה נשמע קשה.\nTOPICS: bullying, sharing')).toEqual({
    text: 'זה נשמע קשה.',
    topics: ['bullying', 'sharing'],
  });
});

test('none, or no line at all, is no topic; the reply is kept as it is', () => {
  expect(splitTopicLine('Hi!\nTOPICS: none')).toEqual({ text: 'Hi!', topics: [] });
  expect(splitTopicLine('Hi!')).toEqual({ text: 'Hi!', topics: [] });
  expect(splitTopicLine('')).toEqual({ text: '', topics: [] });
});

test('only the four topics count, each once, in their own order, however the model capitalized them', () => {
  expect(
    splitTopicLine('ok\nTOPICS: SelfImage; gossip, Bullying, bullying, strangers. password123').topics,
  ).toEqual(['bullying', 'strangers', 'selfImage']);
});

test('found wherever the model put it: mid-line, first, twice, or with odd spacing', () => {
  expect(splitTopicLine('Hi! TOPICS: strangers')).toEqual({ text: 'Hi!', topics: ['strangers'] });
  expect(splitTopicLine('TOPICS: none\nHi!')).toEqual({ text: 'Hi!', topics: [] });
  expect(splitTopicLine('topics :sharing\nHi!\nTOPICS: bullying')).toEqual({
    text: 'Hi!',
    topics: ['bullying', 'sharing'],
  });
});

test('a word that only contains TOPICS is not the line', () => {
  expect(splitTopicLine('MYTOPICS: are fun')).toEqual({ text: 'MYTOPICS: are fun', topics: [] });
});
