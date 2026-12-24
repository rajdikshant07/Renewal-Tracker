import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import {
  AlertCircleIcon,
  EyeIcon,
  EyeOffIcon,
  MailIcon,
  UserIcon,
} from '../components/Icons.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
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
    if (form.name.trim().length < 2) nextFields.name = 'Name must be at least 2 characters';
    if (!form.email.trim()) nextFields.email = 'Email is required';
    if (form.password.length < 8) nextFields.password = 'Password must be at least 8 characters';
    if (form.password.length > 72) nextFields.password = 'Password must be at most 72 characters';

    if (Object.keys(nextFields).length > 0) {
      setFields(nextFields);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create account');
      setFields(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout mode="register">
      <section className="auth-card" aria-labelledby="register-heading">
        <h1 id="register-heading">Create your workspace</h1>
        <p className="auth-card-subtitle">
          Start tracking your domains, SSL certificates, and cloud bills.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <div className="alert-body">
              <span className="alert-icon">
                <AlertCircleIcon size={15} />
              </span>
              <span className="alert-title">{error}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-field">
            <label htmlFor="register-name">Full name</label>
            <div className="input-wrap">
              <span className="input-prefix-icon">
                <UserIcon size={15} />
              </span>
              <input
                id="register-name"
                name="name"
                type="text"
                className="has-prefix"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Dikshant Raj"
                aria-invalid={Boolean(fields.name)}
                required
              />
            </div>
            {fields.name && (
              <p className="field-error">
                <AlertCircleIcon size={13} />
                {fields.name}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="register-email">Email</label>
            <div className="input-wrap">
              <span className="input-prefix-icon">
                <MailIcon size={15} />
              </span>
              <input
                id="register-email"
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
            <label htmlFor="register-password">Password</label>
            <div className="input-wrap">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="has-suffix"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="8 to 72 characters"
                aria-invalid={Boolean(fields.password)}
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
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
