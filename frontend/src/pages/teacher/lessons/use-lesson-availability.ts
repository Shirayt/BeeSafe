import { useQuery } from '@tanstack/react-query';
import { lessonAvailabilityQuery, lessonLang } from '../../../api/class-lessons.ts';
import { useContentLang } from '../../../i18n/content-lang.ts';

/**
 * Where the "prepare a lesson" links lead from: the address of the new lesson page about a unit, or `null` when no
 * lesson can be made about it, also while that is not known. One request for each class, shared by all who ask
 */
export function useNewLessonLink(classId: string) {
  const lang = lessonLang(useContentLang());
  const units = useQuery(lessonAvailabilityQuery(classId, lang)).data?.units;
  return (unitId: string, stage?: number): string | null => {
    if (!units?.some((unit) => unit.unitId === unitId)) return null;
    const query = new URLSearchParams({ unitId, ...(stage && { stage: String(stage) }) });
    return `/teacher/classes/${encodeURIComponent(classId)}/lessons/new?${query.toString()}`;
  };
}
