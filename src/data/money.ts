import type { Amount, AmountType, AmountValue, Cpi } from './schema.ts';

export type Total = {
  type: AmountType;
  min: number;
  max: number;
  /** Records that were added. */
  counted: number;
  /** Records with no known value. Reported, never treated as zero. */
  unknown: number;
  /** Records left out because they describe money already counted. */
  overlapping: number;
};

/** Adds one amount type at a time. There is no way to ask this function for a mixed total. */
export function totalOf(type: AmountType, amounts: Pick<Amount, 'type' | 'value' | 'countInTotals'>[]): Total {
  const total: Total = { type, min: 0, max: 0, counted: 0, unknown: 0, overlapping: 0 };
  for (const a of amounts) {
    if (a.type !== type) continue;
    if (!a.countInTotals) total.overlapping++;
    else if (a.value.kind === 'unknown') total.unknown++;
    else {
      total.counted++;
      total.min += a.value.kind === 'exact' ? a.value.pesos : a.value.min;
      total.max += a.value.kind === 'exact' ? a.value.pesos : a.value.max;
    }
  }
  return total;
}

export type Adjusted = { min: number; max: number; fromYear: number; toYear: number; baseYear: number };

/** Converts to the latest full year PSA has published. Returns null when a year is not in the series. */
export function adjustForInflation(value: AmountValue, date: string, cpi: Cpi): Adjusted | null {
  if (value.kind === 'unknown') return null;
  const fromYear = Number(date.slice(0, 4));
  const toYear = Math.max(...Object.keys(cpi.values).map(Number));
  const from = cpi.values[String(fromYear)];
  const to = cpi.values[String(toYear)];
  if (!from || !to || fromYear >= toYear) return null;
  const apply = (pesos: number) => Math.round((pesos * to) / from);
  return {
    min: apply(value.kind === 'exact' ? value.pesos : value.min),
    max: apply(value.kind === 'exact' ? value.pesos : value.max),
    fromYear,
    toYear,
    baseYear: cpi.baseYear,
  };
}
