/**
 * Every query key in one place, from the general to the specific, so a change can refresh what it touches:
 * invalidating ['me'] refreshes the player, the scores and the stage state together.
 */
export const queryKeys = {
  session: ['session'] as const,
  teacherClasses: ['teacherClasses'] as const,
  classProgress: (classId: string) => ['classProgress', classId] as const,
  units: {
    all: ['units'] as const,
    lists: ['units', 'list'] as const,
    list: (lang: string) => ['units', 'list', lang] as const,
    detail: (unitId: string) => ['units', 'detail', unitId] as const,
    /* null: the default unit */
    current: (currentUnitId: string | null) => ['units', 'current', currentUnitId] as const,
  },
  me: {
    all: ['me'] as const,
    player: ['me', 'player'] as const,
    scores: ['me', 'scores'] as const,
    unit: (unitId: string) => ['me', 'units', unitId] as const,
    stageState: (unitId: string, key: string) => ['me', 'units', unitId, 'state', key] as const,
  },
  feed: {
    all: ['feed'] as const,
  },
};
