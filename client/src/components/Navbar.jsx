import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/format.js';
import ThemeToggle from './ThemeToggle.jsx';
import { ArrowLeftIcon, BrandIcon, LogoutIcon } from './Icons.jsx';

export default function Navbar({ backTo, backLabel = 'Dashboard', title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="navbar-left">
          {backTo ? (
            <>
              <Link to={backTo} className="btn btn-secondary btn-sm">
                <ArrowLeftIcon size={14} />
                <span>{backLabel}</span>
              </Link>
              {title && <span className="navbar-title">{title}</span>}
            </>
          ) : (
            <>
              <Link to="/" className="brand-link">
                <span className="brand-mark">
                  <BrandIcon size={17} />
                </span>
                <span>Renewal Tracker</span>
              </Link>
              <span className="ops-pill">
                <span className="ops-dot" aria-hidden="true" />
                OPS · LIVE
              </span>
            </>
          )}
        </div>

        <div className="navbar-right">
          <ThemeToggle />
          {user && !backTo && (
            <>
              <div className="user-chip" title={user.name}>
                <span className="user-avatar">{getInitials(user.name)}</span>
                <span className="user-name-text">{user.name}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
                aria-label="Log out"
              >
                <LogoutIcon size={14} />
                <span className="logout-label">Log out</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
