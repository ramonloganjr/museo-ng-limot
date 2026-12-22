/** "The Unbuilt Wing": how many of one thing an amount would have paid for. */
import type { Amount, AmountType, CaseFile, Cpi } from './schema.ts';

/** Strongest record first. An allegation or a charge is not a finding, so neither is ever turned into a building. */
const PROVEN: AmountType[] = ['court-established', 'audited'];

/** One exact amount per case, from the strongest record that has one. */
export function wingAmount(file: Pick<CaseFile, 'amounts'>): Amount | null {
  for (const type of PROVEN) {
    const found = file.amounts.filter((a) => a.type === type && a.countInTotals && a.value.kind === 'exact');
    if (found.length) return found.sort((a, b) => exact(b) - exact(a))[0]!;
  }
  return null;
}
const exact = (a: Pick<Amount, 'value'>): number => (a.value.kind === 'exact' ? a.value.pesos : 0);

export type Unbuilt = { count: number; pesos: number; then: number; fromYear: number; toYear: number; adjusted: boolean };

/**
 * Moves the amount to the price level of the year of the unit cost, then divides and rounds down.
 * When the price index has no value for one of the years, nothing is adjusted and the page says so.
 */
export function unbuilt(amount: Pick<Amount, 'value' | 'date'>, unit: { pesos: number; year: number }, cpi: Pick<Cpi, 'values'>): Unbuilt {
  const then = exact(amount);
  const fromYear = Number(amount.date.slice(0, 4));
  const from = cpi.values[String(fromYear)];
  const to = cpi.values[String(unit.year)];
  const adjusted = Boolean(from && to) && fromYear !== unit.year;
  const pesos = adjusted ? Math.round((then * to!) / from!) : then;
  return { count: Math.floor(pesos / unit.pesos), pesos, then, fromYear, toYear: unit.year, adjusted };
}
