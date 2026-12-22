// Framework consistency gate: roster, schema, artifact graph, permissions, examples. Plain Node, no dependencies.
// Usage: node scripts/validate-framework.mjs [--json] [--list-failures]   Exit 0 PASS, 1 FAIL.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeGates } from './lib/gates.mjs';

const rootDefault = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (root, p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

/** Minimal JSON Schema subset validator (type, required, properties, enum, pattern, min/max, items, minItems/maxItems, minLength). */
export function validateSchema(value, schema, path = '$') {
  const errs = []; const t = schema.type;
  const typeOk = (v, ty) => ty === 'array' ? Array.isArray(v) : ty === 'object' ? v && typeof v === 'object' && !Array.isArray(v) : ty === 'integer' ? Number.isInteger(v) : typeof v === ty;
  if (t && !typeOk(value, t)) return [`${path}: expected ${t}`];
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${path}: ${JSON.stringify(value)} not in enum`);
  if (schema.pattern && typeof value === 'string' && !new RegExp(schema.pattern).test(value)) errs.push(`${path}: does not match ${schema.pattern}`);
  if (schema.minLength !== undefined && typeof value === 'string' && value.length < schema.minLength) errs.push(`${path}: shorter than ${schema.minLength}`);
  if (schema.minimum !== undefined && typeof value === 'number' && value < schema.minimum) errs.push(`${path}: below ${schema.minimum}`);
  if (schema.maximum !== undefined && typeof value === 'number' && value > schema.maximum) errs.push(`${path}: above ${schema.maximum}`);
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errs.push(`${path}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errs.push(`${path}: more than ${schema.maxItems} items`);
    if (schema.items) value.forEach((v, i) => errs.push(...validateSchema(v, schema.items, `${path}[${i}]`)));
  }
  if (t === 'object') {
    for (const k of schema.required ?? []) if (!(k in value)) errs.push(`${path}: missing ${k}`);
    for (const [k, s] of Object.entries(schema.properties ?? {})) if (k in value) errs.push(...validateSchema(value[k], s, `${path}.${k}`));
  }
  return errs;
}

const globRe = (g) => new RegExp('^' + g.replace(/<job>/g, '\u0001').replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*').replace(/\u0001/g, '[^/]+') + '$');
const matches = (globs, p) => globs.some((g) => globRe(g).test(p));
const concretePath = (p) => p.replace('<job>', 'demo-casper-001');

export function validate(root = rootDefault) {
  const failures = []; const checks = [];
  const fail = (check, msg) => failures.push({ check, msg });
  const note = (check, desc, before) => { checks.push({ check, desc, pass: failures.length === before }); };
  let n0;

  const rosterFile = rd(root, 'framework/roster-ids.json'); const squads = rd(root, 'framework/squads.json').squads; const reg = rd(root, 'framework/artifacts.json'); const schema = rd(root, 'framework/agent-spec.schema.json');
  const rosterIds = new Set(rosterFile.agents.map((a) => a.id));

  // A: roster folders
  n0 = failures.length; const dirs = readdirSync(join(root, 'agents'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const id of rosterIds) { for (const f of ['spec.json', 'instructions.md']) if (!existsSync(join(root, 'agents', id, f))) fail('A', `agents/${id}/${f} missing`); }
  for (const d of dirs) if (!rosterIds.has(d)) fail('A', `agents/${d} is not in roster-ids.json`);
  note('A', 'every roster id has agents/<id>/spec.json and instructions.md; no extras', n0);

  const specs = {}; for (const id of rosterIds) { try { specs[id] = rd(root, `agents/${id}/spec.json`); } catch (e) { fail('A', `agents/${id}/spec.json unreadable: ${e.message}`); } }

  // B: schema
  n0 = failures.length; for (const [id, s] of Object.entries(specs)) { for (const e of validateSchema(s, schema)) fail('B', `${id}: ${e}`); if (s.id !== id) fail('B', `${id}: spec.id is ${s.id}`); }
  note('B', 'every spec validates against framework/agent-spec.schema.json', n0);

  // C: artifact ids
  n0 = failures.length; const artIds = new Set(reg.artifacts.map((a) => a.id));
  for (const [id, s] of Object.entries(specs)) for (const a of [...s.consumes, ...s.produces, ...(s.stages ?? []).flatMap((st) => [...st.consumes, ...st.produces])]) if (!artIds.has(a)) fail('C', `${id}: unknown artifact ${a}`);
  note('C', 'every consumed/produced artifact exists in artifacts.json', n0);

  // D/E: producers
  n0 = failures.length; const producers = new Map();
  for (const [id, s] of Object.entries(specs)) for (const p of s.produces) { if (producers.has(p)) fail('D', `artifact ${p} has two producers: ${producers.get(p)} and ${id}`); producers.set(p, id); }
  for (const a of reg.artifacts) { if (a.external && producers.has(a.id)) fail('D', `external artifact ${a.id} has producer ${producers.get(a.id)}`); if (!a.external && !producers.has(a.id)) fail('D', `artifact ${a.id} has no producer and is not external`); }
  note('D', 'every artifact has exactly one producer or is external', n0);
  n0 = failures.length; for (const [id, s] of Object.entries(specs)) for (const c of s.consumes) { const a = reg.artifacts.find((x) => x.id === c); if (a && !a.external && !producers.has(c)) fail('E', `${id} consumes ${c} which nobody produces`); }
  note('E', 'every consumed artifact has a producer or is external', n0);

  // F: cycles (per-stage edges)
  n0 = failures.length; const edges = new Map(); const addE = (from, to) => { if (!edges.has(from)) edges.set(from, new Set()); edges.get(from).add(to); };
  for (const s of Object.values(specs)) { const stages = s.stages ?? [{ consumes: s.consumes, produces: s.produces }]; for (const st of stages) for (const c of st.consumes) for (const p of st.produces) addE(c, p); }
  const state = new Map(); const stack = [];
  const dfs = (u) => { state.set(u, 1); stack.push(u); for (const v of edges.get(u) ?? []) { if (state.get(v) === 1) { fail('F', `cycle: ${[...stack.slice(stack.indexOf(v)), v].join(' -> ')}`); } else if (!state.get(v)) dfs(v); } stack.pop(); state.set(u, 2); };
  for (const u of edges.keys()) if (!state.get(u)) dfs(u);
  note('F', 'artifact dependency graph has no cycles', n0);

  // G: permissions
  n0 = failures.length; const pathOf = (id) => concretePath(reg.artifacts.find((a) => a.id === id).path);
  for (const [id, s] of Object.entries(specs)) {
    for (const p of s.produces) if (!matches(s.permissions.write, pathOf(p))) fail('G', `${id}: write globs do not cover its artifact ${p}`);
    for (const [oid, o] of Object.entries(specs)) { if (oid === id) continue; for (const p of o.produces) if (matches(s.permissions.write, pathOf(p))) fail('G', `${id}: write globs cover ${oid}'s artifact ${p}`); }
    for (const c of s.consumes) if (!matches(s.permissions.read, pathOf(c))) fail('G', `${id}: read globs miss consumed ${c}`);
    if (s.permissions.write.some((g) => g === '*' || g === '**')) fail('G', `${id}: write scope too broad`);
  }
  note('G', 'write scope covers only own artifacts and no other agent\'s; read scope covers consumed artifacts', n0);

  // H: examples
  n0 = failures.length; for (const [id, s] of Object.entries(specs)) if (!existsSync(join(root, s.example_artifact))) fail('H', `${id}: example_artifact ${s.example_artifact} missing`);
  note('H', 'every example_artifact exists on disk', n0);

  // I: squads
  n0 = failures.length; for (const sq of squads) { const c = Object.values(specs).filter((s) => s.squad === sq.id).length; if (c !== sq.count) fail('I', `squad ${sq.id}: count ${sq.count} != ${c}`); }
  if (squads.reduce((a, b) => a + b.count, 0) !== rosterIds.size) fail('I', 'squad counts do not sum to roster size');
  for (const [id, s] of Object.entries(specs)) if (rosterFile.agents.find((a) => a.id === id)?.squad !== s.squad) fail('I', `${id}: squad differs from roster-ids.json`);
  note('I', 'squad counts match squads.json and roster-ids.json', n0);

  // J: registry derived fields match specs
  n0 = failures.length; for (const a of reg.artifacts) { const prod = producers.get(a.id) ?? null; if ((a.producer ?? null) !== prod) fail('J', `artifacts.json producer for ${a.id} is ${a.producer}, specs say ${prod}`); const cons = Object.entries(specs).filter(([, s]) => s.consumes.includes(a.id)).map(([id]) => id).sort(); if (JSON.stringify([...(a.consumers ?? [])].sort()) !== JSON.stringify(cons)) fail('J', `artifacts.json consumers for ${a.id} differ from specs`); }
  note('J', 'artifacts.json producer/consumers equal the specs', n0);

  // K: automated gates implemented
  n0 = failures.length; const G = makeGates({ art: () => null, master: null, kb: null, root, job: 'x', spec: () => null });
  for (const [id, s] of Object.entries(specs)) for (const g of s.gate) if (g.automated && typeof G[g.id] !== 'function') fail('K', `${id}: automated gate ${g.id} has no implementation`);
  note('K', 'every automated gate id is implemented in scripts/lib/gates.mjs', n0);

  // L: principles coverage, reviewers
  n0 = failures.length; const pr = rd(root, 'framework/principles.json').principles; for (const p of pr) if (!Object.values(specs).some((s) => s.principles.includes(p.id))) fail('L', `principle ${p.id} is not demonstrated by any agent`);
  for (const [id, s] of Object.entries(specs)) if (/reviewer$/.test(id) && s.model_class !== 'different-from-writer') fail('L', `${id}: reviewer must use model_class different-from-writer`);
  for (const [id, s] of Object.entries(specs)) if (/reviewer$/.test(id) && s.permissions.write.some((w) => /\.(csv|svg)$/.test(w) && !/review/.test(w))) fail('L', `${id}: reviewer writes a non-review file`);
  note('L', 'all 7 principles covered; reviewers use a different model class and write only review files', n0);

  return { pass: failures.length === 0, agents: rosterIds.size, artifacts: reg.artifacts.length, checks, failures };
}

if (process.argv[1] && process.argv[1].endsWith('validate-framework.mjs')) {
  const r = validate(); const json = process.argv.includes('--json'); const list = process.argv.includes('--list-failures');
  if (json) console.log(JSON.stringify(r, null, 2));
  else { for (const c of r.checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} ${c.check} ${c.desc}`); if (!r.pass || list) for (const f of r.failures) console.log(`  [${f.check}] ${f.msg}`); console.log(r.pass ? `PASS: framework valid (${r.agents} agents, ${r.artifacts} artifacts)` : `FAIL: ${r.failures.length} failure(s)`); }
  process.exit(r.pass ? 0 : 1);
}
