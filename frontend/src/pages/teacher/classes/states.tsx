import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../components/Button.tsx';
import { Card } from '../../../components/Card.tsx';
import { SectionTitle } from '../../../components/Heading.tsx';

/** In place of the page's content, when there is nothing to show yet */
export function Message({ title, role, children }: { title: string; role?: 'alert'; children: ReactNode }) {
  return (
    <Card className="tw:mx-auto tw:mt-6 tw:flex tw:max-w-xl tw:flex-col tw:items-start tw:gap-3">
      <SectionTitle as="h1" {...(role && { role })}>
        {title}
      </SectionTitle>
      {children}
    </Card>
  );
}

/** While something loads; `message` says what, the classes when not given */
export function Loading({ message }: { message?: string }) {
  const { t } = useTranslation();
  return (
    <p role="status" className="tw:mt-6 tw:text-soft">
      {message ?? t('classAssignments.loading')}
    </p>
  );
}

export function LoadError({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="tw:mt-6 tw:flex tw:flex-col tw:items-start tw:gap-3">
      <p className="tw:m-0">{message}</p>
      <Button variant="secondary" disabled={retrying} onClick={onRetry}>
        {t('classAssignments.retry')}
      </Button>
    </div>
  );
}

/** A class that is not hers or does not exist: the server does not say which */
export function ClassNotFound() {
  const { t } = useTranslation();
  return (
    <Message title={t('teacherHome.notFound.title')}>
      <p className="tw:m-0">{t('teacherHome.notFound.text')}</p>
      <Button to="/teacher/dashboard">{t('teacherHome.notFound.home')}</Button>
    </Message>
  );
}

export function NoClasses() {
  const { t } = useTranslation();
  return (
    <Message title={t('teacherHome.noClasses.title')}>
      <p className="tw:m-0">{t('teacherHome.noClasses.text')}</p>
    </Message>
  );
}
