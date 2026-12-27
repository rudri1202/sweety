import { describe, expect, it } from 'vitest';
import { getReportRange, isValidDate, todayIn } from '../src/lib/dates.js';

describe('getReportRange', () => {
  it('matches the examples in the assignment', () => {
    expect(getReportRange('daily', '2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' });
    expect(getReportRange('month-to-date', '2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' });
    expect(getReportRange('monthly', '2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  it('goes back a year when the selected month is January', () => {
    expect(getReportRange('monthly', '2027-01-31')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });

  it('handles leap years', () => {
    expect(getReportRange('monthly', '2028-03-31').to).toBe('2028-02-29');
    expect(getReportRange('monthly', '2026-03-31').to).toBe('2026-02-28');
  });
});

describe('isValidDate', () => {
  it.each(['2026-02-30', '2026-13-01', '15-10-2026', '', undefined, 20261015])('rejects %s', (value) => {
    expect(isValidDate(value)).toBe(false);
  });

  it('accepts a real date', () => expect(isValidDate('2028-02-29')).toBe(true));
});

it('todayIn uses the local calendar day, not the UTC one', () => {
  const lateEveningUtc = new Date('2026-10-15T20:00:00Z');
  expect(todayIn('UTC', lateEveningUtc)).toBe('2026-10-15');
  expect(todayIn('Asia/Kolkata', lateEveningUtc)).toBe('2026-10-16');
});
