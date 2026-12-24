import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { renewalsApi } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { AlertCircleIcon } from '../components/Icons.jsx';
import {
  BILLING_CYCLES,
  RENEWAL_TYPES,
  computeAnnualizedCost,
  computePreviewStatus,
  formatCurrency,
  formatRelativeExpiry,
  formatTypeLabel,
} from '../utils/format.js';

const EMPTY_FORM = {
  name: '',
  type: 'domain',
  vendor: '',
  owner: '',
  cost: '0',
  billingCycle: 'yearly',
  expiryDate: '',
  notes: '',
};

export default function RenewalFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) {
      setForm(EMPTY_FORM);
      setFields({});
      setError('');
      setLoadError('');
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    async function loadRenewal() {
      setLoading(true);
      setLoadError('');
      try {
        const res = await renewalsApi.get(id);
        if (!cancelled) {
          const item = res.data;
          setForm({
            name: item.name || '',
            type: item.type || 'domain',
            vendor: item.vendor || '',
            owner: item.owner || '',
            cost: String(item.cost ?? 0),
            billingCycle: item.billingCycle || 'yearly',
            expiryDate: item.expiryDate || '',
            notes: item.notes || '',
          });
        }
      } catch (err) {
        if (!cancelled && err.status !== 401) {
          setLoadError(err.message || 'Could not load this renewal.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRenewal();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fields[name]) {
      setFields((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function validateClient() {
    const nextFields = {};
    if (form.name.trim().length < 2) nextFields.name = 'Name must be at least 2 characters';
    if (form.name.trim().length > 100) nextFields.name = 'Name must be at most 100 characters';
    if (form.vendor.trim().length > 100) nextFields.vendor = 'Vendor must be at most 100 characters';
    if (form.owner.trim().length < 2) nextFields.owner = 'Owner is required (min 2 characters)';
    if (form.owner.trim().length > 50) nextFields.owner = 'Owner must be at most 50 characters';

    const parsedCost = form.cost === '' ? 0 : Number(form.cost);
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      nextFields.cost = 'Cost must be 0 or more';
    }

    if (!form.expiryDate) nextFields.expiryDate = 'Expiry date is required';
    if (form.notes.trim().length > 500) nextFields.notes = 'Notes must be at most 500 characters';
    return nextFields;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFields({});

    const nextFields = validateClient();
    if (Object.keys(nextFields).length > 0) {
      setFields(nextFields);
      return;
    }

    const payload = {
      name: form.name.trim(),
      type: form.type,
      vendor: form.vendor.trim(),
      owner: form.owner.trim(),
      cost: form.cost === '' ? 0 : Number(form.cost),
      billingCycle: form.billingCycle,
      expiryDate: form.expiryDate,
      notes: form.notes.trim(),
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await renewalsApi.update(id, payload);
      } else {
        await renewalsApi.create(payload);
      }
      navigate('/', { replace: true });
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || 'Could not save renewal.');
        setFields(err.fields || {});
      }
    } finally {
      setSubmitting(false);
    }
  }

  const previewStatus = computePreviewStatus(form.expiryDate);
  const annualized = computeAnnualizedCost(
    form.cost === '' ? 0 : Number(form.cost),
    form.billingCycle
  );

  return (
    <div className="app-shell">
      <Navbar backTo="/" backLabel="Dashboard" title={isEdit ? 'Edit renewal' : 'Add renewal'} />
      <main className="container page-content">
        <div className="page-header">
          <div>
            <span className="eyebrow">Record configuration</span>
            <h1>{isEdit ? 'Edit renewal' : 'Add renewal'}</h1>
            <p className="page-subtitle">
              {isEdit
                ? 'Update renewal ownership, schedule, and expiry date.'
                : 'Register a domain, SSL certificate, cloud subscription, or software licence.'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="panel skeleton-rows" role="status" aria-live="polite" aria-label="Loading renewal details">
            <div className="skeleton-block skeleton-row" />
            <div className="skeleton-block skeleton-row" />
            <div className="skeleton-block skeleton-row" />
          </div>
        ) : loadError ? (
          <div className="state-box state-error" style={{ maxWidth: '100%' }} role="alert">
            <p>{loadError}</p>
            <div className="state-actions">
              <Link to="/" className="btn btn-secondary">
                Back to dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="form-layout">
            <form onSubmit={handleSubmit} noValidate className="form-sections">
              {error && (
                <div className="alert alert-error" role="alert">
                  <div className="alert-body">
                    <span className="alert-icon">
                      <AlertCircleIcon size={16} />
                    </span>
                    <span className="alert-title">{error}</span>
                  </div>
                </div>
              )}

              <section className="section-card">
                <div className="section-card-head">
                  <h2>Details</h2>
                  <span className="eyebrow">01 · Identity</span>
                </div>

                <div className="form-stack">
                  <div className="form-field">
                    <label htmlFor="renewal-name">Name</label>
                    <input
                      id="renewal-name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="e.g. api.company.com certificate"
                      aria-invalid={Boolean(fields.name)}
                      required
                    />
                    {fields.name && (
                      <p className="field-error">
                        <AlertCircleIcon size={13} />
                        {fields.name}
                      </p>
                    )}
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field">
                      <label htmlFor="renewal-type">Type</label>
                      <select
                        id="renewal-type"
                        name="type"
                        value={form.type}
                        onChange={handleChange}
                        aria-invalid={Boolean(fields.type)}
                      >
                        {RENEWAL_TYPES.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      {fields.type && (
                        <p className="field-error">
                          <AlertCircleIcon size={13} />
                          {fields.type}
                        </p>
                      )}
                    </div>

                    <div className="form-field">
                      <label htmlFor="renewal-vendor">Vendor</label>
                      <input
                        id="renewal-vendor"
                        name="vendor"
                        type="text"
                        value={form.vendor}
                        onChange={handleChange}
                        placeholder="e.g. DigiCert, AWS, Cloudflare"
                        aria-invalid={Boolean(fields.vendor)}
                      />
                      {fields.vendor && (
                        <p className="field-error">
                          <AlertCircleIcon size={13} />
                          {fields.vendor}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="renewal-owner">Owner</label>
                    <input
                      id="renewal-owner"
                      name="owner"
                      type="text"
                      value={form.owner}
                      onChange={handleChange}
                      placeholder="Person responsible (e.g. Arjun)"
                      aria-invalid={Boolean(fields.owner)}
                      required
                    />
                    {fields.owner && (
                      <p className="field-error">
                        <AlertCircleIcon size={13} />
                        {fields.owner}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="section-card">
                <div className="section-card-head">
                  <h2>Billing</h2>
                  <span className="eyebrow">02 · Schedule</span>
                </div>

                <div className="form-grid-3">
                  <div className="form-field">
                    <label htmlFor="renewal-cost">Cost (₹)</label>
                    <div className="input-wrap">
                      <span className="input-prefix-icon">₹</span>
                      <input
                        id="renewal-cost"
                        name="cost"
                        type="number"
                        className="has-prefix"
                        min="0"
                        step="0.01"
                        value={form.cost}
                        onChange={handleChange}
                        aria-invalid={Boolean(fields.cost)}
                      />
                    </div>
                    {fields.cost && (
                      <p className="field-error">
                        <AlertCircleIcon size={13} />
                        {fields.cost}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="renewal-cycle">Billing cycle</label>
                    <select
                      id="renewal-cycle"
                      name="billingCycle"
                      value={form.billingCycle}
                      onChange={handleChange}
                      aria-invalid={Boolean(fields.billingCycle)}
                    >
                      {BILLING_CYCLES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                    {fields.billingCycle && (
                      <p className="field-error">
                        <AlertCircleIcon size={13} />
                        {fields.billingCycle}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="renewal-expiry">Expiry date</label>
                    <input
                      id="renewal-expiry"
                      name="expiryDate"
                      type="date"
                      value={form.expiryDate}
                      onChange={handleChange}
                      aria-invalid={Boolean(fields.expiryDate)}
                      required
                    />
                    {fields.expiryDate && (
                      <p className="field-error">
                        <AlertCircleIcon size={13} />
                        {fields.expiryDate}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section className="section-card">
                <div className="section-card-head">
                  <h2>Notes</h2>
                  <span className="eyebrow">03 · Runbook</span>
                </div>

                <div className="form-field">
                  <label htmlFor="renewal-notes">Operational notes</label>
                  <textarea
                    id="renewal-notes"
                    name="notes"
                    rows={3}
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Account alias, renewal approval steps, or billing details (max 500 chars)..."
                    aria-invalid={Boolean(fields.notes)}
                  />
                  {fields.notes && (
                    <p className="field-error">
                      <AlertCircleIcon size={13} />
                      {fields.notes}
                    </p>
                  )}
                </div>
              </section>

              <div className="form-actions">
                <Link to="/" className="btn btn-secondary">
                  Cancel
                </Link>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Save renewal'}
                </button>
              </div>
            </form>

            <aside className="telemetry-card" aria-label="Live telemetry preview">
              <div className="telemetry-head">
                <span className="eyebrow">Alert telemetry preview</span>
                <span className="telemetry-dot" aria-hidden="true" />
              </div>

              <div className="telemetry-body">
                <div>
                  <span className="eyebrow">Item</span>
                  <h3 className="telemetry-item-name">
                    {form.name.trim() || 'Untitled renewal'}
                  </h3>
                  <p className="telemetry-item-sub">
                    {formatTypeLabel(form.type)} · {form.vendor.trim() || 'Vendor pending'}
                  </p>
                </div>

                <div className="telemetry-row">
                  <span className="eyebrow">Computed status</span>
                  {previewStatus ? (
                    <StatusBadge status={previewStatus} />
                  ) : (
                    <span className="cell-secondary">Pending date</span>
                  )}
                </div>

                <div className="telemetry-row">
                  <span className="eyebrow">Expiry countdown</span>
                  <span
                    className={`telemetry-countdown ${
                      previewStatus ? `expiry-rel-${previewStatus}` : ''
                    }`}
                  >
                    {form.expiryDate ? formatRelativeExpiry(form.expiryDate) : '—'}
                  </span>
                </div>

                <div className="telemetry-row">
                  <span className="eyebrow">Annualized cost</span>
                  <span className="telemetry-cost">
                    {form.billingCycle === 'one-time'
                      ? 'Excluded'
                      : `${formatCurrency(annualized)} / yr`}
                  </span>
                </div>

                <p className="telemetry-note">
                  Status is computed automatically from the expiry date in UTC: before today is{' '}
                  <strong>expired</strong>, 0–30 days is <strong>due soon</strong>, and 31+ days is{' '}
                  <strong>active</strong>.
                </p>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
