const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DUE_SOON_DAYS = 30;

export function toUtcDateOnly(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
      const date = new Date(Date.UTC(year, month - 1, day));
      if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
      ) {
        return null;
      }
      return date;
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
    }
  }

  return null;
}

export function formatUtcDateOnly(value) {
  const date = toUtcDateOnly(value);
  if (!date) return null;
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayUtc(referenceDate = new Date()) {
  return toUtcDateOnly(referenceDate);
}

export function getStatusBoundaries(referenceDate = new Date()) {
  const todayUtc = getTodayUtc(referenceDate);
  const dueSoonEndUtc = new Date(todayUtc.getTime() + DUE_SOON_DAYS * MS_PER_DAY);
  return { todayUtc, dueSoonEndUtc };
}

export function computeRenewalStatus(expiryDate, referenceDate = new Date()) {
  const expiry = toUtcDateOnly(expiryDate);
  if (!expiry) {
    throw new Error('Invalid expiry date');
  }

  const { todayUtc, dueSoonEndUtc } = getStatusBoundaries(referenceDate);
  if (expiry.getTime() < todayUtc.getTime()) {
    return 'expired';
  }
  if (expiry.getTime() <= dueSoonEndUtc.getTime()) {
    return 'due-soon';
  }
  return 'active';
}

function daysInUtcMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function advanceExpiryDate(expiryDate, billingCycle) {
  const current = toUtcDateOnly(expiryDate);
  if (!current) {
    throw new Error('Invalid expiry date');
  }

  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const day = current.getUTCDate();

  if (billingCycle === 'monthly') {
    const nextMonthTotal = month + 1;
    const targetYear = year + Math.floor(nextMonthTotal / 12);
    const targetMonth = nextMonthTotal % 12;
    const clampedDay = Math.min(day, daysInUtcMonth(targetYear, targetMonth));
    return new Date(Date.UTC(targetYear, targetMonth, clampedDay));
  }

  if (billingCycle === 'yearly') {
    const targetYear = year + 1;
    const clampedDay = Math.min(day, daysInUtcMonth(targetYear, month));
    return new Date(Date.UTC(targetYear, month, clampedDay));
  }

  throw new Error(`Cannot advance billing cycle: ${billingCycle}`);
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
