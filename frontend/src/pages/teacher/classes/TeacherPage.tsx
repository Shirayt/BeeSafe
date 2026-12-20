import type { ReactNode } from 'react';
import { TeacherHeader } from '../../../components/TeacherHeader.tsx';
import { usePageStyles } from '../../../hooks/use-page-styles.ts';
import { TEACHER_PAGE } from '../../../styles/sheets.ts';
import light from './light.css?inline';

const SHEETS = [...TEACHER_PAGE, light];

/** The frame of the teacher's class pages: the header and the page's content */
export function TeacherPage({ title, children }: { title: string; children: ReactNode }) {
  usePageStyles(SHEETS);
  return (
    <>
      <title>{title}</title>
      <TeacherHeader />
      <main className="tw:mx-auto tw:w-full tw:max-w-[1280px] tw:px-[clamp(16px,3vw,40px)] tw:pb-12">
        {children}
      </main>
    </>
  );
}
