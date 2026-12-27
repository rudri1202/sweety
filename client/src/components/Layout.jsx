import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';

const PATIENT_LINKS = [
  { to: '/', label: 'Day' },
  { to: '/history', label: 'History' },
  { to: '/reports', label: 'Reports' },
  { to: '/sharing', label: 'Sharing' },
];
const DOCTOR_LINKS = [{ to: '/', label: 'Patients' }];

export const Logo = () => (
  <span className="logo">
    <img src="/favicon.svg" alt="" width="30" height="30" />
    Sweety
  </span>
);

export function Layout() {
  const { user, logOut } = useAuth();
  const links = user.role === 'doctor' ? DOCTOR_LINKS : PATIENT_LINKS;

  return (
    <>
      <header className="topbar">
        <Logo />
        <nav aria-label="Main">
          {links.map(({ to, label }) => (
            <NavLink key={to} to={to} end>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <span>{user.name}</span>
          <button type="button" className="link-button" onClick={logOut}>
            Log out
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
