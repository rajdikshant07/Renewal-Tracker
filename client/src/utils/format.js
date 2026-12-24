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

export function formatTypeLabel(value) {
  return RENEWAL_TYPES.find((item) => item.value === value)?.label || value;
}

export function formatCycleLabel(value) {
  return BILLING_CYCLES.find((item) => item.value === value)?.label || value;
}
