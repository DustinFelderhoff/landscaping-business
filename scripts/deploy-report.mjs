// Deploy readiness report. Never publishes. Records whether QA passed and whether the owner has approved publishing.
// Usage: node scripts/deploy-report.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const qa = existsSync(join(root, 'logs/evals/web-qa.json')) ? JSON.parse(readFileSync(join(root, 'logs/evals/web-qa.json'), 'utf8')) : { passed: false };
const decisions = existsSync(join(root, 'knowledge/owner-decisions.jsonl')) ? readFileSync(join(root, 'knowledge/owner-decisions.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const approval = decisions.find((d) => d.scope === 'deploy-approval' && d.status === 'approved');
const wf = existsSync(join(root, '.github/workflows/pages.yml'));
const report = {
  schema: 1, produced_by: 'deploy-agent', generated: '2026-12-22', target: 'GitHub Pages', source_dir: 'site/', remote: 'origin (github.com/DustinFelderhoff/landscaping-business)',
  qa_passed: qa.passed === true, owner_approval_recorded: !!approval, workflow_present: wf, published: false,
  status: qa.passed && approval ? 'ready-to-publish' : 'ready-pending-owner-approval',
  next_steps: ['Owner reviews the site locally (npx serve site, or open site/index.html).', 'Owner records approval: append {"scope":"deploy-approval","status":"approved"} to knowledge/owner-decisions.jsonl via owner-input-agent.', 'Owner commits and pushes (this agent never pushes).', 'Owner enables GitHub Pages: Settings > Pages > Source = GitHub Actions.', 'The workflow .github/workflows/pages.yml validates, rebuilds, and deploys site/.'],
};
mkdirSync(join(root, 'logs'), { recursive: true }); writeFileSync(join(root, 'logs/deploy-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`deploy-report: ${report.status} (qa_passed=${report.qa_passed}, approval=${report.owner_approval_recorded}, published=false)`);
