import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading, authError, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-center">
        <div className="state-box" role="status" aria-live="polite">
          Checking your session...
        </div>
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="page-center">
        <div className="state-box state-error" role="alert">
          <p>{authError}</p>
          <div className="state-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
            <button type="button" className="btn btn-secondary" onClick={logout}>
              Go to login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
