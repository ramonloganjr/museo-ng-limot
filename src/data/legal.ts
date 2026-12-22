/** Legal state and clocks. Everything here is computed from outcomes. Nothing is typed by hand. */
import type { Charge, Outcome } from './schema.ts';

export const LEGAL_STATUSES = ['accused', 'charged', 'convicted', 'acquitted', 'dismissed'] as const;
export type LegalStatus = (typeof LEGAL_STATUSES)[number];

export type ChargeState = {
  status: LegalStatus;
  /** True only when no court can change the result any more. */
  final: boolean;
  onAppeal: boolean;
  appealOpen: boolean;
  finalOn: string | null;
  current: Outcome | null;
  /** Earlier rulings that a later one replaced, oldest first. */
  earlier: Outcome[];
};

export function chargeState(charge: Pick<Charge, 'id' | 'stage'>, outcomes: Outcome[]): ChargeState {
  const own = outcomes.filter((o) => o.chargeId === charge.id).sort((a, b) => a.date.localeCompare(b.date));
  const current = own.at(-1) ?? null;
  return {
    status: current ? current.result : charge.stage === 'complaint' ? 'accused' : 'charged',
    final: current?.finality === 'final',
    onAppeal: current?.appeal === 'pending',
    appealOpen: current?.appeal === 'period-open',
    finalOn: current?.finalOn ?? null,
    current,
    earlier: own.slice(0, -1),
  };
}

const MANILA = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: '2-digit', day: '2-digit' });
/** The calendar date in Manila, whatever the visitor's own time zone is. */
export function manilaToday(now: Date = new Date()): string {
  // Built from named parts. How a language orders and separates a date is its own business, and browsers change it.
  const part = Object.fromEntries(MANILA.formatToParts(now).map((p) => [p.type, p.value]));
  return `${part['year']}-${part['month']}-${part['day']}`;
}

/** Whole calendar days. Both sides are read as plain dates, so clock changes cannot add or drop a day. */
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export const STALE_AFTER_DAYS = 90;
export const isStale = (lastVerified: string, today: string): boolean => daysBetween(lastVerified, today) > STALE_AFTER_DAYS;

export type CaseClock = {
  startedOn: string;
  stoppedOn: string | null;
  days: number;
  running: boolean;
  onAppeal: boolean;
  finalCount: number;
  total: number;
};

/**
 * Runs from the first filing in court until every filed charge is final.
 * A complaint is not a court case yet, so it never starts the clock.
 */
export function caseClock(charges: Charge[], outcomes: Outcome[], today: string): CaseClock | null {
  const filed = charges.filter((c) => c.stage === 'filed');
  if (filed.length === 0) return null;
  const states = filed.map((c) => chargeState(c, outcomes));
  const finals = states.filter((s) => s.final);
  const startedOn = filed.map((c) => c.filingDate).sort()[0]!;
  const stoppedOn = finals.length === filed.length ? finals.map((s) => s.finalOn!).sort().at(-1)! : null;
  return {
    startedOn,
    stoppedOn,
    days: daysBetween(startedOn, stoppedOn ?? today),
    running: stoppedOn === null,
    onAppeal: states.some((s) => s.onAppeal),
    finalCount: finals.length,
    total: filed.length,
  };
}
