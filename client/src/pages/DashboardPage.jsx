import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { renewalsApi } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import {
  RENEWAL_TYPES,
  STATUS_OPTIONS,
  formatCurrency,
  formatCycleLabel,
  formatDisplayDate,
  formatTypeLabel,
} from '../utils/format.js';

const PAGE_LIMIT = 10;

export default function DashboardPage() {
  const [renewals, setRenewals] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 });
  const [summary, setSummary] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('expiryDate');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const [listLoading, setListLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [renewingId, setRenewingId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const listRequestIdRef = useRef(0);
  const summaryRequestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;

    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const fetchSummary = useCallback(async () => {
    const requestId = ++summaryRequestIdRef.current;
    setSummaryLoading(true);
    try {
      const res = await renewalsApi.summary();
      if (requestId === summaryRequestIdRef.current) {
        setSummary(res.data);
      }
    } catch (err) {
      if (requestId === summaryRequestIdRef.current && err.status !== 401) {
        setError(err.message || 'Could not load summary.');
      }
    } finally {
      if (requestId === summaryRequestIdRef.current) {
        setSummaryLoading(false);
      }
    }
  }, []);

  const fetchRenewals = useCallback(async () => {
    const requestId = ++listRequestIdRef.current;
    setListLoading(true);
    setError('');
    try {
      const res = await renewalsApi.list({
        search,
        type: typeFilter,
        status: statusFilter,
        sort,
        order,
        page,
        limit: PAGE_LIMIT,
      });
      if (requestId === listRequestIdRef.current) {
        setRenewals(res.data);
        setMeta(res.meta);
        if (res.meta.total > 0 && res.meta.page > res.meta.totalPages) {
          setPage(res.meta.totalPages);
        }
      }
    } catch (err) {
      if (requestId === listRequestIdRef.current && err.status !== 401) {
        setError(err.message || 'Could not load renewals.');
      }
    } finally {
      if (requestId === listRequestIdRef.current) {
        setListLoading(false);
      }
    }
  }, [search, typeFilter, statusFilter, sort, order, page]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchRenewals();
  }, [fetchRenewals]);

  function handleClearFilters() {
    setSearchInput('');
    setSearch('');
    setTypeFilter('');
    setStatusFilter('');
    setSort('expiryDate');
    setOrder('asc');
    setPage(1);
  }

  async function handleRenew(item) {
    setError('');
    setFeedback('');
    setRenewingId(item.id);
    try {
      const res = await renewalsApi.renew(item.id);
      setFeedback(
        `Renewed "${item.name}" — next expiry is ${formatDisplayDate(res.data.expiryDate)}.`
      );
      await Promise.all([fetchRenewals(), fetchSummary()]);
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || 'Could not renew this item.');
      }
    } finally {
      setRenewingId('');
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setError('');
    setDeleteError('');
    setFeedback('');
    setDeleting(true);
    try {
      await renewalsApi.remove(deleteTarget.id);
      setFeedback(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);

      const isLastOnPage = renewals.length === 1 && page > 1;
      if (isLastOnPage) {
        setPage((prev) => prev - 1);
        await fetchSummary();
      } else {
        await Promise.all([fetchRenewals(), fetchSummary()]);
      }
    } catch (err) {
      if (err.status !== 401) {
        setDeleteError(err.message || 'Could not delete renewal.');
      }
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilters = Boolean(search || typeFilter || statusFilter);

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page-content">
        <div className="page-header">
          <div>
            <h1>Renewals</h1>
            <p className="page-subtitle">Keep track of domains, SSL certificates, and cloud bills.</p>
          </div>
          <Link to="/renewals/new" className="btn btn-primary">
            + Add renewal
          </Link>
        </div>

        <SummaryCards summary={summary} loading={summaryLoading} />

        {feedback && (
          <div className="alert alert-success" role="status">
            <span>{feedback}</span>
            <button
              type="button"
              className="alert-close"
              onClick={() => setFeedback('')}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                fetchRenewals();
                fetchSummary();
              }}
            >
              Retry
            </button>
          </div>
        )}

        <section className="panel" aria-label="Renewals list">
          <div className="toolbar">
            <div className="toolbar-field toolbar-search">
              <label htmlFor="filter-search">Search</label>
              <input
                id="filter-search"
                type="search"
                placeholder="Name or vendor..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>

            <div className="toolbar-field">
              <label htmlFor="filter-type">Type</label>
              <select
                id="filter-type"
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All types</option>
                {RENEWAL_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="toolbar-field">
              <label htmlFor="filter-status">Status</label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="toolbar-field">
              <label htmlFor="filter-sort">Sort by</label>
              <select
                id="filter-sort"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
              >
                <option value="expiryDate">Expiry date</option>
                <option value="cost">Cost</option>
                <option value="name">Name</option>
              </select>
            </div>

            <div className="toolbar-field">
              <label htmlFor="filter-order">Order</label>
              <select
                id="filter-order"
                value={order}
                onChange={(event) => {
                  setOrder(event.target.value);
                  setPage(1);
                }}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>

          {listLoading ? (
            <div className="table-state" role="status" aria-live="polite">
              Loading renewals...
            </div>
          ) : renewals.length === 0 ? (
            <div className="table-state">
              <p className="empty-title">
                {hasActiveFilters ? 'No renewals match your filters.' : 'No renewals yet.'}
              </p>
              <p className="empty-subtitle">
                {hasActiveFilters
                  ? 'Try adjusting your search or clearing the active filters.'
                  : 'Add your first domain, SSL certificate, or cloud subscription to start tracking.'}
              </p>
              <div className="state-actions">
                {hasActiveFilters ? (
                  <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <Link to="/renewals/new" className="btn btn-primary">
                    + Add renewal
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="table-wrap">
                <table className="renewals-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Owner</th>
                      <th>Cost</th>
                      <th>Cycle</th>
                      <th>Expiry date</th>
                      <th>Status</th>
                      <th className="col-actions">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {renewals.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="cell-primary">{item.name}</div>
                          {item.vendor && <div className="cell-secondary">{item.vendor}</div>}
                        </td>
                        <td>{formatTypeLabel(item.type)}</td>
                        <td>{item.owner}</td>
                        <td className="nowrap">{formatCurrency(item.cost)}</td>
                        <td className="nowrap">{formatCycleLabel(item.billingCycle)}</td>
                        <td className="nowrap">{formatDisplayDate(item.expiryDate)}</td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="col-actions">
                          <div className="row-actions">
                            <Link
                              to={`/renewals/${item.id}/edit`}
                              className="btn btn-secondary btn-sm"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleRenew(item)}
                              disabled={
                                item.billingCycle === 'one-time' || renewingId === item.id
                              }
                              title={
                                item.billingCycle === 'one-time'
                                  ? 'One-time items cannot be renewed'
                                  : `Advance expiry by one ${item.billingCycle === 'monthly' ? 'month' : 'year'}`
                              }
                            >
                              {renewingId === item.id ? 'Renewing...' : 'Renew'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(item);
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pagination">
                <span className="pagination-info">
                  Showing {(meta.page - 1) * meta.limit + 1}–
                  {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={meta.page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    Previous
                  </button>
                  <span className="pagination-page">
                    Page {meta.page} of {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={meta.page >= meta.totalPages}
                    onClick={() => setPage((prev) => Math.min(meta.totalPages, prev + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete renewal?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This cannot be undone.`
            : ''
        }
        error={deleteError}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteError('');
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
