/**
 * npm run archive            packs dist/ and a hash of every file into release/
 * npm run archive -- drill   unpacks the newest package somewhere else, serves it, and checks every file
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { sha256 } from '../src/data/hash.ts';
import { walk } from '../src/integrations/finalize.ts';
import { serve } from './serve.ts';

const tar = (args: string[], cwd: string) => { const r = spawnSync('tar', args, { cwd, stdio: 'inherit' }); if (r.status !== 0) throw new Error('tar failed'); };
if (process.argv[2] !== 'drill') {
  if (!existsSync('dist/version.json')) throw new Error('Build the site first');
  const { version } = JSON.parse(readFileSync('dist/version.json', 'utf8')) as { version: string };
  const name = `museo-${version}`;
  rmSync(join('release', name), { recursive: true, force: true });
  mkdirSync(join('release', name), { recursive: true });
  cpSync('dist', join('release', name, 'site'), { recursive: true });
  writeFileSync(join('release', name, 'SHA256SUMS'), walk('dist').sort().map((f) => `${sha256(readFileSync(f))}  ${relative('dist', f).replaceAll('\\', '/')}`).join('\n') + '\n');
  tar(['-czf', `${name}.tgz`, name], 'release');
  rmSync(join('release', name), { recursive: true });
  const file = join('release', `${name}.tgz`);
  console.log(`${file}  ${(statSync(file).size / 1024 / 1024).toFixed(1)} MB\nsha256 ${sha256(readFileSync(file))}`);
} else {
  const started = Date.now();
  const newest = readdirSync('release').filter((f) => f.endsWith('.tgz')).sort((a, b) => statSync(join('release', b)).mtimeMs - statSync(join('release', a)).mtimeMs)[0];
  if (!newest) throw new Error('Nothing to restore. Run npm run archive first');
  const spare = mkdtempSync(resolve('release', 'drill-'));
  tar(['-xzf', join('..', newest)], spare);
  const home = join(spare, newest.replace(/\.tgz$/, ''));
  const sums = readFileSync(join(home, 'SHA256SUMS'), 'utf8').trim().split('\n').map((l) => l.split('  ') as [string, string]);
  const { url, close } = await serve(join(home, 'site'));
  const bad: string[] = [];
  for (const [sum, path] of sums) {
    if (path === '_headers') { if (sha256(readFileSync(join(home, 'site', path))) !== sum) bad.push(path); continue; }
    const res = await fetch(`${url}/${path.split('/').map(encodeURIComponent).join('/')}`, { headers: { 'accept-encoding': 'identity' } });
    if (!res.ok || sha256(new Uint8Array(await res.arrayBuffer())) !== sum) bad.push(path);
  }
  const csp = (await fetch(url)).headers.get('content-security-policy');
  await close();
  rmSync(spare, { recursive: true });
  if (bad.length || !csp) { console.error(`Restore failed:\n${bad.join('\n')}${csp ? '' : '\nno security policy'}`); process.exit(1); }
  console.log(`${newest}: ${sums.length} files restored, served, and matched their hashes, with the security headers, in ${((Date.now() - started) / 1000).toFixed(1)} s.`);
}
