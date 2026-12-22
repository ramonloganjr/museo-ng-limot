import { describe, expect, it } from 'vitest';
import { caseClock, chargeState, daysBetween, isStale, manilaToday } from '../../src/data/legal.ts';
import { loadContent } from '../../src/data/load.ts';

const content = loadContent('content');
const file = (id: string) => content.files.find((f) => f.case.id === id)!;
const state = (caseId: string, chargeId: string) => {
  const f = file(caseId);
  return chargeState(f.charges.find((c) => c.id === chargeId)!, f.outcomes);
};
const clock = (id: string, today = '2026-12-22') => caseClock(file(id).charges, file(id).outcomes, today);

describe('status per person and per charge', () => {
  it('keeps a conviction and an acquittal of the same person apart', () => {
    expect(state('binhi', 'c-binhi-1')).toMatchObject({ status: 'convicted', final: false, onAppeal: true });
    expect(state('binhi', 'c-binhi-2')).toMatchObject({ status: 'acquitted', final: true, onAppeal: false });
  });
  it('uses the latest ruling when an appeal reverses a conviction, and keeps the earlier one', () => {
    const s = state('tulay', 'c-tulay-2');
    expect(s).toMatchObject({ status: 'acquitted', final: true });
    expect(s.earlier.map((o) => o.result)).toEqual(['convicted']);
  });
  it('separates accused from charged', () => {
    expect(state('gamot', 'c-gamot-1').status).toBe('accused');
    expect(state('gamot', 'c-gamot-2').status).toBe('charged');
  });
  it('reads a dismissal as a dismissal, not an acquittal', () => {
    expect(state('upuan', 'c-upuan-1')).toMatchObject({ status: 'dismissed', final: true });
  });
  it('does not depend on the order outcomes are written in', () => {
    const f = file('tulay');
    expect(chargeState(f.charges[0]!, [...f.outcomes].reverse())).toEqual(chargeState(f.charges[0]!, f.outcomes));
  });
});

describe('Orasan ng Hustisya', () => {
  it('keeps running while a decision is on appeal', () => {
    expect(clock('parola')).toMatchObject({ running: true, onAppeal: true, stoppedOn: null, finalCount: 0, total: 2 });
    expect(clock('parola', '2026-12-23')!.days).toBe(clock('parola')!.days + 1);
  });
  it('stops on the day the last charge became final', () => {
    expect(clock('tulay')).toMatchObject({ running: false, startedOn: '1999-08-09', stoppedOn: '2012-02-28', finalCount: 3, total: 3 });
    expect(clock('tulay', '2030-01-01')!.days).toBe(clock('tulay')!.days);
  });
  it('stops for a final dismissal too', () => {
    expect(clock('upuan')).toMatchObject({ running: false, stoppedOn: '2016-10-28' });
  });
  it('stays running when some charges are final and others are not', () => {
    expect(clock('binhi')).toMatchObject({ running: true, finalCount: 5, total: 7 });
  });
  it('does not count a complaint that has not reached a court', () => {
    expect(clock('gamot')).toMatchObject({ total: 1, startedOn: '2024-11-05' });
    const f = file('gamot');
    expect(caseClock(f.charges.filter((c) => c.stage === 'complaint'), [], '2026-12-22')).toBeNull();
  });
});

describe('Manila dates', () => {
  it('turns over at midnight in Manila, not in the visitor’s zone', () => {
    expect(manilaToday(new Date('2026-12-21T15:59:59Z'))).toBe('2026-12-21');
    expect(manilaToday(new Date('2026-12-21T16:00:00Z'))).toBe('2026-12-22');
    expect(manilaToday(new Date('2027-01-01T00:00:00Z'))).toBe('2027-01-01');
  });
  it('counts calendar days across leap years and foreign clock changes', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetween('2025-02-28', '2025-03-01')).toBe(1);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(daysBetween('2026-12-22', '2026-12-22')).toBe(0);
  });
  it('marks a record stale after 90 days, not on day 90', () => {
    expect(isStale('2026-01-01', '2026-04-01')).toBe(false);
    expect(isStale('2026-01-01', '2026-04-02')).toBe(true);
  });
});
