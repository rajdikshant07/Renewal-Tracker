import { AlertCircleIcon, CheckCircleIcon, ClockIcon } from './Icons.jsx';

const STATUS_CONFIG = {
  expired: { label: 'Expired', className: 'badge-expired', Icon: AlertCircleIcon },
  'due-soon': { label: 'Due soon', className: 'badge-due-soon', Icon: ClockIcon },
  active: { label: 'Active', className: 'badge-active', Icon: CheckCircleIcon },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || 'Unknown',
    className: '',
    Icon: AlertCircleIcon,
  };
  const { Icon } = config;

  return (
    <span className={`badge ${config.className}`}>
      <Icon size={12} />
      <span>{config.label}</span>
    </span>
  );
}
