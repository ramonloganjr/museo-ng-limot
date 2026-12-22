import { describe, expect, it } from 'vitest';
import { formatDate, howMany, monthName, plural } from '../../src/i18n/format.ts';

describe('counts in English', () => {
  it('says one case, not one cases', () => {
    expect([0, 1, 2, 1234].map((n) => howMany(n, 'case'))).toEqual(['0 cases', '1 case', '2 cases', '1,234 cases']);
    expect(howMany(1, 'person', 'people')).toBe('1 person');
    expect(plural(1, 'is', 'are')).toBe('is');
  });
});
describe('dates', () => {
  it('shows only what the record has', () => {
    expect(formatDate('2014', 'fil')).toBe('2014');
    expect(formatDate('2014-03', 'fil')).toBe('Marso 2014');
    expect(formatDate('2014-03-18', 'fil')).toBe('Marso 18, 2014');
    expect([monthName('2014-03-18', 'fil'), monthName('2014-12', 'en')]).toEqual(['Marso', 'December']);
  });
});
