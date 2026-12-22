import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent } from '../../src/data/load.ts';

/**
 * A copy of the sample content dressed as releasable records, in a temporary folder.
 * Used only to prove that the gate opens when it should. The people in it are still fictional.
 */
export function releasableFixture(approvals = 2) {
  const dir = mkdtempSync(join(tmpdir(), 'museo-fixture-'));
  cpSync('content', dir, { recursive: true });
  const real = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(real);
    if (!value || typeof value !== 'object') return value;
    const o = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, real(v)]));
    if ('isSample' in o) o['isSample'] = false;
    if ('accessedOn' in o && 'archiveUrl' in o) Object.assign(o, { url: 'https://fixture.invalid/doc.pdf', accessedOn: '2026-01-02', sha256: 'a'.repeat(64), archiveUrl: 'https://archive.fixture.invalid/doc.pdf' });
    return o;
  };
  const files = [...readdirSync(join(dir, 'cases')).map((f) => join('cases', f)), ...readdirSync(join(dir, 'rooms')).map((f) => join('rooms', f)), ...readdirSync(join(dir, 'voices')).filter((f) => f.endsWith('.json')).map((f) => join('voices', f)), 'tanong.json', 'lobby.json', 'corrections.json', 'unit-costs.json'];
  for (const f of files) writeFileSync(join(dir, f), JSON.stringify(real(JSON.parse(readFileSync(join(dir, f), 'utf8')))));
  writeFileSync(join(dir, 'museum.json'), JSON.stringify({ ...JSON.parse(readFileSync('content/museum.json', 'utf8')), replyEmail: 'sagot@fixture.invalid' }));
  const reviews = loadContent(dir).units.flatMap((u) =>
    Array.from({ length: approvals }, (_, i) => ({ record: u.key, recordHash: u.hash, reviewer: `reviewer-${i + 1}`, date: '2026-12-01', decision: 'approve' })),
  );
  mkdirSync(join(dir, 'reviews'), { recursive: true });
  writeFileSync(join(dir, 'reviews', 'all.json'), JSON.stringify(reviews));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}
