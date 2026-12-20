import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { teacherClassesQuery } from '../../../api/class-assignments.ts';
import { useContentLang } from '../../../i18n/content-lang.ts';

/** Her classes and the ready-made units. A change of language keeps the old ones until the new ones are here */
export function useTeacherClasses() {
  const lang = useContentLang();
  return useQuery({ ...teacherClassesQuery(lang), placeholderData: keepPreviousData });
}
