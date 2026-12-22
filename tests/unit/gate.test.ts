import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { blocking, checkContent } from '../../src/data/gate.ts';
import { loadContent, type Content } from '../../src/data/load.ts';
import { releasableFixture } from '../helpers/fixture.ts';

const URL = 'https://museo.ph';
const codes = (c: Content, release: 'production' | 'preview' = 'production', url: string | undefined = URL) => [...new Set(blocking(c, release, url).map((i) => i.code))].sort();
let cleanup = () => {};
afterEach(() => { cleanup(); cleanup = () => {}; });
const fixture = (approvals?: number) => {
  const f = releasableFixture(approvals);
  cleanup = f.cleanup;
  return { ...f, load: () => loadContent(f.dir) };
};
/** Changes one loaded copy without touching any file. */
const sample = (change: (c: Content) => void) => { const c = structuredClone(loadContent('content')); change(c); return c; };
const integrity = (c: Content) => [...new Set(checkContent(c).filter((i) => i.level === 'integrity').map((i) => i.code))];

describe('release gate', () => {
  it('refuses the sample content in production', () => {
    expect(codes(loadContent('content'))).toEqual(['approvals', 'reply-address', 'sample']);
  });
  it('refuses a release with no address for the right of reply', () => {
    const c = fixture().load();
    c.museum.replyEmail = null;
    expect(codes(c)).toEqual(['reply-address']);
  });
  it('allows the sample content in a preview', () => {
    expect(codes(loadContent('content'), 'preview', undefined)).toEqual([]);
  });
  it('opens when every record is real, sourced, and approved twice', () => {
    expect(codes(fixture().load())).toEqual([]);
  });
  it('refuses a single approval', () => {
    expect(codes(fixture(1).load())).toEqual(['approvals']);
  });
  it('refuses two approvals from the same person', () => {
    const c = fixture().load();
    for (const r of c.reviews) r.reviewer = r.reviewer === 'reviewer-1' ? 'Ana' : ' ana ';
    expect(codes(c)).toEqual(['approvals']);
  });
  it('voids approvals when the record is edited afterwards', () => {
    const f = fixture();
    const file = join(f.dir, 'cases', 'tulay.json');
    writeFileSync(file, readFileSync(file, 'utf8').replace('46500000', '46500001'));
    const issues = blocking(f.load(), 'production', URL);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'approvals', record: 'case:tulay' });
    expect(issues[0]!.message).toContain('2 approved an older version');
  });
  it('voids approvals when a reporting link is swapped for another one', () => {
    const f = fixture();
    const file = join(f.dir, 'channels.json');
    const channels = JSON.parse(readFileSync(file, 'utf8'));
    channels[0].url = 'https://fixture.invalid/hotline';
    writeFileSync(file, JSON.stringify(channels));
    expect(blocking(f.load(), 'production', URL).map((i) => `${i.code} ${i.record}`)).toEqual(['approvals channels']);
  });
  it('needs approval for everything a visitor relies on, not only the cases', () => {
    const waiting = blocking(fixture(1).load(), 'production', URL).map((i) => i.record);
    for (const key of ['tricks', 'channels', 'corrections', 'museum', 'cpi', 'memo:pagpili', 'memo:sagot', 'memo:privacy', 'unit-costs', 'story:engineer']) expect(waiting).toContain(key);
  });
  it('lets a reviewer withdraw an approval', () => {
    const c = fixture().load();
    const r = c.reviews.find((r) => r.record === 'lobby' && r.reviewer === 'reviewer-1')!;
    c.reviews.push({ ...r, date: '2026-12-02', decision: 'request-changes' });
    expect(codes(c)).toEqual(['approvals', 'changes-requested']);
  });
  it('needs a real site address', () => {
    expect(codes(fixture().load(), 'production', '')).toEqual(['site-url']);
  });
  it('ignores drafts', () => {
    const c = fixture(0).load();
    for (const u of c.units) u.status = 'draft';
    expect(codes(c)).toEqual([]);
  });
});

describe('integrity, in every build', () => {
  const first = (c: Content) => c.files.find((f) => f.case.id === 'binhi')!;
  it('accepts the sample set', () => expect(integrity(loadContent('content'))).toEqual([]));
  it.each([
    ['missing-source', (c: Content) => { first(c).outcomes[0]!.sourceRefs = []; }],
    ['unknown-source', (c: Content) => { first(c).claims[0]!.sourceRefs[0]!.sourceId = 'wala'; }],
    ['missing-attribution', (c: Content) => { first(c).claims.find((x) => x.id === 'k-binhi-testigo')!.attribution = null; }],
    ['single-report', (c: Content) => { c.files.find((f) => f.case.id === 'gamot')!.claims[0]!.sourceRefs.pop(); }],
    ['private-person', (c: Content) => { const f = first(c); f.charges.filter((x) => x.personId === 'p-eufemia').forEach((x) => (x.stage = 'complaint')); }],
    ['overlap', (c: Content) => { first(c).amounts[1]!.countInTotals = true; }],
    ['journey', (c: Content) => { first(c).amounts[1]!.value = { kind: 'exact', pesos: 11_000_000 }; }],
    ['mixed-sample', (c: Content) => { first(c).people[0]!.isSample = false; }],
    ['ruling-after-final', (c: Content) => { const o = c.files.find((f) => f.case.id === 'tulay')!.outcomes[0]!; o.finality = 'final'; o.finalOn = o.date; }],
    ['draft-case', (c: Content) => { first(c).case.status = 'draft'; }],
    ['draft-room', (c: Content) => { c.rooms[0]!.status = 'draft'; }],
    ['empty', (c: Content) => { for (const f of c.files) f.case.status = 'draft'; }],
    ['price-source', (c: Content) => { first(c).prices[0]!.paidRefs = [{ sourceId: 'src-binhi-testimonya' }]; }],
    ['price-source', (c: Content) => { c.unitCosts.sources[0]!.type = 'reporting'; }],
    ['missing-source', (c: Content) => { first(c).prices[0]!.fairRefs = []; }],
    ['unknown-price', (c: Content) => { first(c).prices = []; }],
    ['mixed-sample', (c: Content) => { c.unitCosts.sources[0]!.isSample = false; }],
    ['story', (c: Content) => { c.story.pages[0]!.choices = []; }],
    ['unknown-trick', (c: Content) => { c.story.pages.at(-1)!.ending!.trickId = 'wala'; }],
    ['duplicate-id', (c: Content) => { first(c).claims[1]!.id = first(c).claims[0]!.id; }],
  ])('catches %s', (code, change) => expect(integrity(sample(change))).toContain(code));
  it('lets the building costs and the story be withdrawn on their own', () => {
    expect(integrity(sample((c) => { c.unitCosts.status = 'draft'; c.story.status = 'draft'; }))).toEqual([]);
  });
  it('lets the featured case be withdrawn, once the room and the lobby are withdrawn with it', () => {
    expect(integrity(sample((c) => { first(c).case.status = 'draft'; c.rooms[0]!.status = 'draft'; c.lobby.status = 'draft'; }))).toEqual([]);
  });
});
