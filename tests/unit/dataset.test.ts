import { describe, expect, it } from 'vitest';
import { csvCell, dataFiles, dataset, toCsv } from '../../src/data/dataset.ts';
import { loadContent } from '../../src/data/load.ts';

const content = loadContent('content');
const tables = Object.fromEntries(dataset(content).map((t) => [t.name, t]));

describe('dataset', () => {
  it.each(['=1+1', '+63', '-5', '@SUM(A1)', '\tx'])('stops a spreadsheet from running "%s"', (v) => expect(csvCell(v).replace(/^"/, '').startsWith("'")).toBe(true));
  it('leaves real numbers alone and quotes commas, quotes, and line breaks', () => {
    expect(csvCell(-5)).toBe('-5');
    expect(csvCell('a, "b"\nc')).toBe('"a, ""b""\nc"');
  });
  it('writes an unknown amount as an empty cell, never zero', () => {
    const unknown = tables['amounts']!.rows.filter((r) => r['kind'] === 'unknown');
    expect(unknown.length).toBeGreaterThan(0);
    for (const r of unknown) expect([r['min_php'], r['max_php']]).toEqual([null, null]);
  });
  it('keeps different results for one person on separate rows', () => {
    const byPerson = Map.groupBy(tables['charges']!.rows, (r) => r['person_id']);
    expect([...byPerson.values()].some((rows) => new Set(rows.map((r) => r['status'])).size > 1)).toBe(true);
    expect(tables['people']!.columns.map((c) => c.name)).not.toContain('status');
  });
  it('describes every column of every table', () => {
    for (const t of Object.values(tables)) for (const c of t.columns) expect(c.about, `${t.name}.${c.name}`).not.toBe('');
  });
  it('marks sample files in the name and in the JSON', () => {
    const files = dataFiles(content, '2026-12-22');
    expect(files.every((f) => f.file.includes('SAMPLE'))).toBe(true);
    expect(JSON.parse(files[0]!.body)).toMatchObject({ sample: true, version: content.museum.dataset.version });
  });
  it('publishes no name for a private person, and no consent details', () => {
    const rows = tables['deeds']!.rows;
    expect(rows.filter((r) => r['role'] !== 'auditor').map((r) => r['official_name'])).toEqual([null, null]);
    expect(JSON.stringify(tables)).not.toMatch(/agreedOn|agreed_on|signedOn|askAgainBy/);
  });
  it('leaves drafts out', () => {
    const c = structuredClone(content);
    c.files[0]!.case.status = 'draft';
    const id = c.files[0]!.case.id;
    expect(JSON.stringify(dataset(c))).not.toContain(`"case_id":"${id}"`);
  });
  it('starts with a byte order mark and has one line per row', () => {
    const csv = toCsv(tables['cases']!);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.trimEnd().split('\r\n')).toHaveLength(tables['cases']!.rows.length + 1);
  });
});
