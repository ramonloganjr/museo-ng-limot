/**
 * npm run licenses. Writes THIRD-PARTY-LICENSES.txt, which the site serves at /licenses.txt.
 * Lists only what visitors receive. Build tools stay on the maintainer's computer.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OFL = 'Changed for this site: reduced to the characters it prints, saved as WOFF2 and TTF, and the ₱ kept in its own small file. No Reserved Font Name is declared.';
const SHIPPED: { name: string; use: string; note?: string }[] = [
  { name: 'gsap', use: 'Animation in the Pork Barrel Room', note: `Copyright 2008-2026, GreenSock. All rights reserved.
Subject to the terms at https://gsap.com/standard-license

GSAP is not open source. It uses GreenSock's own Standard "no charge" licence, read on 2026-12-22
(effective 2025-04-30, last modified 2025-05-30). In short, in our words and not as legal advice:
free on commercial and non-commercial sites, formerly paid plugins included; notices must stay in place;
not allowed inside a tool that lets people build animations without code in competition with Webflow.
This museum is not such a tool. Read the terms again before upgrading.` },
  { name: 'ogl', use: 'Paper and ink shader, Enhanced tier only', note: 'Released into the public domain under the Unlicense: https://unlicense.org' },
  { name: 'preact', use: 'The Sa Panahon Mo form' },
  { name: '@preact/signals', use: 'Loaded with the Preact island' },
  { name: '@preact/signals-core', use: 'Loaded with the Preact island' },
  { name: 'astro', use: 'Small script that starts the Preact island' },
  { name: '@astrojs/preact', use: 'Small script that starts the Preact island' },
  { name: 'pagefind', use: 'Search' },
  { name: '@fontsource-variable/inter', use: 'The font on every page and share card', note: OFL },
  { name: 'lucide', use: 'Every icon. The few it does not have are drawn for this site in src/art/icons.ts', note: 'Changed for this site: only the icons it uses are kept, and each is printed into the page as a drawing.' },
];
const line = '='.repeat(78);
const parts = SHIPPED.map(({ name, use, note }) => {
  const dir = join('node_modules', name);
  const { version, license } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version: string; license: string };
  const file = ['LICENSE', 'LICENSE/LICENSE'].map((f) => join(dir, f)).find((f) => existsSync(f) && statSync(f).isFile());
  if (!file && !note) throw new Error(`${name} has no licence text`);
  return [line, `${name} ${version}`, `Used for: ${use}`, `Licence: ${license}`, line, '', ...(note ? [note, ''] : []), ...(file ? [readFileSync(file, 'utf8').replaceAll('\r\n', '\n').trim(), ''] : [])].join('\n');
});
writeFileSync('THIRD-PARTY-LICENSES.txt', `Museo ng Limot: third-party software and fonts delivered to visitors\nWritten by scripts/licenses.ts. Run npm run licenses after changing a package.\n\n${parts.join('\n')}`);
console.log(`THIRD-PARTY-LICENSES.txt: ${SHIPPED.length} entries`);
