import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import { AlertCircleIcon, EyeIcon, EyeOffIcon, MailIcon } from '../components/Icons.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fields[name]) {
      setFields((prev) => ({ ...prev, [name]: '' }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFields({});

    const nextFields = {};
    if (!form.email.trim()) nextFields.email = 'Email is required';
    if (!form.password) nextFields.password = 'Password is required';
    if (Object.keys(nextFields).length > 0) {
      setFields(nextFields);
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not log in');
      setFields(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout mode="login">
      <section className="auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Sign in to console</h1>
        <p className="auth-card-subtitle">Enter your credentials to view upcoming renewals.</p>

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-field">
            <label htmlFor="login-email">Email</label>
            <div className="input-wrap">
              <span className="input-prefix-icon">
                <MailIcon size={15} />
              </span>
              <input
                id="login-email"
                name="email"
                type="email"
                className="has-prefix"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@company.com"
                aria-invalid={Boolean(fields.email)}
                required
              />
            </div>
            {fields.email && (
              <p className="field-error">
                <AlertCircleIcon size={13} />
                {fields.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <div className="input-wrap">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="has-suffix"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Your password"
                aria-invalid={Boolean(fields.password || error)}
                required
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
              </button>
            </div>
            {fields.password && (
              <p className="field-error">
                <AlertCircleIcon size={13} />
                {fields.password}
              </p>
            )}
            {error && (
              <p className="field-error" role="alert">
                <AlertCircleIcon size={13} />
                {error}
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p className="auth-footer">
          New to Renewal Tracker? <Link to="/register">Register</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
