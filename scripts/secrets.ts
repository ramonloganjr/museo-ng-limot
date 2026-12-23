/** npm run secrets. Stops a password, key, or private file from entering the repository. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

export const RULES: [string, RegExp][] = [
  ['private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/],
  ['Google key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Slack token', /\bxox[abprs]-[0-9A-Za-z-]{10,}/],
  ['npm token', /\bnpm_[A-Za-z0-9]{36}\b/],
  ['secret in a setting', /(?:api[_-]?(?:key|token)|secret|passw(?:or)?d|auth[_-]?token)["']?\s*[:=]\s*["'][A-Za-z0-9+/=_-]{20,}["']/i],
];
const NEVER = /(^|\/)(\.env(\..*)?|id_(rsa|ed25519|ecdsa)|.*\.(pem|p12|pfx|key))$/;
export const scan = (text: string): string[] => RULES.filter(([, r]) => r.test(text)).map(([name]) => name);

if (process.argv[1]?.endsWith('secrets.ts')) {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0')
    // Git still lists a file that was deleted but not committed.
    .filter((f) => f && existsSync(f));
  const found: string[] = [];
  for (const f of files) {
    if (NEVER.test(f)) { found.push(`${f}: this kind of file must never be committed`); continue; }
    if (/\.(png|woff2?|ttf|ico)$/.test(f) || statSync(f).size > 5e6) continue;
    for (const name of scan(readFileSync(f, 'utf8'))) found.push(`${f}: looks like a ${name}`);
  }
  if (found.length) { console.error(found.join('\n')); process.exit(1); }
  console.log(`${files.length} files checked, no secrets found.`);
}
