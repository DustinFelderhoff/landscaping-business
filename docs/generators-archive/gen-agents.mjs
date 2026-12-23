import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { AGENTS, ART, SQUADS, PRINCIPLES, JOB } from './agents-data2.mjs';
const R = 'C:/Users/dusti/dev/landscaping-business/';
{ const keep = new Set(AGENTS.map((a) => a.id)); for (const d of readdirSync(R + 'agents', { withFileTypes: true })) if (d.isDirectory() && !keep.has(d.name)) rmSync(R + 'agents/' + d.name, { recursive: true, force: true }); }
const W = (p, s) => { mkdirSync(R + p.split('/').slice(0, -1).join('/'), { recursive: true }); writeFileSync(R + p, s); };
const J = (o) => JSON.stringify(o, null, 2) + '\n';

const artById = new Map(ART.map(a => [a[0], { id: a[0], path: a[1], format: a[2], scope: a[3], description: a[4], external: !!a[5] }]));
const EXTRA = {
  'online-prices': ['knowledge/online-prices.sources.json'], style: ['knowledge/style/style-references.json'],
  'harness-bundle': ['harness/**'], 'site-pages': ['site/*.html', 'site/agents/*.html', 'site/squads/*.html', 'site/assets/**'],
  'site-data': ['site/data/**'], components: ['portal/src/tokens.css', 'portal/src/components.mjs'], 'framework-contract': ['framework/**', 'agents/README.md'],
  'eval-report': [], verdicts: [], 'run-log': [], render: [],
};
const MODEL_NOTE = { fast: 'cheap, quick model: extraction, lookup, mechanical checks', medium: 'mid-tier model: structured generation and domain reasoning', heavy: 'strongest model: design judgment, conflict resolution, synthesis', 'different-from-writer': 'a model from a different family/tier than the agent whose output is reviewed' };
const AUTO_NOTE = {
  'owner-led': 'The owner supplies the facts. The agent structures and validates them. Missing facts stay [CONFIRM]; the agent cannot approve its own numbers.',
  assisted: 'The agent may research or propose values from public sources, always with source, date, confidence and status=proposed. Owner approval promotes proposed to approved.',
  autonomous: 'The agent may run without the owner when its gate passes. Changes append to a change log. Anything that changes a price or goes to a client raises a review flag unless the owner pre-authorized it.',
};
const pathsOf = (ids) => ids.map(i => { const a = artById.get(i); if (!a) throw new Error('unknown artifact ' + i); return a.path; });
const squadName = Object.fromEntries(SQUADS.map(s => [s.id, s.name]));

// ---------- artifacts.json ----------
const producers = new Map(), consumers = new Map();
for (const a of AGENTS) {
  for (const p of a.produces) { if (producers.has(p)) throw new Error('two producers for ' + p); producers.set(p, a.id); }
  const cons = new Set(a.consumes); for (const c of cons) { if (!consumers.has(c)) consumers.set(c, []); consumers.get(c).push(a.id); }
}
const artifacts = ART.map(a => { const o = artById.get(a[0]); return { ...o, producer: producers.get(a[0]) ?? null, consumers: consumers.get(a[0]) ?? [] }; });
for (const a of artifacts) { if (!a.external && !a.producer) throw new Error('no producer: ' + a.id); if (a.external && a.producer) throw new Error('external has producer: ' + a.id); }
W('framework/artifacts.json', J({ $comment: 'Artifact registry. producer/consumers are derived from agents/*/spec.json by the generator; validate-framework.mjs re-checks them. <job> = work/jobs/<job-id>.', schema: 1, job_example: JOB, artifacts }));
W('framework/squads.json', J({ schema: 1, squads: SQUADS.map(s => ({ ...s, count: AGENTS.filter(a => a.squad === s.id).length })) }));
W('framework/principles.json', J({ schema: 1, principles: PRINCIPLES }));
W('framework/roster-ids.json', J({ schema: 1, count: AGENTS.length, agents: AGENTS.map(a => ({ id: a.id, squad: a.squad })) }));
W('framework/model-classes.json', J({ schema: 1, $comment: 'Harness-neutral model classes. Each harness maps a class to a concrete model in its own config; agents never name a vendor model.', classes: Object.entries(MODEL_NOTE).map(([id, meaning]) => ({ id, meaning })), opencode_example: { fast: 'pick a low-cost model', medium: 'pick a mid-tier model', heavy: 'pick the strongest available model', 'different-from-writer': 'pick any model that is not the writer\'s model' } }));

W('framework/agent-spec.schema.json', J({
  $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'agent-spec.schema.json', title: 'SilverScapes agent spec', type: 'object',
  required: ['id', 'name', 'squad', 'summary', 'status', 'model_class', 'autonomy', 'autonomy_notes', 'consumes', 'produces', 'procedure', 'gate', 'permissions', 'escalation', 'failure_behavior', 'owner_inputs', 'build_recipe', 'principles', 'example_artifact'],
  properties: {
    id: { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' }, name: { type: 'string', minLength: 1 },
    squad: { type: 'string', enum: SQUADS.map(s => s.id) }, summary: { type: 'string', minLength: 20 },
    status: { type: 'string', enum: ['designed', 'built', 'retired'] },
    model_class: { type: 'string', enum: ['fast', 'medium', 'heavy', 'different-from-writer'] },
    autonomy: { type: 'string', enum: ['owner-led', 'assisted', 'autonomous'] }, autonomy_notes: { type: 'string', minLength: 1 },
    conditional: { type: 'string' },
    consumes: { type: 'array', items: { type: 'string' }, minItems: 1 }, produces: { type: 'array', items: { type: 'string' }, minItems: 1 },
    stages: { type: 'array', items: { type: 'object', required: ['name', 'consumes', 'produces'], properties: { name: { type: 'string' }, consumes: { type: 'array', items: { type: 'string' } }, produces: { type: 'array', items: { type: 'string' } } } } },
    procedure: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 6 },
    expertise: { type: 'array', items: { type: 'string' } },
    gate: { type: 'array', minItems: 1, items: { type: 'object', required: ['id', 'text', 'automated'], properties: { id: { type: 'string' }, text: { type: 'string' }, automated: { type: 'boolean' } } } },
    permissions: { type: 'object', required: ['read', 'write'], properties: { read: { type: 'array', items: { type: 'string' } }, write: { type: 'array', items: { type: 'string' } } } },
    escalation: { type: 'string' }, failure_behavior: { type: 'string' },
    owner_inputs: { type: 'array', items: { type: 'string' } }, build_recipe: { type: 'array', items: { type: 'string' }, minItems: 3 },
    principles: { type: 'array', items: { type: 'integer', minimum: 1, maximum: 7 }, minItems: 1 }, example_artifact: { type: 'string' },
  },
}));

// ---------- per-agent files ----------
const exampleOf = (a) => pathsOf([a.produces[0]])[0].replace('<job>', 'work/jobs/' + JOB).replace(/^work\/jobs\/work\/jobs\//, 'work/jobs/');
const jobPath = (p) => p.replace('work/jobs/<job>', 'work/jobs/' + JOB);

for (const a of AGENTS) {
  const reads = [...new Set(pathsOf(a.consumes))];
  const writes = [...new Set([...pathsOf(a.produces), ...a.produces.flatMap(p => EXTRA[p] ?? [])])];
  const escalation = a.autonomy === 'owner-led' ? 'If a required value is missing, write [CONFIRM: <what>] and ask the owner through owner-input-agent. Do not proceed to price or publish it.' : a.squad === 'design' ? 'If a rule conflict or missing input blocks the layer, return NEED MORE: <missing> to lead-designer; never contradict the selected concept.' : 'If inputs are missing or a gate fails, stop and report NEED MORE: <missing>; do not guess.';
  const failure = a.model === 'different-from-writer' ? 'On any failed check return verdict=fail with check ids and object ids. Never edit the reviewed artifact.' : 'Write the artifact with status=blocked and the failed gate ids; the orchestrator stops the stage. Retries are bounded to 2.';
  const spec = {
    id: a.id, name: a.name, squad: a.squad, summary: a.summary, status: 'designed', model_class: a.model, autonomy: a.autonomy,
    autonomy_notes: AUTO_NOTE[a.autonomy], ...(a.conditional ? { conditional: a.conditional } : {}),
    consumes: a.consumes, produces: a.produces, ...(a.stages ? { stages: a.stages } : {}),
    procedure: a.procedure, ...(a.expertise ? { expertise: a.expertise } : {}), gate: a.gate,
    permissions: { read: reads, write: writes }, escalation, failure_behavior: failure,
    owner_inputs: a.owner_inputs, principles: a.principles, example_artifact: exampleOf(a),
    build_recipe: [
      `Create an agent named "${a.id}" in your harness; use agents/${a.id}/instructions.md as its system prompt.`,
      `Set model class "${a.model}" (${MODEL_NOTE[a.model]}); map it in framework/model-classes.json for your harness.`,
      `Grant read access to: ${reads.join(', ')}.`,
      `Grant write access only to: ${writes.join(', ')}. Deny everything else, including shell and sub-agents.`,
      `Supply it only the consumed artifacts as inputs; never pass chat history.`,
      `After it runs, execute \`node scripts/gate.mjs ${a.id} --job ${JOB}\`; the stage is done only if the gate passes.`,
      `Test against the demo job: compare output to agents/${a.id}/spec.json example_artifact.`,
    ],
  };
  W(`agents/${a.id}/spec.json`, J(spec));

  const tbl = (ids) => ids.map(i => { const x = artById.get(i); return `| \`${i}\` | \`${x.path}\` | ${x.description} |`; }).join('\n');
  const md = `# ${a.name} (\`${a.id}\`)

**Squad:** ${squadName[a.squad]} · **Model class:** ${a.model} · **Autonomy:** ${a.autonomy}${a.conditional ? `\n\n**Runs when:** ${a.conditional}` : ''}

## Role

${a.summary}

## Consumes

| Artifact | Path | What it is |
|---|---|---|
${tbl(a.consumes)}

## Produces

| Artifact | Path | What it is |
|---|---|---|
${tbl(a.produces)}
${a.stages ? `\n## Stages\n\n${a.stages.map(s => `- **${s.name}:** reads ${s.consumes.map(c => '`' + c + '`').join(', ')} → writes ${s.produces.map(c => '`' + c + '`').join(', ')}`).join('\n')}\n` : ''}
## Procedure

${a.procedure.map((p, i) => `${i + 1}. ${p}`).join('\n')}
${a.expertise ? `\n## Domain expertise\n\n${a.expertise.map(e => `- ${e}`).join('\n')}\n` : ''}
## Gate (the stage is done only when these pass)

${a.gate.map(x => `- \`${x.id}\` ${x.text}${x.automated ? ' *(automated in scripts/lib/gates.mjs)*' : ' *(judged by the reviewer)*'}`).join('\n')}

## Rules

- Never invent prices, measurements, availability, or terms. Use a sourced value, an explicit \`assumed\` value with rationale, or \`[CONFIRM: ...]\`.
- Agents write words and structure; scripts do math. Never compute areas, quantities, or prices yourself.
- Read only the artifacts listed under Consumes. Write only the artifacts listed under Produces.
- Never grade your own output. Never send anything to a client; the owner approves client-facing output.
- Job JSON artifacts use the envelope: \`{ schema, produced_by: "${a.id}", status, inputs: [<consumed artifact ids>], flags: [], ...body }\`.

## Autonomy: ${a.autonomy}

${AUTO_NOTE[a.autonomy]}

## Owner inputs

${a.owner_inputs.map(o => `- ${o}`).join('\n')}

Owner input is recorded by \`owner-input-agent\` in \`knowledge/owner-decisions.jsonl\` and always wins over your proposal. A conflict becomes a visible flag, never a silent overwrite.

## Escalation and failure

- **Escalation:** ${escalation}
- **Failure:** ${failure}

## Build recipe (any harness)

${spec.build_recipe.map((s, i) => `${i + 1}. ${s}`).join('\n')}

Finish with \`DONE: <artifact path>\` or \`NEED MORE: <missing>\`.
`;
  W(`agents/${a.id}/instructions.md`, md);
}

console.log('agents:', AGENTS.length, 'artifacts:', ART.length);
