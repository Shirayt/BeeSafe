import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { BeeSafeLogo } from './BeeSafeLogo.tsx';

/**
 * The top bar of the teacher pages: the logo, the three pages, and the way back to the student side. Until there
 * is login, the person on the right is the demo teacher
 */
export function TeacherHeader() {
  const { t } = useTranslation();
  return (
    <header className="top">
      <div className="logo">
        <BeeSafeLogo />
        BeeSafe <small>{t('teacher.staff')}</small>
      </div>
      {/* NavLink sets aria-current="page" on the link of the page shown */}
      <nav className="tabs" aria-label={t('teacher.nav.label')}>
        <NavLink className="tab" to="/teacher/dashboard">
          {t('teacher.nav.classes')}
        </NavLink>
        <NavLink className="tab" to="/teacher/create-unit">
          {t('teacher.nav.createUnit')}
        </NavLink>
        <NavLink className="tab" to="/teacher/feed">
          {t('teacher.nav.feed')}
        </NavLink>
      </nav>
      <div className="me">
        <Link className="tab switch" to="/">
          {t('teacher.studentView')}
        </Link>
        <span className="av">{t('teacher.demoUser.initials')}</span>
        <b>{t('teacher.demoUser.name')}</b>
      </div>
    </header>
  );
}
