/**
 * Reads what the Commission on Audit (COA) said about the books of every province, city, and town since 2017,
 * and writes content/reference/audits.json.
 *
 * Two readings must agree before an opinion is kept. One is the open table that BetterGov.PH made from COA's reports.
 * The other is this script's own reading of the same report. Where they differ, only the page number is kept.
 *
 * Run by an editor when COA publishes a new year: npm run data:audits
 * To check it by hand, print 20 random rows with their pages: npm run data:audits -- --sample 20
 * Needs pdftotext from Xpdf, which Git for Windows includes. The build never calls this. It reads only the committed file.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';
import { placeName, readMarks, slug, writeMark } from '../src/data/audits.ts';
import { sha256 } from '../src/data/hash.ts';
import { Audits } from '../src/data/schema.ts';
import { AROUND, FULL_NAME, LISTED_WITH, MOVED, OUTSIDE_THE_LIST, REGIONS, SPELLED } from './audits-places.ts';
import { identify, nameKey, parseCsv, readReport, reconcile, type Held, type Kind, type Place } from './audits-read.ts';

const OUT = 'content/reference/audits.json';
const FIRST = 2017;
const PORTAL = 'https://data.bettergov.ph';
const API = 'https://audits.bettergov.ph/api/v1';
const ASSETS = 'https://audits-assets.bettergov.ph';
const TABLE = `${ASSETS}/csv/lgu/lgu_audit_opinions.csv`;
const fail = (message: string): never => { throw new Error(message); };

/** Three tries, because a public service may be busy. A wrong address fails at once. */
async function get(url: string, seconds = 60): Promise<Buffer> {
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(seconds * 1000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status < 500 && res.status !== 429) fail(`${url} answered ${res.status}`);
      throw Object.assign(new Error(`${url} answered ${res.status}`), { again: true });
    } catch (e) {
      const again = (e as { again?: boolean }).again || (e as Error).name === 'TimeoutError' || (e as Error).message === 'fetch failed';
      if (!again || tries === 3) throw e;
      await new Promise((ok) => setTimeout(ok, tries * 2000));
    }
  }
}
const json = async <T extends z.ZodType>(url: string, shape: T): Promise<z.infer<T>> => {
  const read = shape.safeParse(JSON.parse((await get(url)).toString('utf8')));
  return read.success ? read.data : fail(`${url} no longer has the shape this script knows\n${z.prettifyError(read.error)}`);
};
/** A changed table should stop the run, not fill the museum with blanks. */
async function table(url: string, columns: string[]): Promise<{ rows: Record<string, string>[]; sha: string }> {
  const raw = await get(url);
  const rows = parseCsv(raw.toString('utf8'));
  const gone = columns.filter((c) => !(c in (rows[0] ?? {})));
  return gone.length ? fail(`${url} has no column ${gone.join(', ')}`) : { rows, sha: sha256(raw) };
}

async function findReader(): Promise<string> {
  for (const bin of [process.env['PDFTOTEXT'], 'pdftotext', 'C:/Program Files/Git/mingw64/bin/pdftotext.exe']) {
    if (!bin) continue;
    // It prints its version and then exits with 99, which looks like a failure.
    const said = await promisify(execFile)(bin, ['-v']).catch((e: { stdout?: string; stderr?: string }) => e).then((r) => `${r.stdout}${r.stderr}`);
    if (/xpdfreader/i.test(said)) return bin;
  }
  return fail('Needs pdftotext from Xpdf (xpdfreader.com), which Git for Windows includes. Set PDFTOTEXT to its path. The one from Poppler does not keep the columns');
}

function sample(count: number): void {
  const a = Audits.parse(JSON.parse(readFileSync(OUT, 'utf8')));
  const years = a.files.map((f) => f.year);
  const all = a.areas.flatMap((area) => area.places.flatMap((p) => readMarks(p.marks, years).filter((y) => y.page).map((y) => ({ area, p, y }))));
  for (let i = 0; i < count; i++) {
    const { area, p, y } = all[Math.floor(Math.random() * all.length)]!;
    console.log(`${y.year}  ${placeName(p)}${p.kind === 'province' ? '' : `, ${area.name}`}: ${y.state}\n      ${a.files.find((f) => f.year === y.year)!.url}#page=${y.page}`);
  }
}

const at = process.argv.indexOf('--sample');
if (at > 0) sample(Number(process.argv[at + 1] ?? 20));
else {
  const reader = await findReader();
  const [about, totals, opinions, registry, manifest] = await Promise.all([
    json(`${PORTAL}/api/v1/datasets/45`, z.object({ data: z.object({ name: z.string(), latest_version_date: z.iso.date(), license: z.string(), license_url: z.string(), publisher: z.object({ name: z.string() }) }) })),
    json(`${API}/opinions?limit=1`, z.object({ data: z.object({ opinions_by_year: z.array(z.object({ year: z.number(), total: z.number() })) }) })),
    table(TABLE, ['fiscal_year', 'psgc_code', 'raw_lgu_name', 'raw_opinion', 'source_page']),
    table(`${ASSETS}/csv/lgu/lgus_enriched.csv`, ['psgc_code', 'lgu_type', 'canonical_name']),
    table(`${ASSETS}/manifests/data_sources_manifest.csv`, ['scope', 'year', 'volume', 'r2_url', 'sha256', 'size_bytes', 'pages']),
  ]);
  const Page = z.object({ meta: z.object({ total: z.number() }), data: z.array(z.object({ name: z.string(), type: z.enum(['province', 'city', 'municipality']), region: z.string(), psgc_code: z.string().nullable() })) });
  const first = await json(`${API}/lgus?limit=200&offset=0`, Page);
  const rest = await Promise.all(Array.from({ length: Math.ceil(first.meta.total / 200) - 1 }, (_, i) => json(`${API}/lgus?limit=200&offset=${(i + 1) * 200}`, Page)));
  const listed = [first, ...rest].flatMap((p) => p.data);
  if (listed.length !== first.meta.total) fail(`The list of places has ${listed.length} of ${first.meta.total} rows`);

  // 1. The places. A name in the table counts as another spelling of the place whose code it carries.
  const kindOf = (type: string): Kind => (type === 'province' ? 'province' : type === 'city' ? 'city' : 'town');
  const now = new Map<string, { code: string; name: string; kind: Kind; region: string }>();
  for (const l of listed) if (l.psgc_code) now.set(l.psgc_code, { code: l.psgc_code, name: FULL_NAME[l.psgc_code] ?? l.name, kind: kindOf(l.type), region: MOVED[l.psgc_code.slice(0, 5)] ?? l.region });
  for (const p of OUTSIDE_THE_LIST) if (!now.has(p.code)) now.set(p.code, p);
  const provinces = new Map([...now.values()].filter((p) => p.kind === 'province').map((p) => [p.code.slice(0, 5), p]));
  const areaOf = (code: string): string => {
    const head = code.slice(0, 5);
    if (code.startsWith('13')) return 'metro-manila';
    if (head === '19999') return 'special-geographic-area';
    return slug((provinces.get(head) ?? provinces.get(AROUND[head] ?? ''))?.name ?? fail(`No province for code ${code}`));
  };
  const places = new Map<string, Place>([...now.values()].map((p) => [p.code, { code: p.code, name: p.name, kinds: [p.kind], list: LISTED_WITH[areaOf(p.code)] ?? areaOf(p.code), region: p.region, keys: [nameKey(p.name)] }]));
  const spell = (code: string, names: string[]) => { const p = places.get(code) ?? fail(`No place has code ${code}`); for (const k of names.map(nameKey)) if (!p.keys.includes(k)) p.keys.push(k); return p; };
  for (const l of listed) if (l.psgc_code) spell(l.psgc_code, [l.name]);
  for (const r of registry.rows) if (r['psgc_code']) { const p = spell(r['psgc_code'], [r['canonical_name']!]); const k = kindOf(r['lgu_type']!); if (!p.kinds.includes(k)) p.kinds.push(k); }
  for (const [code, names] of Object.entries(SPELLED)) spell(code, names);

  // 2. The reports. A file that is not the one BetterGov.PH read is refused.
  const cache = join(tmpdir(), 'museo-audits');
  mkdirSync(cache, { recursive: true });
  const reports = manifest.rows.filter((m) => m['scope'] === 'LGU' && m['volume'] === 'Volume II' && Number(m['year']) >= FIRST).sort((a, b) => Number(a['year']) - Number(b['year']));
  if (!reports.length) fail('The list of reports has no Volume II');
  const held: (Held & { year: number })[] = [];
  const marks = new Map<string, string[]>([...places.keys()].map((c) => [c, reports.map(() => '-')]));
  const files = await Promise.all(reports.map(async (m, i) => {
    const year = Number(m['year']);
    const pdf = join(cache, `${m['sha256']}.pdf`);
    if (!existsSync(pdf)) writeFileSync(pdf, await get(m['r2_url']!, 180));
    const bytes = readFileSync(pdf);
    if (sha256(bytes) !== m['sha256']) fail(`${m['r2_url']} is not the file in the list: its hash is ${sha256(bytes)}. Delete ${pdf} and try again`);
    const shared = opinions.rows.filter((r) => Number(r['fiscal_year']) === year);
    const total = totals.data.opinions_by_year.find((t) => t.year === year)?.total;
    if (shared.length !== total) fail(`${year}: the table has ${shared.length} rows, but the API counts ${total}`);
    const { stdout } = await promisify(execFile)(reader, ['-q', '-table', '-enc', 'UTF-8', pdf, '-'], { maxBuffer: 1 << 28, encoding: 'utf8' });
    const rows = readReport(stdout);
    const both = reconcile(rows, identify(rows, [...places.values()]), shared.map((r) => ({ page: Number(r['source_page']), name: r['raw_lgu_name']!, words: r['raw_opinion']!, code: r['psgc_code']! })));
    for (const h of both.held) { held.push({ ...h, year }); if (h.place) marks.get(h.place.code)![i] = writeMark('held', h.page); }
    for (const k of both.kept) marks.get(k.place.code)![i] = writeMark(k.opinion, k.page);
    return { year, url: m['r2_url']!, sha256: m['sha256']!, bytes: bytes.length, pages: Number(m['pages']), printed: rows.length, kept: both.kept.length };
  }));

  // 3. The file. One line per place, so a reviewer sees each change on its own line.
  const order = { province: 0, city: 1, town: 2 };
  const names: Record<string, string> = { 'metro-manila': 'Metro Manila', 'special-geographic-area': 'Special Geographic Area' };
  const areas = [...new Set([...places.keys()].map(areaOf))].map((id) => {
    const own = [...now.values()].filter((p) => areaOf(p.code) === id).sort((a, b) => order[a.kind] - order[b.kind] || a.name.localeCompare(b.name, 'fil'));
    return { id, name: names[id] ?? own[0]!.name, region: own[0]!.region, places: own.map((p) => ({ code: p.code, kind: p.kind, name: p.name, marks: marks.get(p.code)!.join(' ') })) };
  }).sort((a, b) => REGIONS.findIndex((r) => r.id === a.region) - REGIONS.findIndex((r) => r.id === b.region) || a.name.localeCompare(b.name, 'fil'));
  const old = existsSync(OUT) ? Audits.parse(JSON.parse(readFileSync(OUT, 'utf8'))) : null;
  const out = {
    // An editor's decision to take the exhibit down outlives an update.
    status: old?.status ?? 'published',
    record: { publisher: 'Commission on Audit (COA)', series: 'Annual Financial Report on Local Government, Volume II', url: 'https://www.coa.gov.ph/reports/annual-financial-reports/' },
    dataset: { publisher: about.data.publisher.name, title: about.data.name, url: `${PORTAL}/datasets/45`, updatedOn: about.data.latest_version_date, license: about.data.license, licenseUrl: about.data.license_url, tableUrl: TABLE, sha256: opinions.sha },
    accessedOn: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()),
    files,
    regions: REGIONS,
    areas,
  };
  const checked = Audits.safeParse(out);
  if (!checked.success) fail(`Nothing was written. ${z.prettifyError(checked.error)}`);

  // 4. What changed since the last run, and what was held back. A new year is not a change. Another word for an old year is.
  if (old) {
    const read = (from: typeof old.areas, years: number[]) => new Map(from.flatMap((a) => a.places.flatMap((p) => readMarks(p.marks, years).map((y) => [`${y.year}  ${placeName(p)}, ${a.name}`, y.page ? `${y.state}, page ${y.page}` : y.state] as const))));
    const were = read(old.areas, old.files.map((f) => f.year));
    const are = read(areas, files.map((f) => f.year));
    const moved = [...were].filter(([row, was]) => are.get(row) !== was).map(([row, was]) => `  ${row}: was ${was}, now ${are.get(row) ?? 'not listed'}`);
    console.log(moved.length ? `${moved.length} rows of old years changed:\n${moved.join('\n')}` : 'No row of an old year changed.');
    const swapped = files.filter((f) => old.files.some((o) => o.year === f.year && o.sha256 !== f.sha256));
    if (swapped.length) console.log(`These reports are other files than last time. Compare both: ${swapped.map((f) => f.year).join(', ')}`);
  }
  const lines = JSON.stringify(out, null, 2).replace(/\{\s+"code": ("[^"]+"),\s+"kind": ("[^"]+"),\s+"name": ("[^"]+"),\s+"marks": ("[^"]+")\s+\}/g, '{ "code": $1, "kind": $2, "name": $3, "marks": $4 }');
  writeFileSync(`${OUT}.part`, lines + '\n');
  renameSync(`${OUT}.part`, OUT);
  const why = held.reduce<Record<string, number>>((n, h) => ({ ...n, [h.why]: (n[h.why] ?? 0) + 1 }), {});
  for (const f of files) console.log(`${f.year}: kept ${f.kept} of ${f.printed} rows`);
  console.log(`${places.size} places in ${areas.length} areas. Held back: ${JSON.stringify(why)}. Unplaced: ${held.filter((h) => !h.place).map((h) => `${h.year} p.${h.page} ${h.printed}`).join('; ')}`);
}
