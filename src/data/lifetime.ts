/** Sa Panahon Mo. Runs in the visitor's browser. It takes a year and returns numbers, and it never talks to a network. */
import { totalOf, type Total } from './money.ts';
import type { AmountValue } from './schema.ts';
import { AMOUNT_TYPES, type AmountType } from './terms.ts';
import type { LegalStatus } from './legal.ts';

export type LifetimeCase = {
  slug: string;
  title: string;
  from: number;
  /** Null when the acts have no recorded end. */
  to: number | null;
  charges: { status: LegalStatus; final: boolean }[];
  amounts: { type: AmountType; value: AmountValue; countInTotals: boolean }[];
};

export type Lifetime = {
  cases: LifetimeCase[];
  /** Acts that were already under way when the visitor was born. */
  startedBefore: number;
  casesWithFinalConviction: number;
  /** Charges filed in court. This is the denominator. */
  charges: number;
  /** Complaints that have not reached a court. Never part of the denominator. */
  complaints: number;
  finalConvictions: number;
  totals: Total[];
};

export const FIRST_YEAR = 1950;

export function parseBirthYear(input: string, thisYear: number): { ok: true; year: number } | { ok: false; reason: 'empty' | 'format' | 'early' | 'future' } {
  const text = input.trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (!/^\d{4}$/.test(text)) return { ok: false, reason: 'format' };
  const year = Number(text);
  if (year > thisYear) return { ok: false, reason: 'future' };
  if (year < FIRST_YEAR) return { ok: false, reason: 'early' };
  return { ok: true, year };
}

export function lifetime(birthYear: number, all: LifetimeCase[]): Lifetime {
  const cases = all.filter((c) => c.to === null || c.to >= birthYear);
  const isFinalConviction = (c: { status: LegalStatus; final: boolean }) => c.final && c.status === 'convicted';
  const everyCharge = cases.flatMap((c) => c.charges);
  const charges = everyCharge.filter((c) => c.status !== 'accused');
  const amounts = cases.flatMap((c) => c.amounts);
  return {
    cases,
    startedBefore: cases.filter((c) => c.from < birthYear).length,
    casesWithFinalConviction: cases.filter((c) => c.charges.some(isFinalConviction)).length,
    charges: charges.length,
    complaints: everyCharge.length - charges.length,
    finalConvictions: charges.filter(isFinalConviction).length,
    totals: AMOUNT_TYPES.map((t) => totalOf(t, amounts)),
  };
}
