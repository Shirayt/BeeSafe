/**
 * The class's topics, as the model finds them in the same call that writes QueenB's reply (docs/class-topic-alerts.md).
 * When the class topics are on and a student writes, her instructions ask for one last line, `TOPICS: bullying` or
 * `TOPICS: none` (TOPIC_INSTRUCTIONS). The service takes that line out before anything else reads the reply, so the
 * child never sees it, and keeps only the topic names: never the message, never the reply.
 *
 * A reply without the line is a reply with no topic: the reply itself is never refused for it.
 */
import { CLASS_TOPICS, type ClassTopic } from '@beesafe/shared';

/** What the model is asked, added to QueenB's instructions only when a student's topics are counted */
export const TOPIC_INSTRUCTIONS = [
  'After your reply, add one last line, exactly in this form, in English: TOPICS: followed by the topics below that the student’s message shows are really happening in their own life or around them (to them, a friend or their class), separated by commas; or TOPICS: none. This line is removed before the student sees it, so never mention it.',
  '- bullying: someone hurts, mocks, insults, threatens, excludes or boycotts them or a classmate, online or at school.',
  '- strangers: someone they do not know, or know only online, contacts them, asks for their details or photos, offers gifts, or wants to meet.',
  '- sharing: something private about them was shared or forwarded, or they are pressured to share photos, passwords or personal details.',
  '- selfImage: they feel bad about how they look, about likes or followers, or compare themselves to others online.',
  'A question about a topic (what it means, what to do in general), the lesson, the game or its characters’ story is TOPICS: none. When unsure, TOPICS: none.',
].join('\n');

/** The output tokens the line may take, on top of the reply's own budget */
export const TOPIC_LINE_TOKENS = 20;

/** `TOPICS:` and what follows it on its line, wherever the model put it */
const LINE = /(?:^|\s)TOPICS\s*:([^\n]*)/giu;

/**
 * The reply without the topics line, and the topics it named: only names from CLASS_TOPICS, each once, in their
 * order. Anything else on the line (none, a word of the student's, an unknown topic) is dropped
 */
export function splitTopicLine(reply: string): { text: string; topics: ClassTopic[] } {
  const named = new Set<string>();
  const text = reply
    .replace(LINE, (_line, names: string) => {
      for (const name of names.split(/[\s,;.]+/u)) if (name) named.add(name);
      return '';
    })
    .trim();
  /* Matched as the list spells them, and as a model may capitalize them (SelfImage, Bullying) */
  const lower = new Set([...named].map((name) => name.toLowerCase()));
  return { text, topics: CLASS_TOPICS.filter((topic) => lower.has(topic.toLowerCase())) };
}
