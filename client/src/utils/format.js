export const RENEWAL_TYPES = [
  { value: 'domain', label: 'Domain' },
  { value: 'ssl', label: 'SSL' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'software', label: 'Software' },
  { value: 'other', label: 'Other' },
];

export const BILLING_CYCLES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'one-time', label: 'One-time' },
];

export const STATUS_OPTIONS = [
  { value: 'expired', label: 'Expired' },
  { value: 'due-soon', label: 'Due soon' },
  { value: 'active', label: 'Active' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function formatCurrency(amount) {
  const value = Number(amount ?? 0);
  if (!Number.isFinite(value)) return '₹0';
  const hasDecimals = Math.abs(value % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(value);
}

export function formatCycleSuffix(billingCycle) {
  if (billingCycle === 'monthly') return '/mo';
  if (billingCycle === 'yearly') return '/yr';
  return ' one-time';
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (match) {
    const year = Number(match[1]);
    const monthIdx = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${day} ${MONTHS[monthIdx]} ${year}`;
    }
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

export function getDaysFromTodayUtc(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const target = Date.UTC(year, month, day);
  const check = new Date(target);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - todayUtc) / MS_PER_DAY);
}

export function computePreviewStatus(dateStr) {
  const days = getDaysFromTodayUtc(dateStr);
  if (days === null) return null;
  if (days < 0) return 'expired';
  if (days <= 30) return 'due-soon';
  return 'active';
}

export function formatRelativeExpiry(dateStr, { compact = false } = {}) {
  const days = getDaysFromTodayUtc(dateStr);
  if (days === null) return 'Date pending';
  if (days < 0) {
    const abs = Math.abs(days);
    return compact
      ? `EXPIRED ${abs}D AGO`
      : `Expired ${abs} ${abs === 1 ? 'day' : 'days'} ago`;
  }
  if (days === 0) {
    return compact ? 'DUE TODAY' : 'Due today';
  }
  if (days <= 30) {
    return compact ? `DUE IN ${days}D` : `Due in ${days} ${days === 1 ? 'day' : 'days'}`;
  }
  return compact ? `${days}D LEFT` : `${days} days left`;
}

export function getRunwayPercent(dateStr, status) {
  const days = getDaysFromTodayUtc(dateStr);
  if (days === null) return 0;
  if (status === 'expired' || days < 0) return 100;
  if (status === 'due-soon' || days <= 30) {
    return Math.min(100, Math.max(12, Math.round(((30 - days) / 30) * 100)));
  }
  return Math.min(40, Math.max(8, Math.round((30 / Math.max(days, 31)) * 100)));
}

export function computeAnnualizedCost(cost, billingCycle) {
  const value = Number(cost ?? 0);
  if (!Number.isFinite(value) || value < 0) return 0;
  if (billingCycle === 'monthly') return value * 12;
  if (billingCycle === 'yearly') return value;
  return 0;
}

export function formatTypeLabel(value) {
  return RENEWAL_TYPES.find((item) => item.value === value)?.label || value;
}

export function formatCycleLabel(value) {
  return BILLING_CYCLES.find((item) => item.value === value)?.label || value;
}

export function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
