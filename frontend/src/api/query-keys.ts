/**
 * Every query key in one place, from the general to the specific, so a change can refresh what it touches:
 * invalidating ['me'] refreshes the player, the scores and the stage state together.
 */
export const queryKeys = {
  session: ['session'] as const,
  teacherClasses: {
    all: ['teacherClasses'] as const,
    /* The unit titles in them are in `lang` */
    list: (lang: string) => ['teacherClasses', lang] as const,
  },
  classProgress: (classId: string) => ['classProgress', classId] as const,
  lessons: {
    availabilityOf: (classId: string) => ['lessons', classId, 'availability'] as const,
    availability: (classId: string, lang: string) => ['lessons', classId, 'availability', lang] as const,
    list: (classId: string, unitId: string, lang: string) =>
      ['lessons', classId, 'list', unitId, lang] as const,
    one: (classId: string, lessonId: string) => ['lessons', classId, 'one', lessonId] as const,
  },
  units: {
    all: ['units'] as const,
    lists: ['units', 'list'] as const,
    list: (lang: string) => ['units', 'list', lang] as const,
    /* A ready-made unit comes in the language asked for, when it has a translation: one entry per language */
    detail: (unitId: string, lang: string) => ['units', 'detail', unitId, lang] as const,
    /* null: the default unit */
    current: (currentUnitId: string | null, lang: string) =>
      ['units', 'current', currentUnitId, lang] as const,
  },
  me: {
    all: ['me'] as const,
    player: ['me', 'player'] as const,
    scores: ['me', 'scores'] as const,
    unit: (unitId: string) => ['me', 'units', unitId] as const,
    /* The finished stages the map has already shown (pages/map/use-newly-done.ts). Never asked from the API */
    shownStages: (unitId: string) => ['me', 'units', unitId, 'shownStages'] as const,
    stageState: (unitId: string, key: string) => ['me', 'units', unitId, 'state', key] as const,
  },
};
