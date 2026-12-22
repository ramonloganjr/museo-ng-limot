/**
 * Reads the official annual-average CPI (All Items, Philippines, 2018=100) from
 * the PSA OpenSTAT API and writes content/reference/cpi.json.
 * Run by an editor when PSA publishes a new full year: npm run data:cpi
 * The build never calls this. It reads only the committed file.
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const BASE = 'https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/2M/PI/CPI/2018NEW';
const TABLES = ['0012M4ACP26', '0012M4ACP28', '0012M4ACP22'];

type Meta = { title: string; variables: { code: string; values: string[]; valueTexts: string[] }[] };

async function readTable(id: string) {
  const url = `${BASE}/${id}.px`;
  const meta = (await (await fetch(url, { signal: AbortSignal.timeout(30_000) })).json()) as Meta;
  const variable = (code: string) => {
    const found = meta.variables.find((v) => v.code === code);
    if (!found) throw new Error(`${id}: no variable "${code}"`);
    return found;
  };
  const pick = (code: string, text: string) => {
    const v = variable(code);
    const i = v.valueTexts.indexOf(text);
    if (i < 0) throw new Error(`${id}: "${text}" not found in ${code}`);
    return v.values[i]!;
  };
  const year = variable('Year');
  const query = {
    query: [
      { code: 'Geolocation', selection: { filter: 'item', values: [pick('Geolocation', 'PHILIPPINES')] } },
      { code: 'Commodity Description', selection: { filter: 'item', values: [pick('Commodity Description', '0 - ALL ITEMS')] } },
      { code: 'Year', selection: { filter: 'item', values: year.values } },
      { code: 'Period', selection: { filter: 'item', values: [pick('Period', 'Ave')] } },
    ],
    response: { format: 'json' },
  };
  const res = await fetch(url, { method: 'POST', body: JSON.stringify(query), signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${id}: HTTP ${res.status}`);
  const raw = await res.text();
  const json = JSON.parse(raw.replace(/^\uFEFF/, '')) as { columns: { code: string }[]; data: { key: string[]; values: string[] }[] };
  const yearAt = json.columns.filter((c) => c.code !== undefined).findIndex((c) => c.code === 'Year');
  const values: Record<string, number> = {};
  for (const row of json.data) {
    const y = year.valueTexts[year.values.indexOf(row.key[yearAt]!)]!;
    const n = Number(row.values[0]);
    // A dash or dots means PSA has not published that average. Leave the year out.
    if (Number.isFinite(n) && n > 0) values[y] = n;
  }
  return { id, url, title: meta.title, sha256: createHash('sha256').update(raw).digest('hex'), values };
}

const tables = await Promise.all(TABLES.map(readTable));
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
const thisYear = Number(today.slice(0, 4));
const values = Object.assign({}, ...tables.map((t) => t.values)) as Record<string, number>;
// An average for the running year covers only some months, so it is not an annual figure.
for (const y of Object.keys(values)) if (Number(y) >= thisYear) delete values[y];

const out = {
  publisher: 'Philippine Statistics Authority (PSA), OpenSTAT',
  series: 'Consumer Price Index for All Income Households, All Items, Philippines, annual average',
  baseYear: 2018,
  baseValue: 100,
  accessedOn: today,
  tables: tables.map(({ id, url, title, sha256 }) => ({ id, url, title, sha256 })),
  values,
};
writeFileSync('content/reference/cpi.json', JSON.stringify(out, null, 2) + '\n');
const years = Object.keys(values).map(Number);
console.log(`${years.length} years, ${Math.min(...years)} to ${Math.max(...years)}; 2018 = ${values['2018']}`);
