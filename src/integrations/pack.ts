/**
 * The classroom pack: the whole museum in one language as plain files, for a school with no signal.
 * It is cut from the finished pages, so a copy can never say something the site does not.
 * A page opened from a folder cannot load scripts, so they are taken out. Every page is complete without them.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import type { Lang } from '../i18n/text.ts';

type Page = { path: string; html: string };
export type Entry = { name: string; body: Buffer };

/** A small zip writer. Every entry carries the same date, so the same content always gives the same file. */
export function zip(entries: Entry[], date: string): Buffer {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const day = ((y - 1980) << 9) | (m << 5) | d;
  const parts: Buffer[] = [];
  const index: Buffer[] = [];
  let at = 0;
  for (const { name, body } of entries) {
    const packed = deflateRawSync(body, { level: 9 });
    const small = packed.length < body.length;
    const data = small ? packed : body;
    const label = Buffer.from(name, 'utf8');
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(0x0800, 2);
    common.writeUInt16LE(small ? 8 : 0, 4);
    common.writeUInt16LE(0, 6);
    common.writeUInt16LE(day, 8);
    common.writeUInt32LE(crc32(body), 10);
    common.writeUInt32LE(data.length, 14);
    common.writeUInt32LE(body.length, 18);
    common.writeUInt16LE(label.length, 22);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), common, label, data);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(at, 10);
    index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), common, place, label);
    at += 30 + label.length + data.length;
  }
  const size = index.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1');
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...index, end]);
}

const FOLDER = 'museo';
export const START: Record<Lang, string> = { fil: 'BUKSAN-ITO.html', en: 'OPEN-THIS.html' };
const NOTE: Record<Lang, (d: string) => string> = {
  fil: (d) => `Offline na kopya, ${d}. Nasa site ang mga bagong pagwawasto.`,
  en: (d) => `Offline copy, ${d}. The site has any newer corrections.`,
};
/** Takes out every element that starts like this, with everything inside it. */
export function without(html: string, opening: RegExp): string {
  for (let m = opening.exec(html); m; m = opening.exec(html)) {
    const tag = /^<(\w+)/.exec(m[0])![1]!;
    const tags = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
    tags.lastIndex = m.index;
    let depth = 0;
    do {
      const next = tags.exec(html);
      if (!next) throw new Error(`The classroom pack found a <${tag}> that never closes: ${m[0]}`);
      depth += next[1] ? -1 : 1;
    } while (depth);
    html = html.slice(0, m.index) + html.slice(tags.lastIndex);
  }
  return html;
}

/** The copy has no search, no other language, and no switches, and a phone cannot save a room out of it. Light or dark follows the device. */
const LEFT_OUT = /^\/(en\/)?(hanap|offline|404)/;

export function packEntries(dist: string, pages: Page[], lang: Lang, date: string): Entry[] {
  const root = lang === 'en' ? '/en/' : '/';
  const mine = pages.filter((p) => (lang === 'en' ? p.path.startsWith('/en/') : !p.path.startsWith('/en/')) && p.path.endsWith('/') && !LEFT_OUT.test(p.path));
  const inside = new Map(mine.map((p) => [p.path, `${FOLDER}/${p.path.slice(root.length)}index.html`]));
  const files = new Map<string, string>();
  const place = (url: string): string | undefined => {
    const page = inside.get(url);
    if (page) return page;
    if (!/^\/(_astro|boses|datos)\/|^\/icon\.svg$/.test(url) || !existsSync(join(dist, url))) return undefined;
    const name = `${FOLDER}${url}`;
    files.set(url, name);
    return name;
  };
  const relink = (html: string, self: string): string => {
    const from = posix.dirname(self);
    const to = (url: string): string | undefined => {
      const [path = '', anchor] = url.split('#');
      const found = place(path);
      return found && `${posix.relative(from, found)}${anchor ? `#${anchor}` : ''}`;
    };
    return without(without(html.replace(/<script[\s\S]*?<\/script>/g, ''), /<div class="(?:save|tools)"/), /<section[^>]*\sdata-online/)
      .replace(/<link[^>]*\srel="(?:canonical|alternate|manifest|apple-touch-icon|modulepreload|preload)"[^>]*>|<meta[^>]*\s(?:property="og:|name="twitter:)[^>]*>/g, '')
      .replace(/<li><a\s[^>]*href="\/(?:en\/)?hanap\/"[^>]*>[^<]*<\/a><\/li>/g, '')
      .replace(/<a\s[^>]*?href="(\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, url: string, text: string) => {
        const link = to(url);
        // A link that leads outside the copy keeps its words. A download that cannot work here is taken out.
        return link ? all.replace(`href="${url}"`, `href="${link}"`) : /\sdownload/.test(all.slice(0, all.indexOf('>'))) ? '' : text;
      })
      .replace(/(<(?:link|img|audio|source)\s[^>]*?(?:href|src)=")(\/[^"]*)"/g, (_, start: string, url: string) => {
        const link = to(url);
        if (!link) throw new Error(`The classroom pack needs ${url}, which is not a file it can hold.`);
        return `${start}${link}"`;
      })
      .replace('</head>', '<style>.copy{color:var(--ink-2);padding:.75rem var(--gutter) .25rem;font:var(--type-small);text-align:center;max-width:none}@media print{.copy{display:none}}</style></head>')
      .replace('<header class="top">', `<p class="copy">${NOTE[lang](date)}</p><header class="top">`);
  };
  const made = mine.map((p) => ({ name: inside.get(p.path)!, body: Buffer.from(relink(p.html, inside.get(p.path)!)) }));
  const klase = mine.find((p) => p.path === `${root}klase/`)!;
  const first = { name: START[lang], body: Buffer.from(relink(klase.html, START[lang])) };
  // A style sheet names its fonts, and a font sits beside it.
  const queue = [...files.keys()];
  const extra: Entry[] = [];
  for (let url = queue.shift(); url; url = queue.shift()) {
    let body = readFileSync(join(dist, url));
    if (url.endsWith('.css')) {
      body = Buffer.from(body.toString('utf8').replace(/url\((["']?)(\/_astro\/[\w.\-]+)\1\)/g, (_, _q, u: string) => {
        if (!files.has(u)) { place(u); queue.push(u); }
        return `url(${posix.basename(u)})`;
      }));
    }
    extra.push({ name: `${FOLDER}${url}`, body });
  }
  return [first, ...made, ...extra.sort((a, b) => a.name.localeCompare(b.name)), { name: `${FOLDER}/licenses.txt`, body: readFileSync(join(dist, 'licenses.txt')) }];
}
