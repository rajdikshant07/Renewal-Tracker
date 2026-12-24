import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { ArrowLeftIcon, BrandIcon, LinkOffIcon } from '../components/Icons.jsx';

export default function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="app-shell dot-grid">
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to={user ? '/' : '/login'} className="brand-link">
            <span className="brand-mark">
              <BrandIcon size={17} />
            </span>
            <span>Renewal Tracker</span>
          </Link>
          <div className="navbar-right">
            <span className="eyebrow">MISSION CONTROL</span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="page-center" style={{ minHeight: 'calc(100vh - 58px)' }}>
        <section className="notfound-card" aria-labelledby="notfound-heading">
          <div className="notfound-head">
            <span className="eyebrow">HTTP 404 · ROUTE_NOT_FOUND</span>
            <span className="notfound-dot" aria-hidden="true" />
          </div>
          <div className="notfound-body">
            <div className="state-icon-box">
              <LinkOffIcon size={22} />
            </div>
            <h1 id="notfound-heading">Page not found</h1>
            <p>The page you requested doesn&apos;t exist or the renewal record may have been deleted.</p>
            <Link to={user ? '/' : '/login'} className="btn btn-primary">
              <ArrowLeftIcon size={15} />
              <span>{user ? 'Back to dashboard' : 'Go to login'}</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
