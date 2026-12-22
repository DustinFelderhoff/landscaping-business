// Runs every generator and check in dependency order. Usage: node scripts/build-all.mjs
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (script, args = [], tolerate = false) => {
  process.stdout.write(`\n$ node scripts/${script} ${args.join(' ')}\n`);
  try { execFileSync('node', [join('scripts', script), ...args], { cwd: root, stdio: 'inherit' }); } catch (e) { if (!tolerate) { console.error(`FAILED: ${script} (exit ${e.status})`); process.exit(e.status ?? 1); } }
};
run('run-demo.mjs');
run('adapt-harness.mjs');
run('build-portal.mjs');
run('web-qa.mjs', [], true);       // first pass may flag links to logs written later; the final pass decides
run('deploy-report.mjs');
run('gate.mjs', ['--all', '--write'], true);
run('build-portal.mjs');          // second pass so the pages show the first complete gate results
run('web-qa.mjs');
run('deploy-report.mjs');
run('gate.mjs', ['--all', '--write']);
run('build-portal.mjs');          // third pass: pages embed the converged results (results no longer change)
run('web-qa.mjs');
run('deploy-report.mjs');
run('gate.mjs', ['--all', '--write']);
run('validate-framework.mjs');
console.log('\nbuild-all: OK');
