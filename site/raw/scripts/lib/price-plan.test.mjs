// Tests for geometry, pricing, rendering and gates. Run: node --test scripts/lib/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { polygonArea, pointInPolygon, overlapArea, polylineLength, rectPoly, inscribedRadius } from './geometry.mjs';
import { loadKB } from './knowledge.mjs';
import { takeoffFromPlan, checkTakeoff, priceAllTiers, priceTier, priceAlternates, recomputeTotals, blendedLaborRate, linesForTier } from './price-plan.mjs';
import { renderPlan } from './pencil-render.mjs';
import { design_checks, render_checks } from './gates.mjs';
import { buildLayers } from '../demo/layers.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const kb = loadKB(root);
const style = JSON.parse(readFileSync(join(root, 'knowledge/style/colored-pencil-style.json'), 'utf8'));
const demoMaster = () => { const L = buildLayers(kb); return { objects: L.objects.map((o) => o.type === 'plant' ? { ...o, props: { ...o.props, common_name: kb.plants.get(o.catalog_id).common_name, symbol: kb.plants.get(o.catalog_id).pencil_symbol, color: kb.plants.get(o.catalog_id).pencil_color } } : o), flags: ['811 [CONFIRM]', 'fire pit [CONFIRM]', 'pergola [CONFIRM]'] }; };

test('geometry: area, containment, overlap, length', () => {
  const sq = rectPoly(0, 0, 10, 10);
  assert.equal(polygonArea(sq), 100);
  assert.ok(pointInPolygon([5, 5], sq)); assert.ok(!pointInPolygon([11, 5], sq));
  assert.equal(overlapArea(sq, rectPoly(5, 5, 15, 15), 0.5), 25);
  assert.equal(polylineLength([[0, 0], [3, 4]]), 5);
  assert.ok(Math.abs(inscribedRadius(sq, 0.5) - 5) < 0.01);
});

test('takeoff: a 10x10 flagstone patio yields flagstone, base, sand, labor lines from the catalog', () => {
  const m = { objects: [{ id: 'p', type: 'flagstone-area', catalog_id: 'MAT-FLG-001', tier: 'good', geometry: { points: rectPoly(0, 0, 10, 10) }, props: { detail: 'flagstone_patio', stone_coverage: 1 } }] };
  const lines = takeoffFromPlan(m, kb);
  const flg = lines.find((l) => l.item_id === 'MAT-FLG-001'); assert.ok(Math.abs(flg.qty - 100 / 65) < 0.001);
  assert.ok(lines.some((l) => l.item_id === 'MAT-BASE-001') && lines.some((l) => l.item_id === 'ASM-FLG-SET'));
  assert.deepEqual(checkTakeoff(lines, kb), { pass: true, failures: [] });
});

test('takeoff gate rejects an unknown catalog id', () => {
  const r = checkTakeoff([{ line_id: 'L1', kind: 'material', item_id: 'MAT-NOPE', qty: 1, tier: 'good' }], kb);
  assert.equal(r.pass, false); assert.match(r.failures[0], /not in catalog/);
});

test('pricing: deterministic, additive, recomputable, rounded to cents', () => {
  const m = demoMaster(); const lines = takeoffFromPlan(m, kb);
  const a = priceAllTiers(lines, kb), b = priceAllTiers(lines, kb);
  assert.deepEqual(a, b);
  assert.ok(a.good.totals.total < a.better.totals.total && a.better.totals.total < a.best.totals.total);
  for (const id of ['good', 'better', 'best']) { assert.ok(recomputeTotals(a[id], kb).matches, id); assert.ok(Math.abs(a[id].totals.total * 100 - Math.round(a[id].totals.total * 100)) < 1e-6, id); }
  assert.ok(linesForTier(lines, 'good').every((l) => l.tier === 'good'));
});

test('pricing: needs-quote items are surfaced, never silently priced', () => {
  const lines = [{ line_id: 'L1', kind: 'material', item_id: 'MAT-KIT-001', qty: 1, unit: 'each', tier: 'good', group: 'structure', objects: ['x'] }];
  const r = priceTier(lines, kb, 'good'); assert.deepEqual(r.unpriced, ['MAT-KIT-001']); assert.equal(r.totals.materials, 0); assert.ok(r.flags.some((f) => /needs-quote/.test(f)));
});

test('pricing: labor rate is blended from role wages and burden, not invented', () => {
  const r = blendedLaborRate(kb.labor); const expected = Math.round(((26 + 2 * 18.42) / 3) * 1.3 * 100) / 100; assert.equal(r, expected);
});

test('demo design passes every design check', () => {
  const cks = design_checks(demoMaster(), kb); const bad = cks.filter((c) => !c.pass); assert.deepEqual(bad.map((c) => c.id + ': ' + c.detail), []);
});

test('design check can fail: a fire pit 6 ft from the house is rejected', () => {
  const m = demoMaster(); const fp = m.objects.find((o) => o.type === 'fire-pit'); fp.geometry.cy = 16.5;
  assert.equal(design_checks(m, kb).find((c) => c.id === 'CHK-FIRE').pass, false);
});

test('render: deterministic and one drawn element per plan object', () => {
  const m = demoMaster(); const a = renderPlan(m, style), b = renderPlan(m, style);
  assert.equal(a, b); const rc = render_checks(a, m); assert.deepEqual(rc.filter((c) => !c.pass), []);
  assert.match(a, /role="img"/); assert.match(a, /hatch-lawn/);
});

test('render check can fail: a removed object is reported missing', () => {
  const m = demoMaster(); const svg = renderPlan(m, style).replace('data-id="tf-lawn"', 'data-id="gone"');
  assert.equal(render_checks(svg, m)[0].pass, false);
});

test('existing conditions: demolition is priced only for remove-required or alternate objects', () => {
  const m = demoMaster(); const lines = takeoffFromPlan(m, kb);
  const demoObjects = lines.filter((l) => /^(ASM-CONC-DEMO|ASM-TREE-REMOVE|ASM-STUMP|FEE-CONC-TIPPING)/.test(l.item_id)).flatMap((l) => l.objects);
  assert.ok(demoObjects.length > 0); assert.ok(demoObjects.every((id) => ['ex-slab-1', 'ex-slab-2', 'ex-tree-2'].includes(id)));
  assert.ok(lines.some((l) => l.item_id === 'ASM-CONC-DEMO' && l.tier === 'good' && l.objects.includes('ex-slab-1')));
  assert.ok(!lines.some((l) => l.item_id === 'ASM-CONC-DEMO' && l.tier === 'good' && l.objects.includes('ex-slab-2')));
});

test('alternates: priced on top of any tier, never inside a tier total', () => {
  const m = demoMaster(); const lines = takeoffFromPlan(m, kb);
  const est = priceAllTiers(lines, kb); const alts = priceAlternates(lines, kb);
  assert.ok(alts.length >= 1);
  for (const id of ['good', 'better', 'best']) assert.ok(est[id].lines.every((l) => !/^alt:/.test(l.tier)), id);
  const alt = alts[0]; assert.equal(alt.id, 'ex-slab-2'); assert.ok(alt.delta_total > 0);
  assert.equal(alt.totals.mobilization, kb.mobilization.rules.per_phase_trip_usd * new Set(alt.lines.map((l) => l.group)).size);
});

test('design check can fail: new work over a retained slab is rejected', () => {
  const m = demoMaster(); const slab = m.objects.find((o) => o.id === 'ex-slab-2');
  assert.equal(slab.props.disposition, 'retain');
  const boulder = { id: 'probe', type: 'boulder', tier: 'good', geometry: { kind: 'point', x: 55.5, y: 39 }, props: { size_ft: 2, tons: 0.2 } };
  const r = design_checks({ ...m, objects: [...m.objects, boulder] }, kb).find((c) => c.id === 'CHK-EXIST');
  assert.equal(r.pass, false); assert.match(r.detail, /probe\/ex-slab-2/);
});

test('as-is drawing: legend, approximate edges, retained trees and slabs drawn', () => {
  const L = buildLayers(kb); const ex = { units: 'ft', lot: { w: 64, h: 52 }, objects: L.objects.filter((o) => o.layer === 'site' || o.layer === 'existing'), context_labels: [{ text: 'ALLEY', x: 32, y: 55 }] };
  const svg = renderPlan(ex, style, { mode: 'as-is' });
  assert.match(svg, /id="legend"/); assert.match(svg, /approximate edge/); assert.match(svg, /AS-IS/);
  assert.deepEqual(render_checks(svg, ex).filter((c) => !c.pass), []);
});
