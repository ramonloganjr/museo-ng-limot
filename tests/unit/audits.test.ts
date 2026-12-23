/** The audit opinions: how a report is read, when a row is refused, and what the finder gives back. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { identify, nameKey, opinionOf, parseCsv, readReport, reconcile, type Place, type Printed, type Shared } from '../../scripts/audits-read.ts';
import { AUDIT_MARK, placeId, readMarks, tally, writeMark } from '../../src/data/audits.ts';
import { auditFile, dataFiles } from '../../src/data/dataset.ts';
import { loadContent } from '../../src/data/load.ts';
import { findPlaces, packPlaces, readPlaces } from '../../src/data/places.ts';
import { Audits } from '../../src/data/schema.ts';

// Every place and opinion in the small tables here is invented. Only their layout is the reports' own.
const HEAD = '     LGU            AUDIT OPINION     Reasons for Opinion other than Unmodified';
const page = (...lines: string[]) => [HEAD, ...lines].join('\n');
const short = (rows: Printed[]) => rows.map((r) => `${r.page} ${r.section} ${r.name}: ${r.words}`);

describe('what an opinion says', () => {
  it.each([
    ['Unmodified', 'unmodified'], ['Unqualified/Unmodified', 'unmodified'], ['Qualified', 'qualified'], ['Modified/ Qualified', 'qualified'], ['Qualfied', 'qualified'], ['Quaified', 'qualified'], ['Qualifie', 'qualified'],
    ['Adverse', 'adverse'], ['Disclaimer of Opinion', 'disclaimer'], ['No Opinion', 'none'], ['None', 'none'], ['N/A', 'none'], ['Management Letter', 'none'], ['Ongoing Audit', 'none'],
  ])('reads "%s"', (words, opinion) => expect(opinionOf(words)).toBe(opinion));
  it.each(['Modified', 'Unmodified/Modified', 'Unmodified Qualified', 'Adverse/ Disclaimer', '', 'See page 12'])('does not guess at "%s"', (words) => expect(opinionOf(words)).toBeNull());
});

describe('reading a report', () => {
  it('gives each row its page and the heading it stands under', () => {
    const text = [page(
      'Haraya              Unmodified',
      'Cities:',
      '1.   Alamat         Qualified  •  Property accounts are not reconciled',
      '                                  with the ledgers',
      'Municipalities:',
      '1.   Kathang        Unmodified',
    ), page('2.   Likha          Adverse  •  The balances are not supported')].join('\f');
    expect(short(readReport(text))).toEqual(['1 province Haraya: Unmodified', '1 city 1. Alamat: Qualified', '1 town 1. Kathang: Unmodified', '2 town 2. Likha: Adverse']);
  });
  it.each(['Municipalities:', 'Municipalites:', 'Municipalities of', 'Municipalities in Haraya', 'Municipality'])('knows the heading "%s"', (heading) => {
    expect(readReport(page('Cities:', heading, '1.   Kathang        Unmodified'))[0]!.section).toBe('town');
  });
  it('joins an opinion that wraps to the next line, in either order', () => {
    const rows = readReport(page('1.   Kathang        Modified/  •  Cash is not reconciled', '                    Qualified     with the bank', '2.   Likha          Qualified  •  Land has no title', '                    /Modified'));
    expect(rows.map((r) => [r.name, opinionOf(r.words)])).toEqual([['1. Kathang', 'qualified'], ['2. Likha', 'qualified']]);
  });
  it('never lends a row the opinion of the row after it', () => {
    const rows = readReport(page('Kathang             Modified/  •  Cash is not reconciled', '                                  with the bank', 'Likha               Qualified  •  Land has no title'));
    expect(rows.map((r) => [r.name, r.words])).toEqual([['Kathang', 'Modified/'], ['Likha', 'Qualified']]);
  });
  it('leaves out a row the report left blank, and does not pass its neighbour\'s opinion on', () => {
    const rows = readReport(page('4.   Kathang        Qualified  •  Cash is not reconciled', '5.   Likha', '6.   Alamat', '7.   Tahimik        Unmodified'));
    expect(rows.map((r) => r.name)).toEqual(['4. Kathang', '7. Tahimik']);
  });
  it('finds the column when the words stand left or right of their heading', () => {
    const left = page('1.   Kathang  Unmodified');
    const twoLines = ['     LGU       AUDIT        Reasons for Opinion', '                  OPINION', '1.   Kathang             Unmodified'].join('\n');
    for (const text of [left, twoLines]) expect(readReport(text).map((r) => r.words), text).toEqual(['Unmodified']);
  });
  it('does not take a word from the reasons for an opinion', () => {
    expect(readReport(page('1.   Kathang', '                                         Qualified persons were not hired'))).toEqual([]);
  });
  it('leaves out hospitals, colleges, and other units that are not places', () => {
    const rows = readReport(page('Cities:', '1.   Alamat         Qualified', '2.   Alamat City    Qualified', '     Hospital', 'Component Units:', '1.   Water Office   Unmodified'));
    expect(rows.map((r) => r.name)).toEqual(['1. Alamat']);
  });
  it('skips a page that has no table', () => expect(readReport('Foreword\nThe Commission is pleased')).toEqual([]));
});

const place = (code: string, name: string, list: string, kinds: Place['kinds'] = ['town'], region = 'R1'): Place => ({ code, name, kinds, list, region, keys: [nameKey(name)] });
const row = (name: string, over: Partial<Printed> = {}): Printed => ({ page: 1, name, after: [], words: 'Qualified', section: 'town', ...over });
const [alamat, sanA, kathang] = [place('0100101000', 'Alamat', 'haraya'), place('0100102000', 'San Halimbawa', 'haraya'), place('0100103000', 'Kathang', 'haraya')];
const [likha, sanB, tahimik] = [place('0200201000', 'Likha', 'guniguni'), place('0200202000', 'San Halimbawa', 'guniguni'), place('0200203000', 'Tahimik', 'guniguni')];
const all = [alamat, sanA, kathang, likha, sanB, tahimik];
const found = (rows: Printed[], places = all) => identify(rows, places).map((p) => p.map((x) => `${x.name}/${x.list}`));

describe('which place a row is', () => {
  it.each([['City of Alamat', 'Alamat City'], ['Sta. Halimbawa', 'Santa Halimbawa'], ['12. Peñalikha', 'Penalikha'], ['Gen. Kathang', 'General  Kathang']])('"%s" and "%s" are one name', (a, b) => expect(nameKey(a)).toBe(nameKey(b)));
  it('uses the towns around it when two provinces share a name', () => {
    expect(found([row('Alamat'), row('San Halimbawa'), row('Kathang'), row('Likha'), row('San Halimbawa'), row('Tahimik')])).toEqual([['Alamat/haraya'], ['San Halimbawa/haraya'], ['Kathang/haraya'], ['Likha/guniguni'], ['San Halimbawa/guniguni'], ['Tahimik/guniguni']]);
  });
  it('gives both when nothing tells them apart', () => {
    expect(found([row('Alamat'), row('San Halimbawa'), row('Likha')])[1]!.sort()).toEqual(['San Halimbawa/guniguni', 'San Halimbawa/haraya']);
  });
  it('gives none when no name fits, and still knows the province afterwards', () => {
    expect(found([row('Alamat'), row('Smudged'), row('San Halimbawa'), row('Kathang')])).toEqual([['Alamat/haraya'], [], ['San Halimbawa/haraya'], ['Kathang/haraya']]);
  });
  it('reads a long name to its end', () => {
    const north = place('0300000000', 'Haraya del Norte', 'haraya-del-norte', ['province']);
    const whole = place('0100000000', 'Haraya', 'haraya', ['province']);
    expect(found([row('Haraya', { after: ['del Norte'], section: 'province' })], [whole, north])).toEqual([['Haraya del Norte/haraya-del-norte']]);
  });
  it('keeps a city apart from a town of the same name', () => {
    const city = place('0400100000', 'Alamat', 'guniguni', ['city']);
    expect(found([row('Alamat City', { section: 'city' })], [alamat, city])).toEqual([['Alamat/guniguni']]);
  });
});

describe('two readings, one answer', () => {
  const shared = (name: string, words: string, over: Partial<Shared> = {}): Shared => ({ page: 1, name, words, code: '', ...over });
  const join = (rows: Printed[], places: Place[][], table: Shared[]) => { const r = reconcile(rows, places, table); return { kept: r.kept.map((k) => `${k.place.name} ${k.opinion} ${k.page}`), held: r.held.map((h) => `${h.place?.name ?? '-'} ${h.why}`) }; };
  it('keeps what both say', () => expect(join([row('Alamat')], [[alamat]], [shared('Alamat', 'Qualified')])).toEqual({ kept: ['Alamat qualified 1'], held: [] }));
  it('accepts a name the shared table cut badly', () => {
    for (const said of ['Modi Alamat', 'Alamat GUNIGUNI']) expect(join([row('Alamat')], [[alamat]], [shared(said, 'Qualified')]).kept, said).toHaveLength(1);
  });
  it.each<[string, Printed[], Place[][], Shared[], string[]]>([
    ['the opinions differ', [row('Alamat')], [[alamat]], [shared('Alamat', 'Unmodified')], ['Alamat different']],
    ['the shared table has no such row on that page', [row('Alamat')], [[alamat]], [shared('Alamat', 'Qualified', { page: 2 })], ['Alamat not-shared']],
    ['the code belongs to another place', [row('Alamat')], [[alamat]], [shared('Alamat', 'Qualified', { code: '0200201000' })], ['Alamat not-shared']],
    ['the words could be any of three opinions', [row('Alamat', { words: 'Modified' })], [[alamat]], [shared('Alamat', 'Modified')], ['Alamat unclear-opinion']],
    ['the row could be two places', [row('San Halimbawa')], [[sanA, sanB]], [shared('San Halimbawa', 'Qualified')], ['San Halimbawa unclear-place', 'San Halimbawa unclear-place']],
    ['no place fits', [row('Smudged')], [[]], [], ['- unclear-place']],
    ['the report gives one place two opinions', [row('Alamat'), row('Alamat', { page: 2, words: 'Adverse' })], [[alamat], [alamat]], [shared('Alamat', 'Qualified'), shared('Alamat', 'Adverse', { page: 2 })], ['Alamat two-answers']],
  ])('holds a row back when %s', (_, rows, places, table, held) => expect(join(rows, places, table)).toEqual({ kept: [], held }));
  it('keeps one row when a place is printed twice with the same opinion', () => {
    expect(join([row('Alamat'), row('Alamat', { page: 7 })], [[alamat], [alamat]], [shared('Alamat', 'Qualified'), shared('Alamat', 'Qualified', { page: 7 })])).toEqual({ kept: ['Alamat qualified 1'], held: [] });
  });
  it('reads quoted commas, quotes, and line breaks in the shared table', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\nshort\r\n')).toEqual([{ a: 'x, "y"', b: '1\n2' }]);
  });
});

const content = loadContent('content');
const { audits } = content;

describe('the file of opinions', () => {
  const broken = (change: (a: Audits) => void) => { const a = structuredClone(audits); change(a); const r = Audits.safeParse(a); return r.success ? '' : r.error.issues.map((i) => i.message).join('\n'); };
  it('writes a mark and reads it back', () => {
    expect(readMarks(['q14', '-', 'x21'].join(' '), [2023, 2024, 2025])).toEqual([{ year: 2023, state: 'qualified', page: 14 }, { year: 2024, state: 'missing', page: null }, { year: 2025, state: 'held', page: 21 }]);
    expect([writeMark('disclaimer', 9), writeMark('held', 21)]).toEqual(['d9', 'x21']);
    for (const bad of ['q0', 'q', 'z4', 'q1000', '--', 'x']) expect(AUDIT_MARK.test(bad), bad).toBe(false);
  });
  it('counts only the opinions that both readings agree on', () => {
    expect(tally([{ places: ['u1', 'q2', 'x3', '-'].map((marks) => ({ code: '', kind: 'town', name: '', marks })) }], 0)).toEqual({ unmodified: 1, qualified: 1, adverse: 0, disclaimer: 0, none: 0 });
  });
  it.each<[string, (a: Audits) => void, string]>([
    ['a mark that is not one', (a) => { a.areas[0]!.places[0]!.marks = a.areas[0]!.places[0]!.marks.replace(/^\S+/, 'z4'); }, 'is not a mark'],
    ['a year without a mark', (a) => { a.areas[0]!.places[0]!.marks = 'u1'; }, 'has 1 marks for 9 years'],
    ['a page past the end of the report', (a) => { a.files[0]!.pages = 3; }, 'is past the last page'],
    ['one code for two places', (a) => { a.areas[0]!.places[1]!.code = a.areas[0]!.places[0]!.code; }, 'is used twice'],
    ['a count that does not match', (a) => { a.files[0]!.kept -= 1; }, 'opinions are kept, but holds'],
    ['a year left out', (a) => { a.files[1]!.year = 2031; }, 'with no year left out'],
    ['a region that is not listed', (a) => { a.areas[0]!.region = 'R99'; }, 'is not in the list'],
    ['a province that does not come first', (a) => { const x = a.areas.find((r) => r.places[0]!.kind === 'province')!; x.places.reverse(); }, 'the province must come first'],
    ['two places at one address', (a) => { const x = a.areas.find((r) => r.places.filter((p) => p.kind === 'town').length > 1)!; const [one, two] = x.places.filter((p) => p.kind === 'town'); two!.name = one!.name; }, 'share one address'],
  ])('refuses %s', (_, change, message) => expect(broken(change)).toContain(message));
  it('says which files were read, so each one can be checked', () => {
    for (const f of audits.files) expect([f.url, f.sha256]).toEqual([expect.stringMatching(/^https:\/\//), expect.stringMatching(/^[0-9a-f]{64}$/)]);
  });
  it('is one line per place, so a reviewer sees each change', () => {
    expect(readFileSync('content/reference/audits.json', 'utf8').match(/^\s+\{ "code": "\d{10}", "kind": /gm)).toHaveLength(audits.areas.reduce((n, a) => n + a.places.length, 0));
  });
  it('becomes a table that never carries the word SAMPLE, and leaves with the exhibit', () => {
    const file = auditFile(content)!;
    expect(file.file).toMatch(/^museo-ng-limot-audit-opinions-[\d-]{10}\.csv$/);
    expect(file.rows).toBe(audits.areas.reduce((n, a) => n + a.places.length, 0) * audits.files.length);
    const dictionary = (c: typeof content) => dataFiles(c, '2026-12-23').find((f) => f.file.includes('dictionary'))!.body;
    expect(dictionary(content)).toContain('audit_opinions');
    const down = { ...content, audits: { ...audits, status: 'draft' as const } };
    expect(auditFile(down)).toBeNull();
    expect(dictionary(down)).not.toContain('audit_opinions');
  });
});

describe('finding a place', () => {
  const entries = readPlaces(JSON.parse(JSON.stringify(packPlaces(audits.areas))));
  const names = (typed: string) => findPlaces(entries, typed).map((f) => (f.within ? `${f.name}, ${f.within}` : f.name));
  it('finds every place by its own name, at an address its page has', () => {
    const at = new Map(entries.map((e) => [e.path, e]));
    for (const a of audits.areas) for (const p of a.places) {
      const e = at.get(`/bayan/${a.id}/#${placeId(p)}`);
      expect(e, `${p.name}, ${a.name}`).toBeDefined();
      expect(findPlaces([e!], p.name), p.name).toHaveLength(1);
    }
    expect(at.size).toBe(entries.length);
  });
  it('puts the exact name first, and lists every town that shares it', () => {
    expect(names('cebu')[0]).toBe('Cebu');
    expect(names('cebu city')[0]).toBe('Cebu City, Cebu');
    const same = names('san jose').filter((n) => n.startsWith('San Jose,'));
    expect(same.length).toBeGreaterThan(5);
    expect(names('san jose').slice(0, same.length)).toEqual(same);
  });
  it('takes a town with its province, capital letters, accents, and short forms', () => {
    expect(names('SAN JOSE batangas')).toEqual(['San Jose, Batangas']);
    expect(names('munoz')).toEqual(names('Muñoz'));
    expect(names('munoz').length).toBeGreaterThan(0);
    expect(names('sto tomas batangas')).toEqual(names('Santo Tomas Batangas'));
    expect(names('qc')[0]).toBe('Quezon City, Metro Manila');
  });
  it('does not list a whole province for a word that is only its name', () => {
    expect(names('batangas').every((n) => n.startsWith('Batangas'))).toBe(true);
  });
  it('gives nothing for nothing, or for a name that is not there', () => {
    for (const typed of ['', '   ', '...', 'zzzz', 'guniguni']) expect(names(typed), typed).toEqual([]);
  });
  it.each([null, [], '<html>Sign in to Wi-Fi</html>', {}])('refuses %j in place of the list', (not) => expect(() => readPlaces(not)).toThrow('Not the list of places'));
});
