import type { FeedTag } from '@beesafe/shared';

/**
 * The demo teacher's classes, until there is login and a link between teachers and students. The teacher pages
 * show these (the unit creation page assigns to them, the dashboard lists them). `nameKey` is the class's name
 * in the interface texts
 */
export const DEMO_CLASSES = [
  { id: 'c2', nameKey: 'teacher.demoClasses.c2', students: 29 },
  { id: 'c3', nameKey: 'teacher.demoClasses.c3', students: 31 },
  { id: 'c4', nameKey: 'teacher.demoClasses.c4', students: 27 },
] as const;

export type DemoClass = (typeof DEMO_CLASSES)[number];

/**
 * The first demo class on the educator feed page: the topic its students find hardest (a tag of the feed's posts,
 * FEED_TAGS) and the share of them that spot it
 */
export const MY_CLASS: { tag: FeedTag; correctPercent: number } = {
  tag: 'impersonation',
  correctPercent: 31,
};
