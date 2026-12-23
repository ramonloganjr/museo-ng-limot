/** The public dataset: flat tables, one data dictionary, one version number. */
import { placeName, readMarks } from './audits.ts';
import { chargeState } from './legal.ts';
import type { Content } from './load.ts';
import type { SourceRef, Text } from './schema.ts';
import { plain } from '../i18n/text.ts';

type Cell = string | number | boolean | null;
type Column<R> = { name: string; type: 'text' | 'number' | 'boolean' | 'date' | 'list'; about: string; get: (r: R) => Cell };
export type Table = { name: string; about: string; columns: { name: string; type: string; about: string }[]; rows: Record<string, Cell>[] };

const refs = (r: SourceRef[]) => r.map((x) => `${x.sourceId}${x.page ? ` p. ${x.page}` : ''}${x.paragraph ? ` para. ${x.paragraph}` : ''}`).join('; ');
const table = <R>(name: string, about: string, rows: R[], columns: Column<R>[]): Table => ({
  name, about,
  columns: columns.map(({ get: _, ...c }) => c),
  rows: rows.map((r) => Object.fromEntries(columns.map((c) => [c.name, c.get(r)]))),
});

export function dataset(content: Content): Table[] {
  const files = content.files.filter((f) => f.case.status === 'published');
  return [
    table('cases', 'One row per case.', files.map((f) => f.case), [
      { name: 'case_id', type: 'text', about: 'Case ID, used in every other table', get: (c) => c.id },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: (c) => c.isSample },
      { name: 'title_fil', type: 'text', about: 'Title in Filipino', get: (c) => plain(c.title.fil) },
      { name: 'title_en', type: 'text', about: 'Title in English', get: (c) => plain(c.title.en) },
      { name: 'era', type: 'text', about: 'Decade the acts began', get: (c) => c.era },
      { name: 'acts_from', type: 'date', about: 'Earliest recorded date of the acts. May be a year or month only', get: (c) => c.dateRanges.map((r) => r.from).sort()[0]! },
      { name: 'acts_to', type: 'date', about: 'Latest recorded date of the acts. Empty when no end is recorded', get: (c) => (c.dateRanges.some((r) => !r.to) ? null : c.dateRanges.map((r) => r.to!).sort().at(-1)!) },
      { name: 'tricks', type: 'list', about: 'Trick IDs, separated by semicolons', get: (c) => c.tricks.join('; ') },
      { name: 'inclusion_reason', type: 'text', about: 'Which published criterion the case met, in English', get: (c) => plain(c.inclusionReason.en) },
      { name: 'last_verified', type: 'date', about: 'Last date an editor checked the record. Stale after 90 days', get: (c) => c.lastVerified },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: (c) => refs(c.sourceRefs) },
    ]),
    table('people', 'Public officials and people formally charged. No overall label is given to anyone.', files.flatMap((f) => f.people.map((p) => ({ p, id: f.case.id }))), [
      { name: 'person_id', type: 'text', about: 'Person ID', get: ({ p }) => p.id },
      { name: 'case_id', type: 'text', about: 'Case the person is charged in', get: ({ id }) => id },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: ({ p }) => p.isSample },
      { name: 'name', type: 'text', about: 'Name in the public record', get: ({ p }) => p.name },
      { name: 'role_en', type: 'text', about: 'Public role at the time, in English', get: ({ p }) => plain(p.role.en) },
      { name: 'role_from', type: 'date', about: 'Start of that role', get: ({ p }) => p.roleDates.from },
      { name: 'role_to', type: 'date', about: 'End of that role. Empty when still held', get: ({ p }) => p.roleDates.to },
      { name: 'reply_en', type: 'text', about: 'The person\'s own reply, in English', get: ({ p }) => (p.reply ? plain(p.reply.text.en) : null) },
      { name: 'reply_date', type: 'date', about: 'Date of the reply', get: ({ p }) => p.reply?.date ?? null },
    ]),
    table('charges', 'One row per person per charge, with its current legal state.', files.flatMap((f) => f.charges.map((c) => ({ c, s: chargeState(c, f.outcomes) }))), [
      { name: 'charge_id', type: 'text', about: 'Charge ID', get: ({ c }) => c.id },
      { name: 'case_id', type: 'text', about: 'Case ID', get: ({ c }) => c.caseId },
      { name: 'person_id', type: 'text', about: 'Person ID', get: ({ c }) => c.personId },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: ({ c }) => c.isSample },
      { name: 'offense_en', type: 'text', about: 'Offense as named in the record, in English', get: ({ c }) => plain(c.offense.en) },
      { name: 'stage', type: 'text', about: 'complaint: not in court. filed: in court', get: ({ c }) => c.stage },
      { name: 'court', type: 'text', about: 'Court or office handling it', get: ({ c }) => c.court },
      { name: 'docket', type: 'text', about: 'Docket number', get: ({ c }) => c.docket },
      { name: 'filing_date', type: 'date', about: 'Date filed, or date of the complaint', get: ({ c }) => c.filingDate },
      { name: 'status', type: 'text', about: 'accused, charged, convicted, acquitted, or dismissed. Computed from the outcomes table', get: ({ s }) => s.status },
      { name: 'is_final', type: 'boolean', about: 'True only when no court can change the result', get: ({ s }) => s.final },
      { name: 'on_appeal', type: 'boolean', about: 'True while an appeal is pending', get: ({ s }) => s.onAppeal },
      { name: 'final_on', type: 'date', about: 'Date the result became final', get: ({ s }) => s.finalOn },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: ({ c }) => refs(c.sourceRefs) },
    ]),
    table('outcomes', 'Every ruling on every charge, including ones a later ruling replaced.', files.flatMap((f) => f.outcomes), [
      { name: 'outcome_id', type: 'text', about: 'Outcome ID', get: (o) => o.id },
      { name: 'charge_id', type: 'text', about: 'Charge ID', get: (o) => o.chargeId },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: (o) => o.isSample },
      { name: 'result', type: 'text', about: 'convicted, acquitted, or dismissed', get: (o) => o.result },
      { name: 'date', type: 'date', about: 'Date of the ruling', get: (o) => o.date },
      { name: 'finality', type: 'text', about: 'final or not-final', get: (o) => o.finality },
      { name: 'final_on', type: 'date', about: 'Date it became final', get: (o) => o.finalOn },
      { name: 'appeal', type: 'text', about: 'none, period-open, pending, or resolved', get: (o) => o.appeal },
      { name: 'court', type: 'text', about: 'Court that ruled', get: (o) => o.court },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: (o) => refs(o.sourceRefs) },
    ]),
    table('amounts', 'Amounts by level of proof. Never add different types together.', files.flatMap((f) => f.amounts), [
      { name: 'amount_id', type: 'text', about: 'Amount ID', get: (a) => a.id },
      { name: 'case_id', type: 'text', about: 'Case ID', get: (a) => a.caseId },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: (a) => a.isSample },
      { name: 'label_en', type: 'text', about: 'What the amount describes, in English', get: (a) => plain(a.label.en) },
      { name: 'type', type: 'text', about: 'alleged, audited, charged, or court-established', get: (a) => a.type },
      { name: 'kind', type: 'text', about: 'exact, range, or unknown', get: (a) => a.value.kind },
      { name: 'min_php', type: 'number', about: 'Lowest value in original pesos. Empty when unknown, never zero', get: (a) => (a.value.kind === 'exact' ? a.value.pesos : a.value.kind === 'range' ? a.value.min : null) },
      { name: 'max_php', type: 'number', about: 'Highest value in original pesos. Same as min_php when exact', get: (a) => (a.value.kind === 'exact' ? a.value.pesos : a.value.kind === 'range' ? a.value.max : null) },
      { name: 'date', type: 'date', about: 'Date the amount refers to. May be a year only', get: (a) => a.date },
      { name: 'overlap_group', type: 'text', about: 'Records in one group describe the same money', get: (a) => a.overlapGroup },
      { name: 'count_in_totals', type: 'boolean', about: 'Add only rows where this is true, one type at a time', get: (a) => a.countInTotals },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: (a) => refs(a.sourceRefs) },
    ]),
    table('claims', 'Exact statements the site makes, with their sources.', files.flatMap((f) => f.claims), [
      { name: 'claim_id', type: 'text', about: 'Claim ID', get: (c) => c.id },
      { name: 'case_id', type: 'text', about: 'Case ID', get: (c) => c.caseId },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: (c) => c.isSample },
      { name: 'statement_fil', type: 'text', about: 'Statement in Filipino', get: (c) => plain(c.statement.fil) },
      { name: 'statement_en', type: 'text', about: 'Statement in English', get: (c) => plain(c.statement.en) },
      { name: 'attribution_en', type: 'text', about: 'Who said it, when it rests on testimony or reporting', get: (c) => (c.attribution ? plain(c.attribution.en) : null) },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: (c) => refs(c.sourceRefs) },
    ]),
    table('prices', 'What was paid for one item, next to its documented reference price.', files.flatMap((f) => f.prices), [
      { name: 'price_id', type: 'text', about: 'Price ID', get: (p) => p.id },
      { name: 'case_id', type: 'text', about: 'Case ID', get: (p) => p.caseId },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: (p) => p.isSample },
      { name: 'item_en', type: 'text', about: 'The item and its unit, in English', get: (p) => plain(p.item.en) },
      { name: 'date', type: 'date', about: 'Date of both prices. May be a year or month only', get: (p) => p.date },
      { name: 'paid_php', type: 'number', about: 'Price paid for one, according to an audit, in original pesos', get: (p) => p.paid },
      { name: 'paid_sources', type: 'list', about: 'Source IDs with page or paragraph', get: (p) => refs(p.paidRefs) },
      { name: 'reference_php', type: 'number', about: 'Documented reference price for one, in original pesos', get: (p) => p.fair },
      { name: 'reference_sources', type: 'list', about: 'Source IDs with page or paragraph', get: (p) => refs(p.fairRefs) },
    ]),
    table('unit_costs', 'What one building or facility costs. Used only by the Unbuilt Wing.', content.unitCosts.status === 'published' ? content.unitCosts.items : [], [
      { name: 'unit_id', type: 'text', about: 'Unit ID', get: (u) => u.id },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: () => content.unitCosts.isSample },
      { name: 'name_en', type: 'text', about: 'What is built, in English', get: (u) => plain(u.one.en) },
      { name: 'cost_php', type: 'number', about: 'Cost of one, in pesos of cost_year', get: (u) => u.pesos },
      { name: 'cost_year', type: 'number', about: 'Year of the cost', get: (u) => u.year },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: (u) => refs(u.sourceRefs) },
    ]),
    table('deeds', 'What whistleblowers, auditors, and reporters did. A private person is never named.', files.flatMap((f) => f.deeds), [
      { name: 'deed_id', type: 'text', about: 'Deed ID', get: (d) => d.id },
      { name: 'case_id', type: 'text', about: 'Case ID', get: (d) => d.caseId },
      { name: 'is_sample', type: 'boolean', about: 'True when the record is fictional', get: (d) => d.isSample },
      { name: 'role', type: 'text', about: 'whistleblower, auditor, or reporter', get: (d) => d.role },
      { name: 'official_name', type: 'text', about: 'Name, only when the person is a public official', get: (d) => (d.who.kind === 'public-official' ? d.who.name : null) },
      { name: 'did_en', type: 'text', about: 'What the person did, in English', get: (d) => plain(d.did.en) },
      { name: 'cost_en', type: 'text', about: 'What it cost them, in English. Empty when no record says', get: (d) => (d.cost ? plain(d.cost.en) : null) },
      { name: 'attribution_en', type: 'text', about: 'Who said it, when it rests on testimony or reporting', get: (d) => (d.attribution ? plain(d.attribution.en) : null) },
      { name: 'sources', type: 'list', about: 'Source IDs with page or paragraph', get: (d) => refs(d.sourceRefs) },
    ]),
    table('sources', 'Every document cited.', [...files.flatMap((f) => f.sources), ...(content.unitCosts.status === 'published' ? content.unitCosts.sources : [])], [
      { name: 'source_id', type: 'text', about: 'Source ID', get: (s) => s.id },
      { name: 'is_sample', type: 'boolean', about: 'True when the document is fictional', get: (s) => s.isSample },
      { name: 'title', type: 'text', about: 'Title of the document', get: (s) => s.title },
      { name: 'publisher', type: 'text', about: 'Who issued it', get: (s) => s.publisher },
      { name: 'type', type: 'text', about: 'Kind of source, strongest first: court-ruling-final, court-record, audit, official-record, testimony, reporting', get: (s) => s.type },
      { name: 'date', type: 'date', about: 'Date of the document', get: (s) => s.date },
      { name: 'url', type: 'text', about: 'Where it is published', get: (s) => s.url },
      { name: 'archive_url', type: 'text', about: 'Archived copy', get: (s) => s.archiveUrl },
      { name: 'accessed_on', type: 'date', about: 'Date we opened it', get: (s) => s.accessedOn },
      { name: 'sha256', type: 'text', about: 'Hash of the file we read', get: (s) => s.sha256 },
    ]),
  ];
}

/** The audit opinions. They are real, so they never share a file name or a version with the samples. */
const opinions = ({ audits: a }: Content): Table => {
  const years = a.files.map((f) => f.year);
  const report = new Map(a.files.map((f) => [f.year, f.url]));
  const region = new Map(a.regions.map((r) => [r.id, r.name]));
  return table('audit_opinions', 'One row per place per year: what COA said about its books.', a.areas.flatMap((area) => area.places.flatMap((p) => readMarks(p.marks, years).map((y) => ({ area, p, y })))), [
    { name: 'psgc_code', type: 'text', about: 'Philippine Standard Geographic Code of the place', get: ({ p }) => p.code },
    { name: 'place', type: 'text', about: 'Name of the province, city, or town', get: ({ p }) => placeName(p) },
    { name: 'kind', type: 'text', about: 'province, city, or town', get: ({ p }) => p.kind },
    { name: 'listed_under', type: 'text', about: 'Province it is listed with on the site. A city may be independent of that province', get: ({ area }) => area.name },
    { name: 'region', type: 'text', about: 'Region of that province', get: ({ area }) => region.get(area.region)! },
    { name: 'year', type: 'number', about: 'Year the report covers', get: ({ y }) => y.year },
    { name: 'opinion', type: 'text', about: 'unmodified, qualified, adverse, disclaimer, or none when the report says there is no opinion. held: the two readings did not match, so look at the page. missing: no opinion was found for the place', get: ({ y }) => y.state },
    { name: 'page', type: 'number', about: 'Page of the PDF. Empty when no opinion was found', get: ({ y }) => y.page },
    { name: 'report', type: 'text', about: 'The copy of the COA report that was read', get: ({ y }) => report.get(y.year)! },
  ]);
};
export function auditFile(content: Content): { file: string; label: Text; body: string; rows: number } | null {
  if (content.audits.status !== 'published') return null;
  const t = opinions(content);
  return { file: `museo-ng-limot-audit-opinions-${content.audits.accessedOn}.csv`, label: { fil: 'Mga opinyon ng COA', en: 'COA audit opinions' }, body: toCsv(t), rows: t.rows.length };
}

/** Spreadsheets run a cell that starts with one of these as a formula. A leading apostrophe turns it back into text. */
const FORMULA = /^[=+\-@\t\r]/;
export function csvCell(v: Cell): string {
  if (v === null) return '';
  if (typeof v !== 'string') return String(v);
  const safe = FORMULA.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
/** Starts with a byte order mark, so Excel reads ₱ and ñ correctly. */
export const toCsv = (t: Pick<Table, 'columns' | 'rows'>): string => `\ufeff${[t.columns.map((c) => c.name), ...t.rows.map((r) => t.columns.map((c) => csvCell(r[c.name] ?? null)))].map((r) => (Array.isArray(r) ? r.join(',') : r)).join('\r\n')}\r\n`;

export function dataFiles(content: Content, builtOn: string): { file: string; label: { fil: string; en: string }; body: string }[] {
  const tables = dataset(content);
  const sample = tables.some((t) => t.rows.some((r) => r['is_sample'] === true));
  const { version, changes, license } = content.museum.dataset;
  const name = (part: string, ext: string) => `museo-ng-limot-${sample ? 'SAMPLE-' : ''}${version}-${part}.${ext}`;
  const dictionary = { columns: ['table', 'column', 'type', 'about'].map((n) => ({ name: n, type: 'text', about: '' })), rows: [...tables, ...(content.audits.status === 'published' ? [opinions(content)] : [])].flatMap((t) => t.columns.map((c) => ({ table: t.name, column: c.name, type: c.type, about: c.about }))) };
  const label: Record<string, { fil: string; en: string }> = {
    cases: { fil: 'Mga kaso', en: 'Cases' }, people: { fil: 'Mga tao', en: 'People' }, charges: { fil: 'Mga charge', en: 'Charges' }, outcomes: { fil: 'Mga desisyon', en: 'Rulings' },
    amounts: { fil: 'Mga halaga', en: 'Amounts' }, claims: { fil: 'Mga pahayag', en: 'Statements' }, prices: { fil: 'Mga presyo', en: 'Prices' }, unit_costs: { fil: 'Gastos sa pagtatayo', en: 'Building costs' }, deeds: { fil: 'Mga ginawa nila', en: 'Deeds' }, sources: { fil: 'Mga pinagmulan', en: 'Sources' },
  };
  return [
    { file: name('all', 'json'), label: { fil: 'Lahat, sa isang JSON', en: 'Everything, in one JSON' }, body: JSON.stringify({ name: 'Museo ng Limot', version, license: license ?? 'None chosen yet', builtOn, sample, notice: sample ? 'SAMPLE DATA. Every record is fictional.' : 'Selected documented cases. This does not measure all corruption.', changes, tables: tables.map((t) => ({ name: t.name, about: t.about, columns: t.columns, rows: t.rows })) }, null, 1) },
    { file: name('dictionary', 'csv'), label: { fil: 'Diksiyonaryo ng datos', en: 'Data dictionary' }, body: toCsv(dictionary) },
    ...tables.map((t) => ({ file: name(t.name, 'csv'), label: label[t.name]!, body: toCsv(t) })),
  ];
}
