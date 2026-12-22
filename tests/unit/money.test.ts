import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/data/load.ts';
import { lifetime, parseBirthYear, type LifetimeCase } from '../../src/data/lifetime.ts';
import { adjustForInflation, totalOf } from '../../src/data/money.ts';
import { chargeState } from '../../src/data/legal.ts';

const content = loadContent('content');
const amounts = (id: string) => content.files.find((f) => f.case.id === id)!.amounts;
const all: LifetimeCase[] = content.files.map((f) => ({
  slug: f.case.slug, title: f.case.title.en,
  from: Number(f.case.dateRanges[0]!.from.slice(0, 4)), to: Number(f.case.dateRanges.at(-1)!.to?.slice(0, 4)) || null,
  charges: f.charges.map((c) => chargeState(c, f.outcomes)), amounts: f.amounts,
}));

describe('totals', () => {
  it('counts overlapping money once', () => {
    const t = totalOf('audited', amounts('binhi'));
    expect(t).toMatchObject({ min: 200_000_000, max: 200_000_000, counted: 1, overlapping: 6 });
  });
  it('never mixes amount types', () => {
    const by = (t: Parameters<typeof totalOf>[0]) => totalOf(t, amounts('binhi')).max;
    expect([by('alleged'), by('audited'), by('charged'), by('court-established')]).toEqual([140_000_000, 200_000_000, 178_000_000, 38_000_000]);
  });
  it('reports an unknown amount as unknown, not zero', () => {
    expect(totalOf('alleged', amounts('gamot'))).toEqual({ type: 'alleged', min: 0, max: 0, counted: 0, unknown: 1, overlapping: 0 });
  });
  it('keeps a range as a range', () => {
    expect(totalOf('alleged', amounts('parola'))).toMatchObject({ min: 61_000_000, max: 74_000_000 });
  });
});

describe('inflation', () => {
  it('uses the PSA series and names both years', () => {
    const a = adjustForInflation({ kind: 'exact', pesos: 1_000_000 }, '2018', content.cpi)!;
    expect(a).toMatchObject({ fromYear: 2018, toYear: 2025, baseYear: 2018, min: 1_281_917 });
  });
  it('refuses to guess for unknown amounts or missing years', () => {
    expect(adjustForInflation({ kind: 'unknown' }, '2010', content.cpi)).toBeNull();
    expect(adjustForInflation({ kind: 'exact', pesos: 1 }, '1900', content.cpi)).toBeNull();
    expect(adjustForInflation({ kind: 'exact', pesos: 1 }, '2026', content.cpi)).toBeNull();
  });
});

describe('Sa Panahon Mo', () => {
  it('leaves out acts that ended before the visitor was born', () => {
    expect(lifetime(1998, all).cases.map((c) => c.slug)).not.toContain('multo-sa-payroll');
    expect(lifetime(1991, all).cases).toHaveLength(6);
  });
  it('includes acts still under way at birth and says so', () => {
    const l = lifetime(1996, all);
    expect(l.cases.map((c) => c.slug)).toContain('tulay-na-walang-ilog');
    expect(l.startedBefore).toBe(1);
  });
  it('gives final convictions with their denominators', () => {
    const l = lifetime(1988, all);
    expect({ cases: l.cases.length, convictedCases: l.casesWithFinalConviction, charges: l.charges, complaints: l.complaints, final: l.finalConvictions }).toEqual({ cases: 6, convictedCases: 3, charges: 17, complaints: 1, final: 4 });
  });
  it('does not count a conviction that is on appeal', () => {
    expect(lifetime(2018, all).finalConvictions).toBe(0);
  });
  it('explains why a year cannot be used', () => {
    expect(parseBirthYear(' 1998 ', 2026)).toEqual({ ok: true, year: 1998 });
    expect(parseBirthYear('', 2026)).toEqual({ ok: false, reason: 'empty' });
    expect(parseBirthYear('98', 2026)).toEqual({ ok: false, reason: 'format' });
    expect(parseBirthYear('2027', 2026)).toEqual({ ok: false, reason: 'future' });
    expect(parseBirthYear('1949', 2026)).toEqual({ ok: false, reason: 'early' });
  });
});
