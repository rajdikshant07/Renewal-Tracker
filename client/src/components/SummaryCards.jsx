import { formatCurrency } from '../utils/format.js';

export default function SummaryCards({ summary, loading }) {
  const cards = [
    {
      label: 'Expired',
      value: loading ? '—' : summary?.expired ?? 0,
      tone: 'card-expired',
    },
    {
      label: 'Due soon (30 days)',
      value: loading ? '—' : summary?.dueSoon ?? 0,
      tone: 'card-due-soon',
    },
    {
      label: 'Active',
      value: loading ? '—' : summary?.active ?? 0,
      tone: 'card-active',
    },
    {
      label: 'Yearly cost',
      value: loading ? '—' : formatCurrency(summary?.yearlyCost ?? 0),
      tone: 'card-cost',
    },
  ];

  return (
    <section className="summary-grid" aria-label="Renewal summary">
      {cards.map((card) => (
        <article key={card.label} className={`summary-card ${card.tone}`}>
          <span className="summary-label">{card.label}</span>
          <strong className="summary-value">{card.value}</strong>
        </article>
      ))}
    </section>
  );
}
