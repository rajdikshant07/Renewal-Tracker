import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { renewalsApi } from '../api/client.js';
import Navbar from '../components/Navbar.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import UrgencyQueue from '../components/UrgencyQueue.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  TypeIcon,
} from '../components/Icons.jsx';
import {
  RENEWAL_TYPES,
  STATUS_OPTIONS,
  formatCurrency,
  formatCycleLabel,
  formatDisplayDate,
  formatRelativeExpiry,
  formatTypeLabel,
  getRunwayPercent,
} from '../utils/format.js';

const PAGE_LIMIT = 10;

export default function DashboardPage() {
  const [renewals, setRenewals] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 });
  const [summary, setSummary] = useState(null);
  const [urgentItems, setUrgentItems] = useState([]);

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
  const [feedback, setFeedback] = useState(null);

  const [renewingId, setRenewingId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const listRequestIdRef = useRef(0);
  const summaryRequestIdRef = useRef(0);
  const urgentRequestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return undefined;

    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const fetchSummaryAndQueue = useCallback(async () => {
    const summaryReqId = ++summaryRequestIdRef.current;
    const urgentReqId = ++urgentRequestIdRef.current;
    setSummaryLoading(true);
    try {
      const [summaryRes, urgentRes] = await Promise.all([
        renewalsApi.summary(),
        renewalsApi.list({ sort: 'expiryDate', order: 'asc', page: 1, limit: 3 }),
      ]);
      if (summaryReqId === summaryRequestIdRef.current) {
        setSummary(summaryRes.data);
      }
      if (urgentReqId === urgentRequestIdRef.current) {
        setUrgentItems(
          (urgentRes.data || []).filter(
            (item) => item.status === 'expired' || item.status === 'due-soon'
          )
        );
      }
    } catch (err) {
      if (summaryReqId === summaryRequestIdRef.current && err.status !== 401) {
        setError(err.message || 'Could not load summary.');
      }
    } finally {
      if (summaryReqId === summaryRequestIdRef.current) {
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
    fetchSummaryAndQueue();
  }, [fetchSummaryAndQueue]);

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
    setFeedback(null);
    setRenewingId(item.id);
    try {
      const res = await renewalsApi.renew(item.id);
      setFeedback({
        title: `Marked "${item.name}" as renewed`,
        sub: `NEXT EXPIRY: ${formatDisplayDate(res.data.expiryDate)}`,
      });
      await Promise.all([fetchRenewals(), fetchSummaryAndQueue()]);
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
    setFeedback(null);
    setDeleting(true);
    try {
      await renewalsApi.remove(deleteTarget.id);
      setFeedback({
        title: `Deleted "${deleteTarget.name}"`,
        sub: 'REMOVED FROM LEDGER',
      });
      setDeleteTarget(null);

      const isLastOnPage = renewals.length === 1 && page > 1;
      if (isLastOnPage) {
        setPage((prev) => prev - 1);
        await fetchSummaryAndQueue();
      } else {
        await Promise.all([fetchRenewals(), fetchSummaryAndQueue()]);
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
  const attentionCount = (summary?.expired ?? 0) + (summary?.dueSoon ?? 0);
  const headline = summaryLoading
    ? 'Checking renewal status...'
    : (summary?.total ?? 0) === 0
      ? 'No renewals tracked yet'
      : attentionCount === 0
        ? 'All renewals are on track'
        : `${attentionCount} ${attentionCount === 1 ? 'renewal needs' : 'renewals need'} your attention`;

  const pageNumbers = Array.from({ length: meta.totalPages }, (_, i) => i + 1).slice(
    Math.max(0, meta.page - 3),
    Math.min(meta.totalPages, meta.page + 2)
  );

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container page-content">
        <div className="page-header">
          <div>
            <span className="eyebrow">Expiry telemetry · 30-day window</span>
            <h1>{headline}</h1>
          </div>
          <Link to="/renewals/new" className="btn btn-primary">
            <PlusIcon size={15} />
            <span>Add renewal</span>
          </Link>
        </div>

        <SummaryCards summary={summary} loading={summaryLoading} />

        {feedback && (
          <div className="alert alert-success" role="status">
            <div className="alert-body">
              <span className="alert-icon">
                <CheckCircleIcon size={16} />
              </span>
              <div>
                <div className="alert-title">{feedback.title}</div>
                <div className="alert-sub">{feedback.sub}</div>
              </div>
            </div>
            <button
              type="button"
              className="alert-close"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            <div className="alert-body">
              <span className="alert-icon">
                <AlertCircleIcon size={16} />
              </span>
              <div>
                <div className="alert-title">{error}</div>
                <div className="alert-sub">CHECK CONNECTION · PLEASE TRY AGAIN</div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                fetchRenewals();
                fetchSummaryAndQueue();
              }}
            >
              Retry
            </button>
          </div>
        )}

        {!summaryLoading && urgentItems.length > 0 && (
          <UrgencyQueue items={urgentItems} renewingId={renewingId} onRenew={handleRenew} />
        )}

        <section aria-label="Renewal ledger">
          <div className="section-bar">
            <span className="eyebrow">
              Renewal ledger {!listLoading && meta.total > 0 ? `(${meta.total})` : ''}
            </span>
          </div>

          <div className="panel desktop-ledger-panel">
            <div className="toolbar">
              <div className="search-wrap">
                <label htmlFor="filter-search" className="sr-only">
                  Search renewals
                </label>
                <span className="search-icon">
                  <SearchIcon size={15} />
                </span>
                <input
                  id="filter-search"
                  type="search"
                  placeholder="Filter by name or vendor..."
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>

              <label htmlFor="filter-type" className="sr-only">
                Filter by type
              </label>
              <select
                id="filter-type"
                className="toolbar-select"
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

              <label htmlFor="filter-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="filter-status"
                className="toolbar-select"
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

              <label htmlFor="filter-sort" className="sr-only">
                Sort by
              </label>
              <select
                id="filter-sort"
                className="toolbar-select"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
              >
                <option value="expiryDate">Sort: Expiry date</option>
                <option value="cost">Sort: Cost</option>
                <option value="name">Sort: Name</option>
              </select>

              <label htmlFor="filter-order" className="sr-only">
                Sort order
              </label>
              <select
                id="filter-order"
                className="toolbar-select"
                value={order}
                onChange={(event) => {
                  setOrder(event.target.value);
                  setPage(1);
                }}
              >
                <option value="asc">Asc</option>
                <option value="desc">Desc</option>
              </select>
            </div>

            {listLoading ? (
              <div className="skeleton-rows" role="status" aria-live="polite" aria-label="Loading renewals">
                <div className="skeleton-block skeleton-row" />
                <div className="skeleton-block skeleton-row" />
                <div className="skeleton-block skeleton-row" />
                <div className="skeleton-block skeleton-row" />
              </div>
            ) : renewals.length === 0 ? (
              <div className="table-state">
                <div className="state-icon-box">
                  <SearchIcon size={18} />
                </div>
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
                      <PlusIcon size={15} />
                      <span>Add renewal</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="desktop-table-wrap">
                  <table className="renewals-table">
                    <thead>
                      <tr>
                        <th>Name &amp; vendor</th>
                        <th>Type</th>
                        <th>Owner</th>
                        <th>Cost &amp; cycle</th>
                        <th>Expiry &amp; runway</th>
                        <th>Status</th>
                        <th className="col-actions">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {renewals.map((item) => {
                        const pct = getRunwayPercent(item.expiryDate, item.status);
                        return (
                          <tr key={item.id}>
                            <td>
                              <div className="cell-primary">{item.name}</div>
                              {item.vendor && <div className="cell-secondary">{item.vendor}</div>}
                            </td>
                            <td>
                              <span className="type-cell">
                                <TypeIcon type={item.type} size={15} />
                                <span>{formatTypeLabel(item.type)}</span>
                              </span>
                            </td>
                            <td>{item.owner}</td>
                            <td>
                              <div className="cost-amount">{formatCurrency(item.cost)}</div>
                              <div className="cell-secondary">
                                {formatCycleLabel(item.billingCycle)}
                              </div>
                            </td>
                            <td>
                              <div className="expiry-cell">
                                <span className="mini-runway" aria-hidden="true">
                                  <span
                                    className={`mini-runway-fill runway-fill-${item.status}`}
                                    style={{ width: `${pct}%`, display: 'block' }}
                                  />
                                </span>
                                <div>
                                  <div className="expiry-date-mono">
                                    {formatDisplayDate(item.expiryDate)}
                                  </div>
                                  <div className={`expiry-rel expiry-rel-${item.status}`}>
                                    {formatRelativeExpiry(item.expiryDate)}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <StatusBadge status={item.status} />
                            </td>
                            <td className="col-actions">
                              <div className="row-actions">
                                <button
                                  type="button"
                                  className="btn btn-renew-soft btn-sm"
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
                                  <RefreshIcon size={13} />
                                  <span>{renewingId === item.id ? 'Renewing' : 'Renew'}</span>
                                </button>
                                <Link
                                  to={`/renewals/${item.id}/edit`}
                                  className="icon-btn icon-btn-sm"
                                  aria-label={`Edit ${item.name}`}
                                  title="Edit"
                                >
                                  <EditIcon size={14} />
                                </Link>
                                <button
                                  type="button"
                                  className="icon-btn icon-btn-sm icon-btn-danger"
                                  onClick={() => {
                                    setDeleteError('');
                                    setDeleteTarget(item);
                                  }}
                                  aria-label={`Delete ${item.name}`}
                                  title="Delete"
                                >
                                  <TrashIcon size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mobile-ledger">
                  {renewals.map((item) => (
                    <article key={item.id} className="mobile-card">
                      <div className="mobile-card-head">
                        <div>
                          <h3 className="mobile-card-title">{item.name}</h3>
                          <p className="mobile-card-sub">
                            {item.vendor ? `${item.vendor} · ` : ''}
                            {formatTypeLabel(item.type)} · {item.owner}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>

                      <div className="mobile-card-meta">
                        <span className={`expiry-rel expiry-rel-${item.status}`}>
                          {formatRelativeExpiry(item.expiryDate)}
                        </span>
                        <span className="cost-amount">
                          {formatCurrency(item.cost)} · {formatCycleLabel(item.billingCycle)}
                        </span>
                      </div>

                      <div className="mobile-card-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(item);
                          }}
                        >
                          Delete
                        </button>
                        <Link
                          to={`/renewals/${item.id}/edit`}
                          className="btn btn-secondary btn-sm"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleRenew(item)}
                          disabled={item.billingCycle === 'one-time' || renewingId === item.id}
                        >
                          {renewingId === item.id ? 'Renewing...' : 'Renew'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="pagination">
                  <span className="pagination-info">
                    Showing {(meta.page - 1) * meta.limit + 1}–
                    {Math.min(meta.page * meta.limit, meta.total)} of {meta.total}
                  </span>
                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="page-btn"
                      disabled={meta.page <= 1}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                      aria-label="Previous page"
                    >
                      <ChevronLeftIcon size={15} />
                    </button>
                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`page-btn ${num === meta.page ? 'page-btn-active' : ''}`}
                        onClick={() => setPage(num)}
                        aria-current={num === meta.page ? 'page' : undefined}
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="page-btn"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() => setPage((prev) => Math.min(meta.totalPages, prev + 1))}
                      aria-label="Next page"
                    >
                      <ChevronRightIcon size={15} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : 'Delete renewal?'}
        message={
          deleteTarget
            ? `This permanently removes the ${deleteTarget.vendor ? `${deleteTarget.vendor} ` : ''}${formatTypeLabel(deleteTarget.type).toLowerCase()} renewal from your tracker.`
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
