import StatusBadge from './StatusBadge.jsx';
import { RefreshIcon, TypeIcon } from './Icons.jsx';
import {
  formatCurrency,
  formatCycleSuffix,
  formatDisplayDate,
  formatRelativeExpiry,
  formatTypeLabel,
  getRunwayPercent,
} from '../utils/format.js';

export default function UrgencyQueue({ items, renewingId, onRenew }) {
  if (!items || items.length === 0) return null;

  const [primary, ...secondary] = items;
  const primaryTone = primary.status === 'expired' ? 'expired' : 'due-soon';
  const primaryPct = getRunwayPercent(primary.expiryDate, primary.status);

  return (
    <section className="urgency-section" aria-label="Urgency queue">
      <div className="section-bar">
        <span className="eyebrow">Next up · Urgency queue</span>
        <span className="eyebrow">
          Priority {items.length === 1 ? '1' : `1–${items.length}`}
        </span>
      </div>

      <div className={`urgency-grid ${secondary.length === 0 ? 'urgency-grid-single' : ''}`}>
        <article className={`priority-card priority-card-${primaryTone}`}>
          <div className="priority-top">
            <div className="priority-identity">
              <span className={`type-tile type-tile-${primaryTone}`}>
                <TypeIcon type={primary.type} size={20} />
              </span>
              <div>
                <div className={`priority-kicker priority-kicker-${primaryTone}`}>
                  Priority 01 ·{' '}
                  {primary.status === 'expired' ? 'Immediate action' : 'Upcoming renewal'}
                </div>
                <h2 className="priority-title">{primary.name}</h2>
                <p className="priority-sub">
                  {formatTypeLabel(primary.type)}
                  {primary.vendor ? ` · ${primary.vendor}` : ''} · Owner:{' '}
                  <strong>{primary.owner}</strong>
                </p>
              </div>
            </div>
            <StatusBadge status={primary.status} />
          </div>

          <div className="runway-box">
            <div className={`runway-box-head runway-box-${primaryTone}`}>
              <span>
                {formatRelativeExpiry(primary.expiryDate)} ({formatDisplayDate(primary.expiryDate)})
              </span>
              <span className="runway-cost">
                {formatCurrency(primary.cost)}
                {formatCycleSuffix(primary.billingCycle)}
              </span>
            </div>
            <div className="runway-track">
              <div
                className={`runway-fill runway-fill-${primaryTone}`}
                style={{ width: `${primaryPct}%` }}
              />
            </div>
          </div>

          <div className="priority-foot">
            <span className="priority-note">
              {primary.billingCycle === 'one-time'
                ? 'One-time item — update expiry date manually if replaced.'
                : primary.status === 'expired'
                  ? 'Overdue renewal — extend immediately to avoid interruption.'
                  : 'Due within 30 days — review billing details before expiry.'}
            </span>
            <button
              type="button"
              className={`btn ${primary.status === 'expired' ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => onRenew(primary)}
              disabled={primary.billingCycle === 'one-time' || renewingId === primary.id}
            >
              <RefreshIcon size={14} />
              <span>{renewingId === primary.id ? 'Renewing...' : 'Renew now'}</span>
            </button>
          </div>
        </article>

        {secondary.length > 0 && (
          <div className="secondary-stack">
            {secondary.map((item) => {
              const tone = item.status === 'expired' ? 'expired' : 'due-soon';
              return (
                <article key={item.id} className="secondary-card">
                  <div className="priority-top">
                    <div className="priority-identity">
                      <span className={`type-tile type-tile-sm type-tile-${tone}`}>
                        <TypeIcon type={item.type} size={17} />
                      </span>
                      <div>
                        <h3 className="secondary-title">{item.name}</h3>
                        <p className="priority-sub">
                          {formatTypeLabel(item.type)}
                          {item.vendor ? ` · ${item.vendor}` : ''} · {item.owner}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  <div className="secondary-foot">
                    <span className={`secondary-countdown secondary-countdown-${tone}`}>
                      {formatRelativeExpiry(item.expiryDate, { compact: true })} ·{' '}
                      <span style={{ color: 'var(--muted)' }}>
                        {formatCurrency(item.cost)}
                        {formatCycleSuffix(item.billingCycle)}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onRenew(item)}
                      disabled={item.billingCycle === 'one-time' || renewingId === item.id}
                      title={
                        item.billingCycle === 'one-time'
                          ? 'One-time items cannot be renewed'
                          : 'Renew this item'
                      }
                    >
                      {renewingId === item.id ? 'Renewing...' : 'Renew'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
