// Shared context for gates: artifact loader driven by framework/artifacts.json, agent specs, knowledge base.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadKB, parseCsv } from './knowledge.mjs';

export function loadSpecs(root) {
  const dir = join(root, 'agents'); const out = {};
  for (const d of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) if (d.isDirectory() && existsSync(join(dir, d.name, 'spec.json'))) out[d.name] = JSON.parse(readFileSync(join(dir, d.name, 'spec.json'), 'utf8'));
  return out;
}
export function artifactPath(registry, id, job) { const a = registry.artifacts.find((x) => x.id === id); if (!a) throw new Error('unknown artifact ' + id); return a.path.replace('<job>', job); }

export function makeCtx(root, job, extra = {}) {
  const registry = JSON.parse(readFileSync(join(root, 'framework/artifacts.json'), 'utf8')); const specs = loadSpecs(root); const kb = loadKB(root);
  const cache = new Map();
  const art = (id) => {
    if (cache.has(id)) return cache.get(id);
    const a = registry.artifacts.find((x) => x.id === id); const p = join(root, a.path.replace('<job>', job));
    const txt = readFileSync(p, 'utf8'); let v;
    if (a.format === 'json') v = JSON.parse(txt); else if (a.format === 'jsonl') v = txt.split('\n').filter(Boolean).map((l) => JSON.parse(l)); else if (a.format === 'csv') v = parseCsv(txt); else v = txt;
    cache.set(id, v); return v;
  };
  const ctx = { root, job, kb, registry, specs, art, spec: (id) => specs[id], agentCount: Object.keys(specs).length, ...extra };
  Object.defineProperty(ctx, 'master', { get: () => art('master-plan') });
  return ctx;
}
export const artifactExists = (root, registry, id, job) => existsSync(join(root, artifactPath(registry, id, job)));
