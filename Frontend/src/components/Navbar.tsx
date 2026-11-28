import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canViewAuditLogs, roleLabel } from '../utils/permissions';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/stalls');
  };

  const initial = user?.name.trim().charAt(0).toUpperCase() ?? '?';

  return (
    <header className="site-header">
      <div className="container navbar">
        <Link to="/stalls" className="brand" aria-label="Kantin Kampus — beranda">
          <span className="brand__mark" aria-hidden="true">
            K
          </span>
          <span className="brand__text">
            <strong>Kantin</strong>
            <span>Kampus</span>
          </span>
        </Link>

        <nav className="navbar__nav" aria-label="Navigasi utama">
          <NavLink
            to="/stalls"
            className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
          >
            Daftar Warung
          </NavLink>
          {canViewAuditLogs(user) && (
            <NavLink
              to="/audit-logs"
              className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}
            >
              Audit Log
            </NavLink>
          )}
        </nav>

        <div className="navbar__actions">
          {user ? (
            <>
              <div className="user-chip" title={user.email}>
                <span className="avatar" aria-hidden="true">
                  {initial}
                </span>
                <span className="user-chip__meta">
                  <strong>{user.name}</strong>
                  <span>{roleLabel(user.role)}</span>
                </span>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost btn--sm">
                Masuk
              </Link>
              <Link to="/register" className="btn btn--primary btn--sm">
                Daftar
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
