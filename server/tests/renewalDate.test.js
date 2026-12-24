import {
  toUtcDateOnly,
  formatUtcDateOnly,
  computeRenewalStatus,
  advanceExpiryDate,
  escapeRegex,
} from '../src/utils/renewalDate.js';

describe('renewalDate utilities', () => {
  const refToday = new Date('2026-12-24T18:30:00Z');

  test('status boundaries: yesterday, today, day 30, day 31', () => {
    expect(computeRenewalStatus('2026-12-23', refToday)).toBe('expired');
    expect(computeRenewalStatus('2026-12-24', refToday)).toBe('due-soon');
    expect(computeRenewalStatus('2027-01-23', refToday)).toBe('due-soon');
    expect(computeRenewalStatus('2027-01-24', refToday)).toBe('active');
  });

  test('toUtcDateOnly normalizes to UTC midnight and rejects impossible calendar dates', () => {
    const normalized = toUtcDateOnly('2026-12-25');
    expect(normalized.toISOString()).toBe('2026-12-25T00:00:00.000Z');
    expect(toUtcDateOnly('2026-02-30')).toBeNull();
    expect(toUtcDateOnly('not-a-date')).toBeNull();
  });

  test('advanceExpiryDate handles monthly month-end clamping and year rollover', () => {
    expect(formatUtcDateOnly(advanceExpiryDate('2026-01-31', 'monthly'))).toBe('2026-02-28');
    expect(formatUtcDateOnly(advanceExpiryDate('2024-01-31', 'monthly'))).toBe('2024-02-29');
    expect(formatUtcDateOnly(advanceExpiryDate('2026-03-31', 'monthly'))).toBe('2026-04-30');
    expect(formatUtcDateOnly(advanceExpiryDate('2026-12-31', 'monthly'))).toBe('2027-01-31');
    expect(formatUtcDateOnly(advanceExpiryDate('2026-05-15', 'monthly'))).toBe('2026-06-15');
  });

  test('advanceExpiryDate handles yearly and leap-day clamping', () => {
    expect(formatUtcDateOnly(advanceExpiryDate('2026-06-10', 'yearly'))).toBe('2027-06-10');
    expect(formatUtcDateOnly(advanceExpiryDate('2024-02-29', 'yearly'))).toBe('2025-02-28');
  });

  test('advanceExpiryDate throws for one-time billing cycle', () => {
    expect(() => advanceExpiryDate('2026-06-10', 'one-time')).toThrow(/one-time/i);
  });

  test('escapeRegex escapes special regex characters safely', () => {
    expect(escapeRegex('a+b(test).com?[1]*^$')).toBe('a\\+b\\(test\\)\\.com\\?\\[1\\]\\*\\^\\$');
  });
});
