/**
 * What a teacher chose on this device: the language of the teacher pages and the class she last opened. Kept in the
 * browser per teacher, so teachers who share a computer keep their own. A preference of the device, not data: when
 * storage is blocked, nothing is kept and the pages work the same
 */
const LANG = 'sqTeacherLang:';
const LAST_CLASS = 'sqTeacherClass:';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function keep(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Not kept: the choice lasts as long as the page */
  }
}

export const readTeacherLang = (playerId: string) => read(LANG + playerId);
export const keepTeacherLang = (playerId: string, lang: string) => {
  keep(LANG + playerId, lang);
};
export const readLastClass = (playerId: string) => read(LAST_CLASS + playerId);
export const keepLastClass = (playerId: string, classId: string) => {
  keep(LAST_CLASS + playerId, classId);
};

/** The class to open: the last one, while it is still hers, else the first; null when she has none */
export const pickClass = <T extends { id: string }>(classes: readonly T[], lastId: string | null): T | null =>
  classes.find(({ id }) => id === lastId) ?? classes[0] ?? null;
