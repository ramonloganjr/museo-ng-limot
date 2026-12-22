/** npm run build:preview. Production uses plain `astro build`, where the full gate is the default. */
import { spawnSync } from 'node:child_process';
const r = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, MUSEO_RELEASE: 'preview' } });
process.exit(r.status ?? 1);
