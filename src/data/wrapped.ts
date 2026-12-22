/**
 * "Limot Wrapped". One year, counted from the records. Nothing here is typed by hand,
 * and nobody is ranked: it counts waiting, rulings, and the museum's own mistakes.
 */
import { daysBetween, type LegalStatus } from './legal.ts';
import type { CaseFile, Charge, Correction, Outcome } from './schema.ts';

export type Wrapped = {
  year: number;
  /** The last day counted: December 31, or today when the year is not over. */
  asOf: string;
  partial: boolean;
  /** Cases already in court when the year began, with no final result for every charge. */
  open: CaseFile[];
  /** Charges that had no final result at some point in the year. The total behind every other number. */
  charges: number;
  rulings: number;
  /** One entry per kind of result that happened. */
  results: { result: Extract<LegalStatus, 'convicted' | 'acquitted' | 'dismissed'>; n: number }[];
  ruledIn: CaseFile[];
  filed: number;
  filedIn: CaseFile[];
  final: number;
  finalIn: CaseFile[];
  /** The case that had been running longest on the last day counted. */
  longest: { file: CaseFile; days: number; from: string } | null;
  corrections: Correction[];
};

const finalBy = (charge: Charge, outcomes: Outcome[], day: string) => outcomes.some((o) => o.chargeId === charge.id && o.finality === 'final' && o.finalOn! <= day);

export function wrapped(year: number, files: CaseFile[], corrections: Correction[], today: string): Wrapped {
  const [first, last] = [`${year}-01-01`, `${year}-12-31`];
  const asOf = today < last ? today : last;
  const eve = `${year - 1}-12-31`;
  const during = (day: string | null) => day !== null && day >= first && day <= asOf;
  /** Charges in court by one day that still had no final result on it. */
  const waiting = (f: CaseFile, day: string) => f.charges.filter((c) => c.stage === 'filed' && c.filingDate <= day && !finalBy(c, f.outcomes, day));
  const filed = (f: CaseFile) => f.charges.filter((c) => c.stage === 'filed' && during(c.filingDate));
  const ruled = (f: CaseFile) => f.outcomes.filter((o) => during(o.date));
  const done = (f: CaseFile) => f.outcomes.filter((o) => during(o.finalOn));
  const count = (list: (f: CaseFile) => unknown[]) => files.reduce((n, f) => n + list(f).length, 0);
  const touched = (list: (f: CaseFile) => unknown[]) => files.filter((f) => list(f).length > 0);
  const running = files.filter((f) => waiting(f, asOf).length > 0).map((file) => {
    const from = file.charges.filter((c) => c.stage === 'filed').map((c) => c.filingDate).sort()[0]!;
    return { file, from, days: daysBetween(from, asOf) };
  });
  const rulings = files.flatMap(ruled);
  return {
    year,
    asOf,
    partial: asOf < last,
    open: touched((f) => waiting(f, eve)),
    charges: count((f) => waiting(f, eve)) + count(filed),
    rulings: rulings.length,
    results: (['convicted', 'acquitted', 'dismissed'] as const).map((result) => ({ result, n: rulings.filter((o) => o.result === result).length })).filter((r) => r.n > 0),
    ruledIn: touched(ruled),
    filed: count(filed),
    filedIn: touched(filed),
    final: count(done),
    finalIn: touched(done),
    longest: running.sort((a, b) => b.days - a.days)[0] ?? null,
    corrections: corrections.filter((c) => during(c.date)),
  };
}

/** This year and up to two before it, newest first, as long as a case was in court then. */
export const wrappedYears = (files: CaseFile[], corrections: Correction[], today: string): Wrapped[] => {
  const now = Number(today.slice(0, 4));
  return [now, now - 1, now - 2].map((y) => wrapped(y, files, corrections, today)).filter((w) => w.charges > 0);
};
