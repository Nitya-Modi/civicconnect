import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links =
    user?.role === 'citizen'
      ? [['/my', 'My complaints'], ['/new', 'File a complaint']]
      : user?.role === 'admin'
      ? [['/dashboard', 'Overview'], ['/queue', 'All complaints'], ['/officers', 'Officers']]
      : [['/queue', 'My queue']];

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="nameplate">CivicConnect</Link>
          <nav className="nav">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
                {label}
              </NavLink>
            ))}
          </nav>
          {user && (
            <div className="who">
              <span>{user.name}</span>
              <button
                className="btn plain small"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
