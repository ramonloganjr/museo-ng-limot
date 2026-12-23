/** Proves the promise with the real command: production refuses samples, and opens for reviewed records. */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { releasableFixture } from '../helpers/fixture.ts';

const temp: string[] = [];
afterAll(() => { for (const d of temp) rmSync(d, { recursive: true, force: true }); });

function build(env: Record<string, string>) {
  // On the project's own drive, because Astro moves files into place and cannot move them between drives.
  mkdirSync('node_modules/.cache', { recursive: true });
  const out = mkdtempSync(resolve('node_modules/.cache/museo-release-'));
  temp.push(out);
  const dir = join(out, 'dist');
  const { MUSEO_RELEASE: _, MUSEO_CONTENT_DIR: __, SITE_URL: ___, ...clean } = process.env;
  return new Promise<{ code: number | null; log: string; dir: string }>((ok) => {
    const p = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dir], { env: { ...clean, ...env, NO_COLOR: '1' } });
    let log = '';
    p.stdout.on('data', (d) => { log += d; });
    p.stderr.on('data', (d) => { log += d; });
    p.on('close', (code) => ok({ code, log, dir }));
  });
}

const edit = (dir: string, file: string, change: (o: Record<string, any>) => void) => { const p = join(dir, file); const o = JSON.parse(readFileSync(p, 'utf8')); change(o); writeFileSync(p, JSON.stringify(o)); };

const files = (dir: string) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).map((n) => n.replaceAll('\\', '/'));

// Each build has its own folder, so they can run beside each other.
describe.concurrent('astro build in production', () => {
  it('refuses the sample records and writes nothing', async () => {
    const r = await build({ SITE_URL: 'https://museo.ph' });
    expect(r.code).not.toBe(0);
    expect(r.log).toContain('Release gate closed');
    expect(r.log).toContain('[sample] case:binhi');
    expect(r.log).toContain('[approvals] room:pork-barrel');
    expect(r.log).toContain('[reply-address] museum');
    expect(existsSync(r.dir) ? readdirSync(r.dir) : []).toEqual([]);
  });
  it('refuses real records that only one person approved', async () => {
    const f = releasableFixture(1);
    const r = await build({ SITE_URL: 'https://museo.ph', MUSEO_CONTENT_DIR: f.dir });
    f.cleanup();
    expect(r.code).not.toBe(0);
    expect(r.log).toContain('Has 1 of 2 approvals');
    expect(r.log).not.toContain('[sample]');
  });
  it('builds reviewed records with no sample label, an index, and a sitemap', async () => {
    const f = releasableFixture(2);
    const r = await build({ SITE_URL: 'https://museo.ph', MUSEO_CONTENT_DIR: f.dir });
    f.cleanup();
    expect(r.log).toContain('Complete!');
    expect(r.code).toBe(0);
    const home = readFileSync(join(r.dir, 'index.html'), 'utf8');
    expect(home).not.toContain('SAMPLE DATA');
    expect(r.log).toMatch(/Tanong sa Museo passed all \d{3,} questions/);
    expect(existsSync(join(r.dir, 'tanong/index.html'))).toBe(true);
    expect(home).not.toContain('noindex');
    expect(home).toContain('https://museo.ph/cards/fil/lobby.png');
    const map = readFileSync(join(r.dir, 'sitemap.xml'), 'utf8');
    expect(map).toContain('<loc>https://museo.ph/en/orasan/</loc>');
    expect(map).not.toMatch(/panahon\/\d{4}/);
    expect(readFileSync(join(r.dir, 'robots.txt'), 'utf8')).toContain('Sitemap: https://museo.ph/sitemap.xml');
    expect(readFileSync(join(r.dir, '_headers'), 'utf8')).not.toContain('X-Robots-Tag');
    expect(readdirSync(join(r.dir, 'datos')).some((n) => n.includes('SAMPLE'))).toBe(false);
    // With no samples left in the museum, real records need no label to set them apart.
    expect(readFileSync(join(r.dir, 'bayan/index.html'), 'utf8')).not.toMatch(/class="(real|sample)"/);
  });
  it('takes down any room an editor withdraws, and no link is left pointing at it', async () => {
    const f = releasableFixture(2);
    edit(f.dir, 'unit-costs.json', (o) => { o.status = 'draft'; });
    edit(f.dir, 'story/engineer.json', (o) => { o.status = 'draft'; });
    edit(f.dir, 'palusot.json', (o) => { o.status = 'draft'; });
    edit(f.dir, 'tanong.json', (o) => { o.status = 'draft'; });
    edit(f.dir, 'reference/audits.json', (o) => { o.status = 'draft'; });
    for (const v of readdirSync(join(f.dir, 'voices')).filter((n) => n.endsWith('.json'))) edit(f.dir, `voices/${v}`, (o) => { o.status = 'draft'; });
    const r = await build({ SITE_URL: 'https://museo.ph', MUSEO_CONTENT_DIR: f.dir });
    f.cleanup();
    expect(r.log).toContain('Complete!');
    expect(r.code).toBe(0);
    for (const gone of ['ikaw-ang-engineer', 'hindi-naitayo', 'palusot-bingo', 'boses-ng-baha', 'tanong', 'bayan']) {
      // No page and no share card. The template's own script and stylesheet are named after it, and they stay.
      expect(files(r.dir).filter((n) => n.includes(gone) && !n.startsWith('_astro/')), gone).toEqual([]);
      // No link, search entry, or saved list. The method memo may still explain how the room counts.
      const address = new RegExp(['tanong', 'bayan'].includes(gone) ? `"[^"]*/${gone}(/|\\.png)` : `(silid|cards/\\w+)/${gone}`);
      expect(files(r.dir).filter((n) => /\.(html|xml|json|csv|js)$/.test(n) && address.test(readFileSync(join(r.dir, n), 'utf8'))), gone).toEqual([]);
    }
    expect(existsSync(join(r.dir, 'silid/magkano-dapat/index.html'))).toBe(true);
    // The audit opinions take their finder's list and their table with them.
    expect(files(r.dir).filter((n) => /bayan-\w+\.json$|audit-opinions/.test(n))).toEqual([]);
    // A withdrawn story takes its recording with it.
    expect(files(r.dir).filter((n) => n.endsWith('.mp3'))).toEqual([]);
  });
  it('takes down the featured case with no new approvals, and leaves no trace of it', async () => {
    const f = releasableFixture(2);
    edit(f.dir, 'cases/binhi.json', (o) => { o.case.status = 'draft'; });
    edit(f.dir, 'rooms/pork-barrel.json', (o) => { o.status = 'draft'; });
    edit(f.dir, 'lobby.json', (o) => { o.status = 'draft'; });
    const binhi = JSON.parse(readFileSync(join(f.dir, 'cases/binhi.json'), 'utf8')) as { people: { name: string }[]; case: { slug: string; title: { fil: string; en: string } }; charges: { docket: string }[] };
    const r = await build({ SITE_URL: 'https://museo.ph', MUSEO_CONTENT_DIR: f.dir });
    f.cleanup();
    expect(r.log).toContain('Complete!');
    expect(r.code).toBe(0);
    expect(existsSync(join(r.dir, 'silid/pork-barrel'))).toBe(false);
    const words = [binhi.case.slug, binhi.case.title.fil, binhi.case.title.en, ...binhi.people.map((p) => p.name), ...binhi.charges.map((c) => c.docket)];
    const all = files(r.dir);
    const text = all.filter((n) => /\.(html|js|css|json|csv|xml|txt|svg|webmanifest)$/.test(n));
    expect(text.length).toBeGreaterThan(150);
    // The template's own script and stylesheet stay, and the search below reads them too.
    // Share cards are pictures, so their names are checked. The search index is compressed, so it is opened first.
    expect(all.filter((n) => n.includes(binhi.case.slug) || (n.includes('pork-barrel') && !n.startsWith('_astro')))).toEqual([]);
    const index = all.filter((n) => /\.pf_fragment$/.test(n)).map((n) => gunzipSync(readFileSync(join(r.dir, n))).toString('utf8'));
    expect(index.length).toBeGreaterThan(5);
    expect(words.filter((w) => index.some((body) => body.includes(w)))).toEqual([]);
    const left = text.flatMap((n) => { const body = readFileSync(join(r.dir, n), 'utf8'); return words.filter((w) => n.includes(w) || body.includes(w)).map((w) => `${w} in ${n}`); });
    expect(left).toEqual([]);
  });
});
