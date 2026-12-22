/**
 * npm run review:hash              lists every record, its hash, and its approvals
 * npm run review:hash -- case:id   prints a review entry to fill in
 */
import { checkContent } from '../src/data/gate.ts';
import { loadContent } from '../src/data/load.ts';

const content = loadContent();
const wanted = process.argv[2];
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
if (wanted) {
  const unit = content.units.find((u) => u.key === wanted);
  if (!unit) { console.error(`No record called "${wanted}". Records: ${content.units.map((u) => u.key).join(', ')}`); process.exit(1); }
  console.log(`${unit.file}\n`);
  console.log(JSON.stringify({ record: unit.key, recordHash: unit.hash, reviewer: '', date: today, decision: 'approve' }, null, 2));
} else {
  const issues = checkContent(content);
  for (const u of content.units) {
    const open = issues.filter((i) => i.record === u.key);
    console.log(`${u.key}\n  ${u.hash}\n  ${open.length ? open.map((i) => i.message).join('\n  ') : 'Ready to publish'}`);
  }
}
