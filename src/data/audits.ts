/** What an audit opinion can be, in the order the pages list them. The letter is how content/reference/audits.json writes it. */
export const AUDIT_OPINIONS = { unmodified: 'u', qualified: 'q', adverse: 'a', disclaimer: 'd', none: 'n' } as const;
export type AuditOpinion = keyof typeof AUDIT_OPINIONS;
/**
 * `held` means the two readings did not match, so no opinion is shown, only the page to look at.
 * `missing` means no opinion was found for the place. The reports leave some rows blank, or mark them with a star.
 */
export type AuditState = AuditOpinion | 'held' | 'missing';
export type AuditYear = { year: number; state: Exclude<AuditState, 'missing'>; page: number } | { year: number; state: 'missing'; page: null };

/** One mark per year: "q14" is a qualified opinion on page 14, "x21" is held, and "-" is missing. */
export const AUDIT_MARK = /^(?:-|[uqadnx][1-9]\d{0,2})$/;
const STATE: Record<string, Exclude<AuditState, 'missing'>> = { x: 'held', ...Object.fromEntries(Object.entries(AUDIT_OPINIONS).map(([k, v]) => [v, k as AuditOpinion])) };

export const stateOf = (mark: string): AuditState => STATE[mark[0]!] ?? 'missing';
export const readMarks = (marks: string, years: number[]): AuditYear[] =>
  marks.split(' ').map((m, i) => { const year = years[i]!; const state = stateOf(m); return state === 'missing' ? { year, state, page: null } : { year, state, page: Number(m.slice(1)) }; });
export const writeMark = (state: Exclude<AuditState, 'missing'>, page: number): string => `${state === 'held' ? 'x' : AUDIT_OPINIONS[state]}${page}`;

/** The name people use. Quezon City already says it is a city. */
export const placeName = (p: { kind: string; name: string }): string => (p.kind === 'city' && !/\bcity\b/i.test(p.name) ? `${p.name} City` : p.name);
export const slug = (text: string): string => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Where a place stands on its province's page. The province itself comes first, under a name no town has. */
export const PROVINCE = 'probinsya';
export const placeId = (p: { kind: string; name: string }): string => (p.kind === 'province' ? PROVINCE : slug(placeName(p)));

type Area = { places: { code: string; kind: string; name: string; marks: string }[] };
/** How many places got each opinion in one year. Only opinions that both readings agree on are counted. */
export function tally(areas: Area[], at: number): Record<AuditOpinion, number> {
  const n = Object.fromEntries(Object.keys(AUDIT_OPINIONS).map((k) => [k, 0])) as Record<AuditOpinion, number>;
  for (const a of areas) for (const p of a.places) { const s = stateOf(p.marks.split(' ')[at]!); if (s in n) n[s as AuditOpinion] += 1; }
  return n;
}
