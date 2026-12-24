import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function NotFoundPage() {
  const { user } = useAuth();

  return (
    <main className="page-center">
      <section className="state-box">
        <h1>404 — Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <div className="state-actions">
          <Link to={user ? '/' : '/login'} className="btn btn-primary">
            {user ? 'Back to dashboard' : 'Go to login'}
          </Link>
        </div>
      </section>
    </main>
  );
}
