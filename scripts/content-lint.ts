// `pnpm content:lint`: prints every style-guide issue in the content tables; exits 1 on blocking ones.
import { lintContent } from '../src/game/contentLint';

const issues = lintContent();
const byRule = new Map<string, number>();
for (const i of issues) byRule.set(i.rule, (byRule.get(i.rule) ?? 0) + 1);
for (const i of issues)
  console.log(`${i.blocking ? 'BLOCK' : 'note '} ${i.rule.padEnd(15)} ${i.where}: ${i.text}`);
console.log(`\n${issues.length} issue(s): ${[...byRule].map(([r, n]) => `${r} ${n}`).join(' · ')}`);
process.exit(issues.some((i) => i.blocking) ? 1 : 0);
