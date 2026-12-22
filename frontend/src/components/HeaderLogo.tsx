import { BeeSafeLogo } from './BeeSafeLogo.tsx';

/** The bee and the name at the start of a header: the student pages' (StudentHeader) and the teachers'
    (TeacherHeader). Its look is in theme.css (.site-header .logo) */
export function HeaderLogo() {
  return (
    <div className="logo">
      <BeeSafeLogo />
      BeeSafe
    </div>
  );
}
