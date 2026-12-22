import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/data/load.ts';
import type { Amount } from '../../src/data/schema.ts';
import { unbuilt, wingAmount } from '../../src/data/wing.ts';

const content = loadContent('content');
const amount = (type: Amount['type'], pesos: number | null, more: Partial<Amount> = {}) =>
  ({ ...content.files[0]!.amounts[0]!, type, value: pesos === null ? { kind: 'unknown' } : { kind: 'exact', pesos }, countInTotals: true, date: '2010', ...more }) as Amount;

describe('the Unbuilt Wing', () => {
  it('uses the strongest record, never the largest', () => {
    expect(wingAmount({ amounts: [amount('audited', 900), amount('court-established', 500), amount('charged', 700)] })!.type).toBe('court-established');
  });
  it('never turns an allegation, a charge, a range, or an unknown amount into a building', () => {
    expect(wingAmount({ amounts: [amount('alleged', 1_000_000), amount('charged', 1_000_000), amount('audited', null), amount('court-established', null, { value: { kind: 'range', min: 1, max: 9 } })] })).toBeNull();
  });
  it('leaves out money that another record already covers', () => {
    expect(wingAmount({ amounts: [amount('court-established', 900, { countInTotals: false }), amount('audited', 700)] })!.type).toBe('audited');
  });
  it('moves the amount to the year of the unit cost, then rounds down', () => {
    const r = unbuilt(amount('audited', 1000), { pesos: 300, year: 2024 }, { values: { '2010': 50, '2024': 100 } });
    expect(r).toMatchObject({ pesos: 2000, count: 6, adjusted: true, fromYear: 2010, toYear: 2024 });
  });
  it('says when nothing was adjusted, because the index has no such year', () => {
    expect(unbuilt(amount('audited', 1000), { pesos: 300, year: 2024 }, { values: { '2024': 100 } })).toMatchObject({ pesos: 1000, count: 3, adjusted: false });
  });
  it('agrees with a hand calculation on the sample data', () => {
    const file = content.files.find((f) => f.case.id === 'upuan')!;
    const room = content.unitCosts.items.find((u) => u.id === 'silid-aralan')!;
    const a = wingAmount(file)!;
    const { values } = content.cpi;
    const y = a.date.slice(0, 4);
    expect(a.value).toEqual({ kind: 'exact', pesos: 96_000_000 });
    expect(unbuilt(a, room, content.cpi).count).toBe(Math.floor((96_000_000 * values['2024']!) / values[y]! / 3_200_000));
  });
});
