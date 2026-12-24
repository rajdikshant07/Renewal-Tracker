import Navbar from '../components/Navbar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page-content">
        <div className="state-box">
          <h1>Welcome, {user?.name}</h1>
          <p>Authentication is working. The renewals dashboard and forms will be added in Phase 5.</p>
        </div>
      </main>
    </div>
  );
}
