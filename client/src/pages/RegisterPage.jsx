import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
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
    <main className="auth-layout">
      <section className="auth-card" aria-labelledby="register-heading">
        <div className="auth-header">
          <h1 id="register-heading">Create account</h1>
          <p>Start tracking your team&apos;s renewals and never miss an expiry date.</p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-field">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Dikshant Raj"
              aria-invalid={Boolean(fields.name)}
              required
            />
            {fields.name && <p className="field-error">{fields.name}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@company.com"
              aria-invalid={Boolean(fields.email)}
              required
            />
            {fields.email && <p className="field-error">{fields.email}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder="8 to 72 characters"
              aria-invalid={Boolean(fields.password)}
              required
            />
            {fields.password && <p className="field-error">{fields.password}</p>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
