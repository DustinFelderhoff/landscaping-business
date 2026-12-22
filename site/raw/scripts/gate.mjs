// Run the deterministic gates for one agent or all agents.
// Usage: node scripts/gate.mjs <agent-id> [--job demo-casper-001]
//        node scripts/gate.mjs --all [--write]     (--write also writes logs/verdicts.jsonl and logs/evals/report.json)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeCtx } from './lib/ctx.mjs';
import { makeGates } from './lib/gates.mjs';
import { validate } from './validate-framework.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2); const all = args.includes('--all'); const write = args.includes('--write');
const job = args.includes('--job') ? args[args.indexOf('--job') + 1] : 'demo-casper-001';
const agentArg = args.find((a) => !a.startsWith('--') && a !== job);
const TS = '2026-12-22T16:00:00.000Z';
const wf = (rel, s) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };

const fw = validate(root);
let qaLinks = true; try { qaLinks = JSON.parse(readFileSync(join(root, 'logs/evals/web-qa.json'), 'utf8')).broken_links === 0; } catch { qaLinks = false; }
const ctx = makeCtx(root, job, { frameworkOk: fw.checks.filter((c) => c.check !== 'H').every((c) => c.pass), linksOk: qaLinks });
const G = makeGates(ctx);

function runAgent(id) {
  const spec = ctx.specs[id]; if (!spec) throw new Error('unknown agent ' + id);
  return spec.gate.map((g) => {
    if (!g.automated) return { agent: id, gate: g.id, result: 'judged', detail: 'judged by a reviewer, not automated' };
    try { const r = G[g.id](); return { agent: id, gate: g.id, result: r.pass ? 'pass' : 'fail', detail: r.detail }; }
    catch (e) { return { agent: id, gate: g.id, result: 'not-run', detail: e.code === 'ENOENT' ? 'artifact not built yet' : e.message }; }
  });
}

if (!all) {
  if (!agentArg) { console.error('usage: gate.mjs <agent-id> | --all'); process.exit(2); }
  const rs = runAgent(agentArg); for (const r of rs) console.log(`${r.result.toUpperCase().padEnd(8)} ${r.gate} ${r.detail}`);
  process.exit(rs.some((r) => r.result === 'fail' || r.result === 'not-run') ? 1 : 0);
}

const results = Object.keys(ctx.specs).flatMap(runAgent);
const bySquad = {}; const byClass = {};
for (const r of results) { const s = ctx.specs[r.agent]; for (const [m, k] of [[bySquad, s.squad], [byClass, s.model_class]]) { m[k] ??= { pass: 0, fail: 0, judged: 0, not_run: 0 }; const key = r.result === 'not-run' ? 'not_run' : r.result; m[k][key]++; } }
const tot = { pass: 0, fail: 0, judged: 0, not_run: 0 }; for (const v of Object.values(bySquad)) for (const k of Object.keys(tot)) tot[k] += v[k];
for (const r of results.filter((x) => x.result === 'fail' || x.result === 'not-run')) console.log(`${r.result.toUpperCase().padEnd(8)} ${r.agent} ${r.gate} ${r.detail}`);
console.log(`gates: ${tot.pass} pass, ${tot.fail} fail, ${tot.not_run} not run, ${tot.judged} judged (not automated) across ${Object.keys(ctx.specs).length} agents`);

if (write) {
  const verdicts = results.map((r) => ({ ts: TS, agent: r.agent, artifact: ctx.specs[r.agent].produces[0], gate: r.gate, result: r.result, detail: r.detail, squad: ctx.specs[r.agent].squad, model_class: ctx.specs[r.agent].model_class, cost_usd: 0 }));
  wf('logs/verdicts.jsonl', verdicts.map((v) => JSON.stringify(v)).join('\n') + '\n');
  const reviews = ['design-review', 'render-review', 'estimate-review'].map((id) => { const a = ctx.art(id); return { artifact: id, verdict: a.verdict, checks: a.checks.length, failed: a.checks.filter((c) => !c.pass).length }; });
  const report = {
    schema: 1, produced_by: 'eval-agent', generated: TS, job,
    totals: { agents: Object.keys(ctx.specs).length, gates_total: results.length, ...tot }, by_squad: bySquad, by_model_class: byClass, reviews,
    framework_checks: fw.checks,
    cost: { llm_cost_usd: 0, note: 'The demo job is produced by deterministic scripts (scripts/run-demo.mjs). No model calls were made, so there is no model cost to report. A live run would log cost per stage in logs/costs.jsonl.' },
    ab_trials: [
      { id: 'AB-1', hypothesis: 'The full design squad beats a lead-designer-only run on design-review pass rate without more than 2x cost.', variable: 'granularity', arms: ['lead-designer only', 'lead-designer + aspect agents'], metric: ['design-review pass rate', 'takeoff variance vs expert', 'cost per job'], frozen_suite: 'demo-casper-001 plus 4 more synthetic lots (to be written)', cost_cap_usd: 25, status: 'planned' },
      { id: 'AB-2', hypothesis: 'A heavy model for planting-designer improves bloom coverage over a medium model.', variable: 'model routing', arms: ['medium', 'heavy'], metric: ['GATE-PER-2 coverage', 'design-review pass rate', 'cost'], frozen_suite: 'same as AB-1', cost_cap_usd: 15, status: 'planned' },
      { id: 'AB-3', hypothesis: 'The owner prefers the procedural pencil style with grain over a flat style.', variable: 'render style', arms: ['pencil + grain', 'flat color'], metric: ['blind owner preference'], frozen_suite: 'same plan rendered both ways', cost_cap_usd: 0, status: 'planned' },
    ],
    limitations: ['Job artifacts are seeded by scripts, not produced by live model calls.', 'Material prices are online reference prices; labor, markup, tax, and production rates are labeled assumptions.', 'Judged gates have no automated check; they need a reviewer or the owner.', 'No A/B trial has been run yet; none is claimed.'],
  };
  wf('logs/evals/report.json', JSON.stringify(report, null, 2) + '\n');
  console.log('wrote logs/verdicts.jsonl and logs/evals/report.json');
}
process.exit(tot.fail > 0 ? 1 : 0);
