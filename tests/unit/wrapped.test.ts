import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/data/load.ts';
import { wrapped, wrappedYears } from '../../src/data/wrapped.ts';

const { files, corrections } = loadContent('content');
const TODAY = '2026-12-22';
const year = (y: number, today = TODAY) => wrapped(y, files, corrections, today);

describe('Limot Wrapped', () => {
  it('counts every ruling of the year, acquittals beside convictions', () => {
    const w = year(2024);
    expect([w.rulings, w.results]).toEqual([5, [{ result: 'convicted', n: 3 }, { result: 'acquitted', n: 2 }]]);
    expect(w.filed).toBe(1);
    expect(w.final).toBe(4);
  });
  it('counts charges that could still move, so the total is never the whole museum', () => {
    // 2024 began with 6 of 7 seed charges and both lighthouse charges open. One medicine charge was filed in November.
    expect(year(2024).charges).toBe(9);
    expect(year(2026).charges).toBe(5);
  });
  it('says zero when a year had no ruling', () => expect([year(2026).rulings, year(2026).results]).toEqual([0, []]));
  it('stops at today in a year that is not over', () => {
    expect(year(2026)).toMatchObject({ asOf: TODAY, partial: true });
    expect(year(2025)).toMatchObject({ asOf: '2025-12-31', partial: false });
    expect(year(2024, '2024-06-01').rulings).toBe(0);
  });
  it('measures the longest case to the last day counted, not to today', () => {
    expect(year(2024).longest).toMatchObject({ from: '2014-03-18', days: 3941 });
    expect(year(2026).longest!.file.case.id).toBe('binhi');
  });
  it('sees a case as open in a year before its later result', () => {
    expect(year(2011).open.map((f) => f.case.id).sort()).toEqual(['tulay', 'upuan']);
    expect(year(2013).open.map((f) => f.case.id)).toEqual(['upuan']);
  });
  it('lists only corrections made in the year', () => expect([year(2026).corrections.length, year(2025).corrections.length]).toEqual([1, 0]));
  it('offers three years at most, newest first, and none without a case in court', () => {
    expect(wrappedYears(files, corrections, TODAY).map((w) => w.year)).toEqual([2026, 2025, 2024]);
    expect(wrappedYears([], corrections, TODAY)).toEqual([]);
  });
});
