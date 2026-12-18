// Usage: node --experimental-strip-types compare.mjs <golden dir> <new dir> [regex] — prints the scenarios whose capture
// from the new app differs from the prototype's golden, after the owner-approved changes (as the e2e spec compares).
import { readFileSync, readdirSync } from 'node:fs';
import { MAP_SCENARIOS, withApprovedChanges } from '../../e2e/map/scenarios.ts';

const [goldenDir, newDir, regex] = process.argv.slice(2);
const only = regex ? new RegExp(regex) : null;
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
for (const file of readdirSync(newDir).filter((f) => f.endsWith('.txt'))) {
  const name = file.slice(0, -4),
    sc = MAP_SCENARIOS.find((s) => s.name === name);
  if (!sc || (only && !only.test(name))) continue;
  const expected = withApprovedChanges(read(`${goldenDir}/${file}`), sc.query).split('\n'),
    got = read(`${newDir}/${file}`).split('\n');
  const lines =
    expected.filter((l, i) => l !== got[i]).length + Math.abs(expected.length - got.length);
  if (lines) console.log(`DIFF ${file} ${lines}`);
}
