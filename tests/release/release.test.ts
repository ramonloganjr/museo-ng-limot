/** Proves the promise with the real command: production refuses samples, and opens for reviewed records. */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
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

describe('astro build in production', () => {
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
    expect(home).not.toContain('noindex');
    expect(home).toContain('https://museo.ph/cards/fil/lobby.png');
    const map = readFileSync(join(r.dir, 'sitemap.xml'), 'utf8');
    expect(map).toContain('<loc>https://museo.ph/en/orasan/</loc>');
    expect(map).not.toMatch(/panahon\/\d{4}/);
    expect(readFileSync(join(r.dir, 'robots.txt'), 'utf8')).toContain('Sitemap: https://museo.ph/sitemap.xml');
    expect(readFileSync(join(r.dir, '_headers'), 'utf8')).not.toContain('X-Robots-Tag');
    expect(readdirSync(join(r.dir, 'datos')).some((n) => n.includes('SAMPLE'))).toBe(false);
  });
});
