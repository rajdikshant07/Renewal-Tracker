import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';
import StatusBadge from './StatusBadge.jsx';
import { BrandIcon } from './Icons.jsx';

export default function AuthLayout({ mode, children }) {
  return (
    <div className="auth-split">
      <aside className="auth-hero dot-grid" aria-hidden="false">
        <div className="auth-hero-top">
          <Link to="/login" className="brand-link">
            <span className="brand-mark">
              <BrandIcon size={17} />
            </span>
            <span>Renewal Tracker</span>
          </Link>
          <div className="auth-hero-right">
            <span className="eyebrow">MISSION CONTROL</span>
            <ThemeToggle />
          </div>
        </div>

        <div className="auth-hero-body">
          <span className="auth-kicker">DEVOPS &amp; IT OPERATIONS</span>
          <h2>Never miss a renewal again</h2>
          <p>
            Every domain, SSL certificate, cloud subscription, and software licence tracked on a
            single calm expiry runway.
          </p>

          <div className="preview-ledger" aria-hidden="true">
            <div className="preview-ledger-head">
              <span>30-day expiry runway</span>
              <span>3 alerts</span>
            </div>
            <div className="preview-row">
              <div className="preview-row-left">
                <span className="preview-offset preview-offset-expired">-04D</span>
                <span>company.com</span>
              </div>
              <StatusBadge status="expired" />
            </div>
            <div className="preview-row">
              <div className="preview-row-left">
                <span className="preview-offset preview-offset-due">+06D</span>
                <span>api.company.com certificate</span>
              </div>
              <StatusBadge status="due-soon" />
            </div>
            <div className="preview-row">
              <div className="preview-row-left">
                <span className="preview-offset preview-offset-due">+12D</span>
                <span>Production servers</span>
              </div>
              <StatusBadge status="due-soon" />
            </div>
          </div>
        </div>

        <div className="auth-hero-foot">
          <span>INR (₹) · TEAM WORKSPACE</span>
          <span>STATUS: OPERATIONAL</span>
        </div>
      </aside>

      <main className="auth-pane">
        <div className="auth-stack">
          <nav className="auth-tabs" aria-label="Authentication mode">
            <Link
              to="/login"
              className={`auth-tab ${mode === 'login' ? 'auth-tab-active' : ''}`}
            >
              Log in
            </Link>
            <Link
              to="/register"
              className={`auth-tab ${mode === 'register' ? 'auth-tab-active' : ''}`}
            >
              Register
            </Link>
          </nav>

          {children}
        </div>
      </main>
    </div>
  );
}
