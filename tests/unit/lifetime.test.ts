import { describe, expect, it } from 'vitest';
import { lifetime, parseBirthYear, type LifetimeCase } from '../../src/data/lifetime.ts';

const peso = (pesos: number) => ({ kind: 'exact' as const, pesos });
const cases: LifetimeCase[] = [
  { slug: 'old', title: 'Old', from: 1988, to: 1991, charges: [{ status: 'convicted', final: true }, { status: 'acquitted', final: true }], amounts: [{ type: 'audited', value: peso(5), countInTotals: true }] },
  { slug: 'mid', title: 'Mid', from: 2009, to: 2011, charges: [{ status: 'convicted', final: false }, { status: 'accused', final: false }], amounts: [
    { type: 'audited', value: peso(200), countInTotals: true },
    { type: 'audited', value: peso(90), countInTotals: false },
    { type: 'alleged', value: { kind: 'range', min: 10, max: 30 }, countInTotals: true },
    { type: 'alleged', value: { kind: 'unknown' }, countInTotals: true },
  ] },
  { slug: 'open', title: 'Open', from: 2020, to: null, charges: [{ status: 'charged', final: false }], amounts: [] },
];

describe('Sa Panahon Mo', () => {
  it('includes a case that was already under way at birth, and says so', () => {
    const r = lifetime(2010, cases);
    expect(r.cases.map((c) => c.slug)).toEqual(['mid', 'open']);
    expect(r.startedBefore).toBe(1);
  });
  it('includes the last year of a case but not the year after', () => {
    expect(lifetime(1991, cases).cases.map((c) => c.slug)).toContain('old');
    expect(lifetime(1992, cases).cases.map((c) => c.slug)).not.toContain('old');
  });
  it('keeps a case with no recorded end for everyone born since', () => {
    expect(lifetime(2026, cases).cases.map((c) => c.slug)).toEqual(['open']);
  });
  it('counts only final convictions, over filed charges only', () => {
    const r = lifetime(1980, cases);
    expect(r).toMatchObject({ finalConvictions: 1, charges: 4, complaints: 1, casesWithFinalConviction: 1 });
  });
  it('never mixes amount types, counts overlap once, keeps ranges, and reports unknowns', () => {
    const by = Object.fromEntries(lifetime(1980, cases).totals.map((t) => [t.type, t]));
    expect(by['audited']).toMatchObject({ min: 205, max: 205, counted: 2, overlapping: 1, unknown: 0 });
    expect(by['alleged']).toMatchObject({ min: 10, max: 30, counted: 1, unknown: 1 });
    expect(by['charged']).toMatchObject({ counted: 0, unknown: 0 });
  });
  it.each([['', 'empty'], ['98', 'format'], ['19 8', 'format'], ['abcd', 'format'], ['1949', 'early'], ['2027', 'future']])('refuses "%s"', (input, reason) => {
    expect(parseBirthYear(input, 2026)).toEqual({ ok: false, reason });
  });
  it('accepts a year with stray spaces around it', () => {
    expect(parseBirthYear(' 1998 ', 2026)).toEqual({ ok: true, year: 1998 });
  });
});
