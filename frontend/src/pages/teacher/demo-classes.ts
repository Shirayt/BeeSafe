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
