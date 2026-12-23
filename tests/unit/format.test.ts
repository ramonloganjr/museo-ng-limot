import { describe, expect, it } from 'vitest';
import { fileSize, formatDate, howMany, monthName, plural } from '../../src/i18n/format.ts';
import { pieces } from '../../src/i18n/text.ts';

describe('counts in English', () => {
  it('says one case, not one cases', () => {
    expect([0, 1, 2, 1234].map((n) => howMany(n, 'case'))).toEqual(['0 cases', '1 case', '2 cases', '1,234 cases']);
    expect(howMany(1, 'person', 'people')).toBe('1 person');
    expect(plural(1, 'is', 'are')).toBe('is');
  });
});
describe('the size of a download', () => {
  it('never says less than the file weighs, and changes to MB before four digits', () => {
    expect([1, 1024, 1025, 999 * 1024].map(fileSize)).toEqual(['1 KB', '1 KB', '2 KB', '999 KB']);
    expect([999 * 1024 + 1, 1048576, 1048577, 1571000].map(fileSize)).toEqual(['1.0 MB', '1.0 MB', '1.1 MB', '1.5 MB']);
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

describe('where a line may break', () => {
  it('breaks a long pair after the stroke, and a case number after its hyphen', () => {
    expect(pieces('Request for Complaint/Case Information')).toEqual(['Request for Complaint/', 'Case Information']);
    expect(pieces('HALIMBAWA-0140')).toEqual(['HALIMBAWA-', '0140']);
  });
  it('leaves words, dates, and amounts whole', () => {
    for (const whole of ['isa-isa', '₱1,500,000', '12/18', 'Marso 18, 2014']) expect(pieces(whole)).toEqual([whole]);
  });
  it('loses no letter', () => {
    const text = 'Desisyon sa HALIMBAWA-0140 at 0141, Complaint/Case, 2009-2011';
    expect(pieces(text).join('')).toBe(text);
  });
});
