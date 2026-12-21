/* TEMPORARY. The ids the board gave Noa's items before step 4 of docs/phone-catalog.md, made from the place of each item
   in the story. Boards saved with them are migrated at the cutover (saved-board-ids.json maps each to the id of the
   item in the v5 case). The converter uses this to build that map; it goes with the legacy snapshots */
import type { CaseProfileId } from './types.ts';

export const itemId = {
  threadRow: (thread: string) => `msgs/list/${thread}`,
  message: (thread: string, day: number, message: number) =>
    `msgs/${thread}/${String(day)}/${String(message)}`,
  /** The message not sent, in the box for writing under a chat */
  draft: (thread: string) => `msgs/${thread}/draft`,
  myProfile: () => 'pixo/me',
  profileLink: (profile: CaseProfileId) => `pixo/link/${profile}`,
  /** A notification behind the bell in Pixo */
  pixoNotification: (index: number) => `pixo/notifications/${String(index)}`,
  profile: (profile: CaseProfileId, part: 'photo' | 'account' | 'about' | 'posts') =>
    `pixo/${profile}/${part}`,
  instagram: (part: 'account') => `instagram/${part}`,
  instagramPost: (index: number) => `instagram/post/${String(index)}`,
  /** An email's row in the inbox */
  mailRow: (index: number) => `mail/list/${String(index)}`,
  /** An email opened */
  mail: (index: number) => `mail/${String(index)}`,
  /** A call in the call history (its place in the story's calls) */
  call: (index: number) => `calls/${String(index)}`,
  /** A photo in the gallery's grid */
  shot: (photo: number) => `gallery/${String(photo)}`,
  /** A photo opened, and its details */
  photo: (photo: number, part: 'picture' | 'details') => `gallery/${String(photo)}/${part}`,
  searchResult: (result: 'match' | 'noMatch') => `search/${result}`,
  noteRow: (note: string) => `notes/list/${note}`,
  noteEntry: (note: string, entry: number) => `notes/${note}/${String(entry)}`,
  search: (index: number) => `web/${String(index)}`,
  screenTime: (part: 'average' | 'chart' | 'mostUsed') => `time/${part}`,
  setting: (section: number, row: number) => `settings/${String(section)}/${String(row)}`,
};
