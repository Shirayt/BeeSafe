import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { BeeSafeLogo } from './BeeSafeLogo.tsx';
import { HeaderAccountLink } from './HeaderAccountLink.tsx';

/**
 * The top bar of the teacher pages: the logo, the three pages, and the way back to the student side. Until there
 * is login, the person on the right is the demo teacher. There are two looks: the unit creation page's,
 * and the other two's, which show her school under her name (`school`) and do not style the student link as a tab
 */
export function TeacherHeader({ school = false }: { school?: boolean }) {
  const { t } = useTranslation();
  return (
    <header className="top teacher-header">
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
        <Link className={school ? 'switch' : 'tab switch'} to="/">
          {t('teacher.studentView')}
        </Link>
        <span className="av">{t('teacher.demoUser.initials')}</span>
        {school ? (
          <span>
            <b>{t('teacher.demoUser.name')}</b>
            <br />
            <span className="sub">{t('teacher.demoUser.school')}</span>
          </span>
        ) : (
          <b>{t('teacher.demoUser.name')}</b>
        )}
        <HeaderAccountLink />
      </div>
    </header>
  );
}
