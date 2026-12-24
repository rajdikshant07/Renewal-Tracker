const STATUS_CONFIG = {
  expired: { label: 'Expired', className: 'badge-expired' },
  'due-soon': { label: 'Due soon', className: 'badge-due-soon' },
  active: { label: 'Active', className: 'badge-active' },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || { label: status || 'Unknown', className: '' };
  return <span className={`badge ${config.className}`}>{config.label}</span>;
}
