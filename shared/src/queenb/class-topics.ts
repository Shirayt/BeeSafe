/**
 * Which class topics (api/class-topics.ts) a student's message to QueenB is about, found on the student's device.
 * Only the topics' names leave it, never the words (docs/class-topic-alerts.md). Deterministic and local, like the
 * safety check (safety.ts): word lists (class-topic-words.ts) over the text as normalize() writes it.
 *
 * A message counts only when it speaks of the child's own life. So these count for nothing:
 * - a question about a topic that tells nothing of the child ("מה זה חרם?"), as isTopicQuestion() decides it;
 * - a message about a part of the game ("בשלב הזה הדמות מקללת"), as the safety check's FRAMING.game words say;
 * - a topic's word with no word of the child near it ("bullying is bad").
 *
 * It decides nothing about the child's safety, and the safety check does not use it: what QueenB answers is decided
 * there, before this runs.
 */
import { CLASS_TOPICS, type ClassTopic } from '../api/class-topics.ts';
import { CLASS_TOPIC_WORDS, FIRST_PERSON } from './class-topic-words.ts';
import { FRAMING } from './safety-rules.ts';
import { comparable, holdsAny, isTopicQuestion, prepared, squashed } from './safety.ts';

/* A Hebrew or Arabic letter that may come before a word: "והחרם", "بالتنمر" */
const PREFIX = '(?:[והבלמשכ]{1,2}|و?ال|و?بال|لل|[وبف])?';
const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** One pattern for a list: any of its phrases, whole words, after an optional prefix */
function anyOf(list: readonly string[]): RegExp {
  const phrases = [...new Set(list.map(squashed))].filter(Boolean).sort((a, b) => b.length - a.length);
  return new RegExp(`(?<= )${PREFIX}(?:${phrases.map(escape).join('|')})(?= )`, 'u');
}

const TOPICS = CLASS_TOPICS.map((topic) => ({
  topic,
  personal: anyOf(CLASS_TOPIC_WORDS[topic].personal),
  words: anyOf(CLASS_TOPIC_WORDS[topic].words),
}));

const SPEAKS_OF_ME: readonly RegExp[] = [
  anyOf(FIRST_PERSON),
  /* A Hebrew verb in the past, first person: "שיתפתי", "פחדתי" */
  /(?<= )\p{Script=Hebrew}{2,}תי(?= )/u,
  /* An Arabic verb with "me": "بيضايقوني", but not "يعني" */
  /(?<= )(?!يعني )\p{Script=Arabic}{2,}ني(?= )/u,
];

const GAME = prepared(FRAMING.game);

/** The topics the message is about, in the order of CLASS_TOPICS; none when it is not about the child's own life */
export function classTopicsOf(text: string): ClassTopic[] {
  if (!text.trim() || isTopicQuestion(text)) return [];
  const words = comparable(text);
  if (holdsAny(words, GAME)) return [];
  const aboutMe = SPEAKS_OF_ME.some((pattern) => pattern.test(words));
  return TOPICS.filter(({ personal, words: topicWords }) =>
    personal.test(words) ? true : aboutMe && topicWords.test(words),
  ).map(({ topic }) => topic);
}
