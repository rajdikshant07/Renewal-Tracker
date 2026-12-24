import { formatCurrency } from '../utils/format.js';
import { AlertCircleIcon, CheckCircleIcon, ClockIcon, WalletIcon } from './Icons.jsx';

export default function SummaryCards({ summary, loading }) {
  const totalCount = summary?.total ?? 0;
  const cards = [
    {
      label: 'Expired',
      value: summary?.expired ?? 0,
      meta: 'OVERDUE',
      tone: 'kpi-expired',
      Icon: AlertCircleIcon,
    },
    {
      label: 'Due soon',
      value: summary?.dueSoon ?? 0,
      meta: '≤ 30 DAYS',
      tone: 'kpi-due-soon',
      Icon: ClockIcon,
    },
    {
      label: 'Active',
      value: summary?.active ?? 0,
      meta: '> 30 DAYS',
      tone: 'kpi-active',
      Icon: CheckCircleIcon,
    },
    {
      label: 'Yearly cost',
      value: formatCurrency(summary?.yearlyCost ?? 0),
      meta: `${totalCount} ${totalCount === 1 ? 'ITEM' : 'ITEMS'}`,
      tone: 'kpi-cost',
      Icon: WalletIcon,
    },
  ];

  return (
    <section className="kpi-strip" aria-label="Renewal summary">
      {cards.map((card) => {
        const { Icon } = card;
        return (
          <article key={card.label} className={`kpi-cell ${card.tone}`}>
            <span className="kpi-bar" aria-hidden="true" />
            <div className="kpi-head">
              <span className="kpi-label">{card.label}</span>
              <span className="kpi-icon">
                <Icon size={15} />
              </span>
            </div>
            <div className="kpi-foot">
              {loading ? (
                <span className="skeleton-block skeleton-kpi-lg" aria-label="Loading" />
              ) : (
                <strong className="kpi-value">{card.value}</strong>
              )}
              <span className="kpi-meta">{loading ? '' : card.meta}</span>
            </div>
          </article>
        );
      })}
    </section>
  );
}
