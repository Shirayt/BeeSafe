/**
 * Phrases that make QueenB answer as if the child were in danger (the 105 reply), added on top of the old site's list
 * (`queenb.ts` in this folder, `safety`).
 *
 * NOT REVIEWED. These were written by the team, not approved by a professional. The chat must not go to children
 * before Sara and a professional have approved this list and the one in the content file (docs/todo.md). It is
 * in a file of its own so it is easy to review, and to change.
 *
 * A message is matched when it contains one of the phrases (spaces are counted as one), in Hebrew, whatever the
 * language of the page.
 */
export const UNREVIEWED_DANGER_PHRASES: readonly string[] = [
  'אני מפחד',
  'אני מפחדת',
  'אני פוחדת',
  'מרביצים לי',
  'הרביצו לי',
  'פגעו בי',
  'מאיימים עליי',
  'מכים אותי',
];
