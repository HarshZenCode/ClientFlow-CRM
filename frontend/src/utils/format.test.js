import { describe, expect, it } from 'vitest';
import { formatMoney, humanize, percent, initials } from './format.js';

describe('formatting helpers', () => {
  it('formats INR amounts without decimals', () => {
    expect(formatMoney(75000)).toMatch(/75,000/);
  });

  it('shows a dash for missing money values', () => {
    expect(formatMoney(null)).toBe('—');
  });

  it('humanises enum values', () => {
    expect(humanize('NEW_OPPORTUNITY')).toBe('New Opportunity');
    expect(humanize('SALES_REP')).toBe('Sales Rep');
  });

  it('formats percentages to one decimal place', () => {
    expect(percent(33.333)).toBe('33.3%');
    expect(percent(null)).toBe('—');
  });

  it('derives initials from a full name', () => {
    expect(initials('Rahul Sharma')).toBe('RS');
    expect(initials('')).toBe('?');
  });
});
