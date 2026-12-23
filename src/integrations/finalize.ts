/**
 * Runs after every build, on the finished files. It fails the build when a promise is broken:
 * a dead link, a missing sample label, an inline style, or a character no font can draw.
 * Then it writes the headers, the search index, the offline worker, and the sitemap.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import type { AstroIntegrationLogger } from 'astro';
import { transform } from 'esbuild';
import * as pagefind from 'pagefind';
import { GLYPHS } from '../../scripts/glyphs.ts';
import { releaseMode } from '../data/gate.ts';
import { loadContent } from '../data/load.ts';
import { ask, exam } from '../data/site.ts';
import { fileSize, formatDate } from '../i18n/format.ts';
import { plain, type Lang } from '../i18n/text.ts';
import { STATUS } from '../i18n/ui.ts';
import { packEntries, zip } from './pack.ts';

type Page = { path: string; file: string; html: string };
const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (s: string) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITY[e] ?? all)));
const hash = (s: string | Buffer, n = 16) => createHash('sha256').update(s).digest('hex').slice(0, n);

export const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));

/** Files a page needs before any optional script: styles, fonts, and statically imported scripts. */
export function assetsOf(dist: string, html: string): string[] {
  const found = new Set<string>();
  const queue = [...html.matchAll(/["'(](\/_astro\/[\w.\-]+)/g)].map((m) => m[1]!);
  while (queue.length) {
    const path = queue.pop()!;
    if (found.has(path) || !existsSync(join(dist, path))) continue;
    found.add(path);
    if (path.endsWith('.css')) queue.push(...[...readFileSync(join(dist, path), 'utf8').matchAll(/url\(["']?(\/_astro\/[\w.\-]+)/g)].map((m) => m[1]!));
    if (path.endsWith('.js')) queue.push(...[...readFileSync(join(dist, path), 'utf8').matchAll(/(?:from|import)\s*["']\.\/([\w.\-]+)["']/g)].map((m) => `/_astro/${m[1]}`));
  }
  return [...found].sort();
}
export const gz = (b: Buffer | string): number => gzipSync(b, { level: 6 }).length;
const ZIP = /\.(html|css|js|json|svg|csv|txt|xml|webmanifest)$/;
export const wireSize = (file: string): number => { const b = readFileSync(file); return ZIP.test(file) ? gz(b) : b.length; };

export async function finalize(url: URL, logger: AstroIntegrationLogger): Promise<void> {
  const dist = fileURLToPath(url);
  const release = releaseMode();
  const site = process.env['SITE_URL'] || 'https://museo-ng-limot.example';
  const content = loadContent();
  const sample = content.units.some((u) => u.isSample && u.status === 'published');
  const problems: string[] = [];
  const pages: Page[] = walk(dist).filter((f) => f.endsWith('.html')).map((file) => ({ file, path: `/${relative(dist, file).replaceAll('\\', '/').replace(/index\.html$/, '')}`, html: readFileSync(file, 'utf8') }));

  // 1. "Save this room": the real file list and its real compressed size.
  const rooms: Record<string, string[]> = {};
  for (const p of pages) {
    if (!p.html.includes('%SAVE_URLS:')) continue;
    // The larger tiers are left out. A saved room is the Core version, which is complete on its own.
    // Recordings are kept with the room they belong to.
    const sounds = [...new Set([...p.html.matchAll(/\ssrc="(\/boses\/[\w.\-]+)"/g)].map((m) => m[1]!))];
    const urls = [p.path, ...assetsOf(dist, p.html).filter((a) => !/\/(gsap|room|receipts|flood|ink-shader|ink-worker)[.-]/.test(a)), ...sounds];
    rooms[p.path] = urls;
    const kb = Math.ceil(urls.reduce((n, u) => n + wireSize(u === p.path ? p.file : join(dist, u)), 0) / 1024);
    p.html = p.html.replaceAll(`%SAVE_URLS:${p.path}%`, urls.join(' ')).replaceAll(`%SAVE_KB:${p.path}%`, String(kb));
    if (/%SAVE_/.test(p.html)) problems.push(`${p.path}: a save placeholder was not filled in`);
    writeFileSync(p.file, p.html);
  }

  // The classroom pack holds the finished pages, so it is cut after everything else in them is final.
  for (const lang of ['fil', 'en'] as Lang[]) {
    const page = pages.find((p) => p.path === (lang === 'en' ? '/en/klase/' : '/klase/'));
    if (!page) continue;
    const date = page.html.match(/name="museo:content-date" content="([\d-]+)"/)![1]!;
    const pack = zip(packEntries(dist, pages, lang, formatDate(date, lang)), date);
    writeFileSync(join(dist, 'klase', `museo-klase-${lang}.zip`), pack);
    page.html = page.html.replaceAll('%PACK_SIZE%', fileSize(pack.length));
    writeFileSync(page.file, page.html);
  }

  // 2. Checks on every page.
  const allowed = new Set([...GLYPHS, '₱', '\n']);
  const ids = new Map(pages.map((p) => [p.path, new Set([...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!))]));
  const inline = new Set<string>();
  const styles = new Set<string>();
  const sha = (s: string) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
  for (const p of pages) {
    for (const m of p.html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)) if (m[2]!.trim()) inline.add(sha(m[2]!));
    // Astro prints one tiny rule for its islands. It is allowed by hash, and nothing else is.
    for (const m of p.html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
      if (m[1] === 'astro-island,astro-slot,astro-static-slot{display:contents}') styles.add(sha(m[1]));
      else problems.push(`${p.path}: has an inline <style>, which the security policy blocks`);
    }
    if (/<[^>]+\sstyle="/.test(p.html)) problems.push(`${p.path}: has an inline style attribute, which the security policy blocks`);
    for (const m of p.html.matchAll(/<[^>]+\s(on[a-z]+)="/g)) problems.push(`${p.path}: has an inline ${m[1]} handler`);

    const body = decode(p.html.replace(/^[\s\S]*?<body/, '<body').replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' '));
    const odd = [...new Set([...body].filter((ch) => !allowed.has(ch) && !/\s/.test(ch)))];
    if (odd.length) problems.push(`${p.path}: prints ${odd.map((c) => `"${c}"`).join(', ')}, which the fonts do not have. Add it to scripts/glyphs.ts and run npm run fonts`);

    const labelled = p.html.includes('class="sample"');
    if (labelled && p.html.includes('class="real"')) problems.push(`${p.path}: says its records are both real and samples`);
    if (release === 'production' && /SAMPLE DATA/.test(p.html)) problems.push(`${p.path}: a production page mentions SAMPLE DATA`);
    if (sample && !labelled && /\/kaso\/|class="docket"|class="life/.test(p.html.replace(/<footer[\s\S]*/, '').replace(/<nav[\s\S]*?<\/nav>/, '')) && !p.path.endsWith('/hanap/')) problems.push(`${p.path}: shows sample records without the SAMPLE DATA label`);
    if (release === 'preview' && !p.html.includes('noindex')) problems.push(`${p.path}: a preview page can be indexed`);

    for (const m of p.html.matchAll(/\s(?:href|src|component-url|renderer-url)="([^"]*)"|property="og:image" content="([^"]*)"/g)) {
      let to = decode(m[1] ?? m[2] ?? '');
      if (to === '' || to === '#') { problems.push(`${p.path}: has an empty link`); continue; }
      if (to.startsWith(site)) to = to.slice(site.replace(/\/$/, '').length);
      if (/^(https?:|mailto:|data:)/.test(to)) { if (to.startsWith('http:')) problems.push(`${p.path}: links to ${to} without https`); continue; }
      const [path = '', anchor] = to.split('#');
      const target = path || p.path;
      const file = join(dist, target.endsWith('/') ? `${target}index.html` : target);
      if (!existsSync(file) && target !== '/404/') problems.push(`${p.path}: links to ${to}, which does not exist`);
      else if (anchor && target.endsWith('/') && !ids.get(target)?.has(anchor)) problems.push(`${p.path}: links to ${to}, but nothing there has that id`);
    }
  }
  // Every line Tanong sa Museo can say must be printed on the page it cites. Spaces are ignored, because tags split words.
  const bare = (s: string) => s.replace(/\s+/g, '');
  const printed = new Map<string, string>();
  const on = (path: string) => {
    if (!printed.has(path)) printed.set(path, bare(decode((pages.find((p) => p.path === path)?.html ?? '').replace(/^[\s\S]*?<main/, '<main').replace(/<\/footer>[\s\S]*$/, '').replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ''))));
    return printed.get(path)!;
  };
  for (const lang of ['fil', 'en'] as Lang[]) for (const c of ask?.cards[lang] ?? []) for (const l of c.lines) {
    const path = c.printed ?? c.entry.path.split('#')[0]!;
    for (const x of [l.lead, l.say, l.figure, l.note, ...(l.state ? [STATUS[l.state.status].word[lang], STATUS[l.state.status].term[lang]] : [])]) if (x && !on(path).includes(bare(plain(x)))) problems.push(`Tanong sa Museo (${lang}) would say "${plain(x)}" and cite ${path}, but that page does not print it`);
  }
  if (problems.length) {
    for (const x of [...new Set(problems)].slice(0, 40)) logger.error(x);
    throw new Error(`${problems.length} problem(s) in the finished pages.`);
  }

  // 3. Search index, made from pages that opted in.
  // On screen a label and its value stand apart because of the layout. Pagefind sees only the tags, and would index "PETSADisyembre"
  // as one word nobody can find. So it gets a space wherever one element ends and the next begins.
  const { index } = await pagefind.createIndex({});
  for (const p of pages) {
    if (!p.html.includes('data-pagefind-body')) continue;
    const { errors } = await index!.addHTMLFile({ sourcePath: relative(dist, p.file).replaceAll('\\', '/'), content: p.html.replace(/(<\/[a-z][a-z0-9]*>)(?=<[a-z])/gi, '$1 ') });
    if (errors.length) throw new Error(`The search index refused ${p.path}: ${errors.join('; ')}`);
  }
  await index!.writeFiles({ outputPath: join(dist, 'pagefind') });
  await pagefind.close();
  // The museum has its own search page, so Pagefind's ready-made interfaces are not shipped.
  for (const f of readdirSync(join(dist, 'pagefind'))) if (/-ui\.(js|css)$|^pagefind-highlight/.test(f)) rmSync(join(dist, 'pagefind', f));

  // 4. The worker and the version it compares against.
  const assets = walk(join(dist, '_astro')).map((f) => `/_astro/${relative(join(dist, '_astro'), f).replaceAll('\\', '/')}`).sort();
  const version = hash(pages.map((p) => p.path + hash(p.html)).sort().join() + assets.join());
  const shell = [...new Set(pages.filter((p) => p.path.endsWith('/offline/')).flatMap((p) => [p.path, ...assetsOf(dist, p.html)]))];
  const worker = readFileSync('src/sw/sw.js', 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace(/__SHELL__(?=;)/, () => JSON.stringify(shell));
  writeFileSync(join(dist, 'sw.js'), (await transform(worker, { minify: true, target: 'es2022', legalComments: 'none' })).code);
  writeFileSync(join(dist, 'version.json'), JSON.stringify({ version, rooms, assets }));

  // 5. Headers. One strict policy, and one exception for the search page's WebAssembly.
  // Pagefind runs in a worker, and a worker follows the policy sent with its own file.
  const scripts = ["'self'", ...inline].join(' ');
  const csp = (extra = '') => `default-src 'none'; script-src ${scripts}${extra}; style-src ${["'self'", ...styles].join(' ')}; img-src 'self' data:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  const search = (path: string) => `${path}\n  ! Content-Security-Policy\n  Content-Security-Policy: ${csp(" 'wasm-unsafe-eval'")}\n`;
  const headers = `# Written by src/integrations/finalize.ts. Do not edit.
/*
  Content-Security-Policy: ${csp()}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: accelerometer=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
${release === 'preview' ? '  X-Robots-Tag: noindex, nofollow\n' : ''}
${search('/hanap/*')}
${search('/en/hanap/*')}
${search('/pagefind/*')}
/_astro/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/cards/*
  ! Cross-Origin-Resource-Policy
  Cross-Origin-Resource-Policy: cross-origin

/sw.js
  ! Cache-Control
  Cache-Control: no-cache

/version.json
  ! Cache-Control
  Cache-Control: no-store
`;
  const long = headers.split('\n').find((l) => l.length > 2000);
  if (long) throw new Error('A header line is over the 2,000 characters Cloudflare allows.');
  writeFileSync(join(dist, '_headers'), headers);

  // 6. Robots and sitemap. A preview asks not to be indexed at all.
  const origin = site.replace(/\/$/, '');
  if (release === 'preview') writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  else {
    const open = pages.filter((p) => !p.html.includes('name="robots"')).map((p) => `<url><loc>${origin}${p.path}</loc></url>`).sort();
    writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${open.join('')}</urlset>\n`);
    writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  }
  if (ask) logger.info(`Tanong sa Museo passed all ${ask.tested} questions of its test, in both languages.`);
  else if (content.tanong.status === 'published') for (const x of [`Tanong sa Museo stays closed: ${exam.wrong.length} problem(s) in its test.`, ...exam.wrong.slice(0, 20)]) logger.warn(x);
  for (const x of ask ? exam.reasons.slice(0, 20) : []) logger.warn(`Tanong sa Museo declined for another reason than its test expects. ${x}`);
  logger.info(`${pages.length} pages checked. Version ${version}. ${Object.entries(rooms).map(([p, u]) => `${p} saves ${u.length} files`).join(', ')}.`);
}
