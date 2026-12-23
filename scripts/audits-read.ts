/**
 * The two readings behind content/reference/audits.json, and the rule that joins them.
 * Pure functions only, so tests can feed them small tables. scripts/fetch-audits.ts does the downloading.
 */
import type { AuditOpinion } from '../src/data/audits.ts';

/** RFC 4180: quoted fields may hold commas, quotes, and line breaks. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const body = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quoted) {
      if (c !== '"') field += c;
      else if (body[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head = [], ...data] = rows;
  return data.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]!])));
}

/** "Qualified" and "Modified" as the reports spell them, which includes "Qualfied", "Quaified", "Qualifie", and "Modifd". */
const Q = 'qu[a-z]*f[a-z]*';
const M = 'modif[a-z]*';
const SAYS: [RegExp, AuditOpinion][] = [
  [new RegExp(`\\bun(${Q}|${M})`), 'unmodified'],
  [new RegExp(`\\b${Q}`), 'qualified'],
  [/\badverse\b/, 'adverse'],
  [/\bdisclaimer\b/, 'disclaimer'],
  // "No Opinion", "None", "N/A", "Management Letter" (sent when there was no opinion to give), "Ongoing Audit".
  [/^(no|none|n a|management|ongoing|not audited)\b/, 'none'],
];
/** What the words in the report mean. `null` when they name two opinions, or only "Modified", which can be any of three. Such a row is never shown. */
export function opinionOf(words: string): AuditOpinion | null {
  const w = words.toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const [one, two] = SAYS.filter(([re]) => re.test(w)).map(([, o]) => o);
  return !one || two || (one === 'unmodified' && new RegExp(`\\b${M}`).test(w)) ? null : one;
}

const SHORT: [RegExp, string][] = [
  [/\bsta\b/g, 'santa'], [/\bsto\b/g, 'santo'], [/\bst\b/g, 'saint'], [/\bgen\b/g, 'general'], [/\bpres\b/g, 'president'], [/\bgov\b/g, 'governor'], [/\bsen\b/g, 'senator'], [/\bhji\b/g, 'hadji'], [/\bmt\b/g, 'mountain'],
  [/\b(city|municipality|province|island garden|science) of\b/g, ' '], [/\b(capital|city|province)\b/g, ' '],
];
/** One spelling for comparing names: no accents, no marks, no "City of". */
export function nameKey(name: string): string {
  let s = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^\s*\d{1,3}\s*[.)]/, ' ').replace(/[^a-z0-9]+/g, ' ');
  for (const [from, to] of SHORT) s = s.replace(from, to);
  return s.replace(/ /g, '');
}

export type Kind = 'province' | 'city' | 'town';
/** `kinds` has two entries for a town that became a city between 2017 and 2025. `list` is the province whose list it stands in. */
export type Place = { code: string; name: string; kinds: Kind[]; list: string; region: string; keys: string[] };
/** One line of the report: what it prints, and where. `after` holds what follows the name in its column, because long names wrap. */
export type Printed = { page: number; name: string; after: string[]; words: string; section: Kind | 'other' | null };

const WORD = new RegExp(`((?:Un)?(?:${Q}|${M})|Adverse|Disclaimer|No\\s+Opinion|No\\s+Audit|No\\b|None\\b|N/A\\b|Management|Not\\s+Audited|Ongoing\\s+Audit)`, 'gi');
/** The rest of an opinion that wrapped to the next line: "Qualified /" and then "Modified", "No" and then "Opinion", "Management" and then "Letter". */
function wrapped(words: string, next: string): string | undefined {
  const n = next.trimStart();
  if (/^\//.test(n) || /\/$/.test(words)) return new RegExp(`^/?\\s*((?:Un)?(?:${Q}|${M}))`, 'i').exec(n)?.[1];
  if (/(^No|\bof|^Disclaimer)$/i.test(words)) return /^(of\s+Opinion|of|Audit\s+Opinion|Audit|Opinion)\b/i.exec(n)?.[1];
  return /^Management$/i.test(words) ? /^Letter\b/i.exec(n)?.[0] : undefined;
}
/** Also "Municipalities of Marinduque", which can reach past its column and lose its end, and "Municipalites". */
const SECTION = /^(?:provinces?|cit(?:y|ies)|component units?|municipalit(?:y|i?es)(?:\s+(?:of|in)\b.*)?)\s*:?$/i;
const sectionOf = (s: string): NonNullable<Printed['section']> => (/^prov/i.test(s) ? 'province' : /^cit/i.test(s) ? 'city' : /^mun/i.test(s) ? 'town' : 'other');
/** Schools and hospitals that a city runs stand among the places in some years. */
const OFFICE = /hospital|medical center|college|pamantasan|university/i;

/** Reads the table of opinions from the text of one report. The text keeps the columns, and a form feed ends each page. */
export function readReport(text: string): Printed[] {
  const out: Printed[] = [];
  let section: Printed['section'] = null;
  text.split('\f').forEach((page, at) => {
    const lines = page.split('\n');
    const head = lines.slice(0, 16).findIndex((l) => /\bLGU\b.*\bAUDIT\b/.test(l));
    if (head < 0) return;
    /** The heading "AUDIT OPINION" stands on one line or on two, and the words under it start a little to its left or right. */
    const heads = [lines[head]!.indexOf('AUDIT'), ...lines.slice(head, head + 3).map((l) => l.indexOf('OPINION'))].filter((c) => c >= 0);
    const column = Math.min(...heads);
    const opinion = (l: string): RegExpExecArray | undefined => [...l.matchAll(WORD)].find((m) => m.index >= column - 9 && m.index <= Math.max(...heads) + 8 && (m.index === 0 || /[\s/]/.test(l[m.index - 1]!)));
    /** `line` is where its opinion ends. A second line of it can only stand right under that. */
    let last: { row: Printed; column: number; line: number } | null = null;
    for (const [n, l] of lines.slice(head + 1).filter((l) => l.trim()).entries()) {
      const m = opinion(l);
      const left = l.slice(0, m ? m.index : Math.max(0, column - 1)).replace(/\s+/g, ' ').replace(/[\s/]+$/, '').trim();
      const rest: string | undefined = last && n === last.line + 1 && !/^\d/.test(left) ? wrapped(last.row.words, l.slice(Math.max(0, last.column - 3), last.column + 18)) : undefined;
      if (!m && SECTION.test(left)) {
        const next = sectionOf(left);
        // Some years print a province as a row, then its "Cities:" and "Municipalities:" under it. No heading says it is a province, so this does.
        const before = out.at(-1);
        if (before && !/^\d/.test(before.name) && !/\bof\b/i.test(left) && (next === 'city' || (next === 'town' && section !== 'city'))) before.section = 'province';
        section = next;
      } else if (last && rest) {
        last.row.words += ` ${rest}`;
        last.line = n;
        if (left) last.row.after.push(left);
      } else if (m && left) {
        last = { row: { page: at + 1, name: left, after: [], words: l.slice(m.index).split(/\s{2,}|[•]/)[0]!.trim(), section: /^province of\b/i.test(left) ? 'province' : section }, column: m.index, line: n };
        out.push(last.row);
      } else if (left && last && last.row.after.length < 3) last.row.after.push(left);
    }
  });
  return out.filter((r) => r.section !== 'other' && !OFFICE.test([r.name, ...r.after.slice(0, 2)].join(' ')));
}

/** The names one printed row could mean: its own line, then with each line that follows it in the same column. An older name may stand in brackets. */
const spellings = (r: Printed): string[] => r.after.reduce((all, more) => [...all, `${all.at(-1)} ${more}`], [r.name]);

/**
 * Says which place each printed row is. A name alone is not enough, because the country has many towns called San Jose.
 * The report lists places province by province, so of all readings the one that jumps least between provinces is taken.
 * A row gets two places when two readings are as good, and none when no name fits. Neither is ever shown as an opinion.
 */
export function identify(rows: Printed[], places: Place[]): Place[][] {
  const byKey = new Map<string, Place[]>();
  for (const p of places) for (const k of p.keys) byKey.set(k, [...(byKey.get(k) ?? []), p]);
  /** `near` is the last place that was read, so one unreadable row does not make the reader forget which province it is in. */
  type State = { place: Place | null; near: Place | null; own: number; before: number; after: number };
  // What a reading costs. A jump to another province costs 1, or 2 when that province is in another region.
  // Standing under the wrong heading costs a little less than a jump to another region and back, because a few reports leave a heading out.
  const WRONG_HEADING = 3.5;
  const SKIPPED = 12;
  const least = (costs: number[]) => costs.reduce((a, b) => Math.min(a, b), Infinity);
  const step = (a: State, b: State): number => {
    if (!b.place) return a.near === b.near ? 0 : Infinity;
    return !a.near ? 0.5 : a.near.list === b.place.list ? 0 : a.near.region === b.place.region ? 1 : 2;
  };
  const table: State[][] = [];
  for (const row of rows) {
    const names = spellings(row);
    const seen = new Map<Place, number>();
    // The longest spelling that is a real place wins: "Maguindanao / del Norte" is not "Maguindanao".
    names.forEach((n, long) => { for (const k of new Set([nameKey(n), nameKey(n.replace(/\([^)]*\)?/g, ' '))])) for (const p of byKey.get(k) ?? []) seen.set(p, long); });
    const said = /\bcity\b/i.test(row.name);
    const longest = Math.max(...seen.values());
    const own = (p: Place, long: number) => (longest - long) + (row.section === null || row.section === 'other' || p.kinds.includes(row.section) ? 0 : WRONG_HEADING) + (said && !p.kinds.includes('city') ? 3 : 0);
    const last = table.at(-1) ?? [{ place: null, near: null, own: 0, before: 0, after: 0 }];
    const now = [
      ...[...seen].map(([place, long]) => ({ place, near: place, own: own(place, long) })),
      ...[...new Set(last.map((s) => s.near))].map((near) => ({ place: null, near, own: SKIPPED })),
    ].map((s): State => { const full = { ...s, before: 0, after: 0 }; return { ...full, before: s.own + least(last.map((l) => l.before + step(l, full))) }; });
    // A jump costs 2 at most, so a reading that is more than 3 behind can never win again.
    const best = least(now.map((s) => s.before));
    table.push(now.filter((s) => s.before <= best + 3));
  }
  for (let i = table.length - 2; i >= 0; i--) for (const s of table[i]!) s.after = least(table[i + 1]!.map((n) => step(s, n) + n.own + n.after));
  return table.map((states) => {
    const best = least(states.map((s) => s.before + s.after));
    const good = states.filter((s) => s.before + s.after < best + 0.5).map((s) => s.place);
    return good.includes(null) ? [] : (good as Place[]);
  });
}

export type Shared = { page: number; name: string; words: string; code: string };
export type Kept = { place: Place; opinion: AuditOpinion; page: number };
export type Held = { place: Place | null; page: number; printed: string; prints: string; says: string; why: 'unclear-place' | 'unclear-opinion' | 'not-shared' | 'different' | 'two-answers' };

/**
 * The shared table was cut by column, so a name can carry leftovers in front ("Modi San Pablo", "Concepcion Corcuera")
 * or a heading behind it ("Tiwi CAMARINES NORTE"). The opinion on such a row is the one beside its last name.
 */
const names = (place: Place, said: string): boolean => {
  const words = said.replace(/(\s+[A-ZÑ-]{3,}(\s+[IVX]+)?)+\s*$/, '').split(/\s+/);
  return words.some((_, i) => place.keys.includes(nameKey(words.slice(i).join(' '))));
};

/** Keeps a row only when the report and the shared table agree on the place, the page, and the opinion. Everything else is held back, with the reason. */
export function reconcile(rows: Printed[], places: Place[][], shared: Shared[]): { kept: Kept[]; held: Held[] } {
  const held: Held[] = [];
  const agreed = new Map<Place, Kept[]>();
  const printed = new Map<Place, Set<AuditOpinion | null>>();
  const onPage = new Map<number, Shared[]>();
  for (const s of shared) onPage.set(s.page, [...(onPage.get(s.page) ?? []), s]);
  rows.forEach((row, i) => {
    const [place, other] = places[i]!;
    const hold = (why: Held['why'], says = '') => { for (const p of places[i]!.length ? places[i]! : [null]) held.push({ place: p, page: row.page, printed: [row.name, ...(p ? [] : row.after.slice(0, 1))].join(' '), prints: row.words, says, why }); };
    if (!place || other) return hold('unclear-place');
    const opinion = opinionOf(row.words);
    printed.set(place, (printed.get(place) ?? new Set()).add(opinion));
    if (!opinion) return hold('unclear-opinion');
    const same = (onPage.get(row.page) ?? []).filter((s) => (s.code ? s.code === place.code : names(place, s.name)));
    if (!same.length) return hold('not-shared');
    const differs = same.find((s) => opinionOf(s.words) !== opinion);
    if (differs) return hold('different', differs.words);
    agreed.set(place, [...(agreed.get(place) ?? []), { place, opinion, page: row.page }]);
  });
  const kept: Kept[] = [];
  for (const [place, all] of agreed) {
    // A few towns are printed twice, once under a neighbouring province. That is fine only when both rows say the same.
    if (printed.get(place)!.size === 1) kept.push(all[0]!);
    else held.push({ place, page: all[0]!.page, printed: place.name, prints: [...printed.get(place)!].join(' and '), says: '', why: 'two-answers' });
  }
  return { kept, held };
}
