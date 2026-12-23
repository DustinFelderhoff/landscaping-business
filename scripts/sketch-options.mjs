// Concept pencil sketches for the live walkthrough property (230 S Beverly St, Casper WY 82601).
// Existing layout uses the tax-map parcel + OSM house footprint; garage, driveway, door, and tree positions are
// APPROXIMATE relative placements from the owner-supplied reference views for this test. NOT A SURVEY. Concept only; not priced.
// Usage: node scripts/sketch-options.mjs   -> writes work/jobs/live-230-s-beverly-st/sketch/{existing,option-a,option-b,option-c}.{json,svg} + sketch.json + OPTIONS.md
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadKB, readJSON } from './lib/knowledge.mjs';
import { smoothOpen, offsetPolyline } from './lib/geometry.mjs';
import { renderPlan } from './lib/pencil-render.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const JOB = 'live-230-s-beverly-st'; const jobRel = `work/jobs/${JOB}`; const outRel = `${jobRel}/sketch`;
const kb = loadKB(root); const style = readJSON(root, 'knowledge/style/colored-pencil-style.json');
const existing = JSON.parse(readFileSync(join(root, jobRel, '02d-existing-plan.json'), 'utf8'));
const site = JSON.parse(readFileSync(join(root, jobRel, '02-site.json'), 'utf8'));
const lotPoly = existing.objects.find((o) => o.type === 'lot').geometry.points;
const lot = existing.lot; // { w: 157.4, h: 50 }
const house = site.house; // OSM footprint (unverified)
const W = (name, data) => { const p = join(root, outRel, name); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n'); };

let _id = 0; const nid = (p) => `${p}-${String(++_id).padStart(3, '0')}`;
const obj = (type, layer, geometry, props = {}, tier = 'good') => ({ id: nid(type), type, layer, tier, geometry, props });
const rectPts = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const circlePts = (cx, cy, r, n = 16) => Array.from({ length: n }, (_, i) => [Math.round((cx + r * Math.cos((i / n) * Math.PI * 2)) * 100) / 100, Math.round((cy + r * Math.sin((i / n) * Math.PI * 2)) * 100) / 100]);
const plant = (id, x, y, bed = '') => { const p = kb.plants.get(id); const o = obj('plant', 'planting', { kind: 'point', x, y }, { bed, spread_ft: Number(p.mature_spread_ft), common_name: p.common_name, botanical_name: p.botanical_name, plant_type: p.type, symbol: p.pencil_symbol, color: p.pencil_color, container: p.container }); o.catalog_id = id; return o; };

// ---- fixed existing facts/assumptions (relative) ----
const trees = [
  { id: 'ex-tree-1', x: 130, y: 9, r: 17, label: 'T1' },
  { id: 'ex-tree-2', x: 130, y: 27, r: 12, label: 'T2' },
  { id: 'ex-tree-3', x: 42, y: 36, r: 13, label: 'T3' },
  { id: 'ex-tree-4', x: 35, y: 12, r: 17, label: 'T4' },
];
const garage = { x1: 92, y1: 32, x2: 112, y2: 48 };
const drivewayPts = rectPts(112, 33, 156.9, 47);
const stoopPts = rectPts(113.2, 18, 117.5, 23);
const existingBaseObjects = () => [
  { id: 'site-lot', type: 'lot', layer: 'site', tier: 'good', geometry: { kind: 'polygon', points: lotPoly }, props: { label: `parcel ${existing.summary?.parcelnb ?? ''}` } },
  { id: 'site-house', type: 'house', layer: 'site', tier: 'good', geometry: { kind: 'rect', x1: house.x1, y1: Math.max(0, house.y1), x2: house.x2, y2: house.y2 }, props: { label: 'house (OSM; unverified)' } },
  { id: 'site-garage', type: 'garage', layer: 'site', tier: 'good', geometry: { kind: 'rect', ...garage }, props: { label: 'garage [CONFIRM]' } },
  obj('concrete-slab', 'site', { kind: 'polygon', points: drivewayPts }, { label: 'driveway [CONFIRM]', approximate: true }),
  obj('concrete-slab', 'site', { kind: 'polygon', points: stoopPts }, { label: 'step', approximate: true }),
  { id: 'site-door', type: 'door', layer: 'site', tier: 'good', geometry: { kind: 'line', points: [[house.x2, 19], [house.x2, 22]] }, props: { label: 'front door [CONFIRM]' } },
  ...trees.map((t) => ({ id: t.id, type: 'existing-tree', layer: 'existing', tier: 'good', geometry: { kind: 'point', x: t.x, y: t.y }, props: { label: t.label, grade: '?', canopy_r_ft: t.r, protect_r_ft: 0, disposition: 'retain', provenance: { method: 'photo-relative', tolerance_ft: null, note: 'approximate relative placement; [CONFIRM]' } } })),
];
const lawnFront = rectPts(117.8, 0.5, 156.8, 32.6);
const lawnRear = rectPts(0.5, 0.5, 73.5, 49.5);
const lawnObjects = () => [
  obj('lawn', 'turf', { kind: 'polygon', points: lawnFront }, { label: 'front lawn' }),
  obj('lawn', 'turf', { kind: 'polygon', points: lawnRear }, { label: 'rear lawn' }),
];

// ---- front-yard refresh (shared by all options) ----
const walkCL = smoothOpen([[118, 33], [121.5, 29.5], [123, 25.5], [122, 22], [118, 20.8], [117.2, 20.4]], 5);
const walkPoly = [...offsetPolyline(walkCL, 1.6), ...offsetPolyline(walkCL, -1.6).slice().reverse()];
const bedA1 = rectPts(113.4, 2, 117.6, 17); const bedA2 = rectPts(113.4, 24, 117.6, 29.5);
const frontObjects = () => [
  obj('flagstone-area', 'hardscape', { kind: 'polygon', points: walkPoly }, { detail: 'stepping_path', label: 'new flagstone walk', stone_coverage: 0.7 }),
  obj('bed', 'planting', { kind: 'polygon', points: bedA1 }, { label: 'front bed', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  obj('bed', 'planting', { kind: 'polygon', points: bedA2 }, { label: '', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  obj('bed', 'planting', { kind: 'polygon', points: circlePts(130, 9, 4.2) }, { label: '', mulch: 'bark', sun: 'part', water_zone: 'none' }),
  obj('bed', 'planting', { kind: 'polygon', points: circlePts(130, 27, 4) }, { label: '', mulch: 'bark', sun: 'part', water_zone: 'none' }),
  plant('PLT-PER-009', 114.6, 4), plant('PLT-PER-010', 116.2, 3), plant('PLT-PER-009', 116.1, 8), plant('PLT-PER-010', 114.6, 7), plant('PLT-PER-009', 114.5, 12.5), plant('PLT-PER-010', 116.2, 11.5), plant('PLT-PER-010', 115.4, 15.8),
  plant('PLT-PER-010', 114.8, 25.5), plant('PLT-PER-009', 115.8, 27.2), plant('PLT-PER-010', 116.4, 28.7),
];

// ---- Option B / C rear patio ----
const patioB = rectPts(51, 14, 72, 34);
const westBedB = rectPts(47, 14, 51, 34); const southBedB = rectPts(51, 34, 72, 37.5);
const optionBExtra = () => [
  obj('flagstone-area', 'hardscape', { kind: 'polygon', points: patioB }, { detail: 'flagstone_patio', label: 'patio (shade)', stone_coverage: 1 }),
  obj('bed', 'planting', { kind: 'polygon', points: westBedB }, { label: 'shade bed', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  obj('bed', 'planting', { kind: 'polygon', points: southBedB }, { label: '', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  plant('PLT-SHR-003', 49, 18), plant('PLT-PER-010', 49, 23), plant('PLT-PER-009', 49, 26), plant('PLT-SHR-003', 49, 30),
  plant('PLT-PER-009', 54, 35.8), plant('PLT-PER-010', 57.5, 35.8), plant('PLT-PER-009', 61, 35.8), plant('PLT-PER-010', 64.5, 35.8), plant('PLT-PER-009', 68, 35.8), plant('PLT-PER-010', 70.8, 35.8),
];

// ---- Option C rear retreat: larger patio, pergola, boulders, lighting ----
const patioC = rectPts(50, 12, 72, 32);
const westBedC = rectPts(45.5, 12, 50, 32); const southBedC = rectPts(50, 32, 72, 36); const northBedC = rectPts(50, 8.5, 72, 12);
const optionCExtra = () => [
  obj('flagstone-area', 'hardscape', { kind: 'polygon', points: patioC }, { detail: 'flagstone_patio', label: 'patio (shade)', stone_coverage: 1 }),
  obj('pergola', 'structures', { kind: 'rect', x1: 53, y1: 15, x2: 65, y2: 27 }, { label: 'cedar pergola 12 x 12' }),
  obj('bed', 'planting', { kind: 'polygon', points: westBedC }, { label: 'shade beds', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  obj('bed', 'planting', { kind: 'polygon', points: southBedC }, { label: '', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  obj('bed', 'planting', { kind: 'polygon', points: northBedC }, { label: '', mulch: 'bark', sun: 'part', water_zone: 'drip' }),
  plant('PLT-SHR-003', 47.7, 16), plant('PLT-PER-010', 47.7, 21), plant('PLT-PER-009', 47.7, 24), plant('PLT-SHR-003', 47.7, 28),
  plant('PLT-PER-009', 53, 34.2), plant('PLT-PER-010', 56.5, 34.2), plant('PLT-PER-009', 60, 34.2), plant('PLT-PER-010', 63.5, 34.2), plant('PLT-PER-009', 67, 34.2), plant('PLT-PER-010', 70, 34.2),
  plant('PLT-PER-010', 53, 10.2), plant('PLT-PER-009', 57, 10.2), plant('PLT-PER-010', 62, 10.2), plant('PLT-PER-009', 67, 10.2), plant('PLT-PER-010', 70.5, 10.2),
  obj('boulder', 'retaining', { kind: 'point', x: 47, y: 32.5 }, { size_ft: 2.2, tons: 0.2, label: 'boulder' }),
  obj('boulder', 'retaining', { kind: 'point', x: 70.8, y: 12.2 }, { size_ft: 2.0, tons: 0.15, label: 'boulder' }),
  obj('boulder', 'retaining', { kind: 'point', x: 65, y: 35.2 }, { size_ft: 1.8, tons: 0.1, label: 'boulder' }),
  obj('light-path', 'lighting', { kind: 'point', x: 119.5, y: 31 }, { watts: 3 }),
  obj('light-path', 'lighting', { kind: 'point', x: 123.4, y: 25.5 }, { watts: 3 }),
  obj('light-path', 'lighting', { kind: 'point', x: 121, y: 22 }, { watts: 3 }),
  obj('light-up', 'lighting', { kind: 'point', x: 131.5, y: 11 }, { watts: 5, target: 'front tree' }),
  obj('light-up', 'lighting', { kind: 'point', x: 131.5, y: 27.5 }, { watts: 5, target: 'front tree' }),
  obj('light-up', 'lighting', { kind: 'point', x: 44, y: 36 }, { watts: 5, target: 'back tree' }),
  obj('light-up', 'lighting', { kind: 'point', x: 37, y: 12 }, { watts: 5, target: 'rear tree' }),
];

const contextLabels = [
  { text: 'S BEVERLY ST (east side)', x: 78.7, y: 53.2 },
  { text: 'SCHEMATIC ONLY · positions approximate · verify all dimensions on site · not a survey', x: 78.7, y: 54.8 },
  { text: 'T1-T4 = existing trees to keep (positions approximate; species, grade, ownership [CONFIRM])', x: 78.7, y: 56.4 },
];
const makePlan = ({ title, subtitle, docTitle, aria, objects }) => ({ schema: 1, produced_by: 'sketch-options', adaptive_layout: true, units: 'ft', coordinate_frame: 'x east, y south, origin NW parcel corner', synthetic: false, source: 'public parcel + OSM footprint + approximate relative placement for test', lot, objects, context_labels: contextLabels, title, subtitle, doc_title: docTitle, aria_label: aria, flags: ['[CONFIRM: house, garage, driveway, door, and tree positions are approximate relative placements; verify on site]'] });

const plans = {
  existing: makePlan({
    title: 'EXISTING CONDITIONS — SCHEMATIC SKETCH', subtitle: '230 S Beverly St · parcel 33791011500500 · 157.4 x 50 ft tax-map lot · house/garage/trees approximate · NOT A SURVEY',
    docTitle: 'Existing conditions schematic sketch, 230 S Beverly St', aria: 'Pencil sketch of existing conditions for 230 S Beverly St (schematic)',
    objects: [...existingBaseObjects(), ...lawnObjects()],
  }),
  'option-a': makePlan({
    title: 'OPTION A — FRONT-YARD REFRESH', subtitle: 'keep house, garage, driveway, and all trees · new flagstone walk + low-water shade beds · concept only, not priced',
    docTitle: 'Option A front-yard refresh sketch, 230 S Beverly St', aria: 'Pencil sketch of Option A, front-yard refresh, for 230 S Beverly St',
    objects: [...existingBaseObjects(), ...lawnObjects(), ...frontObjects()],
  }),
  'option-b': makePlan({
    title: 'OPTION B — FRONT REFRESH + BACK PATIO', subtitle: 'adds a shaded flagstone patio + planting beds behind the house · keep all existing trees · concept only, not priced',
    docTitle: 'Option B front refresh and back patio sketch, 230 S Beverly St', aria: 'Pencil sketch of Option B, front refresh and back patio, for 230 S Beverly St',
    objects: [...existingBaseObjects(), ...lawnObjects(), ...frontObjects(), ...optionBExtra()],
  }),
  'option-c': makePlan({
    title: 'OPTION C — SHADE RETREAT (FULL)', subtitle: 'adds a 12 x 12 cedar pergola over the patio, boulders, and low-voltage lighting · concept only, not priced',
    docTitle: 'Option C shade retreat sketch, 230 S Beverly St', aria: 'Pencil sketch of Option C, shade retreat with pergola, for 230 S Beverly St',
    objects: [...existingBaseObjects(), ...lawnObjects(), ...frontObjects(), ...optionCExtra()],
  }),
};

for (const [name, plan] of Object.entries(plans)) {
  W(`${name}.json`, plan);
  W(`${name}.svg`, renderPlan(plan, style, name === 'existing' ? { mode: 'as-is' } : { tier: 'best' }));
}
const meta = {
  schema: 1, produced_by: 'sketch-options', generated: '2026-12-22', job: JOB, property: '230 S Beverly St, Casper, WY 82601',
  status: 'concept-sketch-only',
  note: 'Schematic pencil sketches for discussion. Based on tax-map parcel + OSM house footprint + approximate relative placement from owner-supplied reference views for this test. Not a survey; not verified; not priced.',
  assumptions: [
    'Lot 157.4 x 50 ft from the tax-map parcel (not a survey).',
    'House footprint from OSM (39 x 30 ft, unverified) placed against the north lot line as in OSM.',
    'Garage (~20 x 16 ft), driveway (~45 x 14 ft), front door/step, and four large tree canopies with their positions are approximate relative placements from the test reference views and must be field verified.',
    'Tree species, trunk diameters, grades, ownership, and root protection zones are [CONFIRM].',
    'Plant list is conceptual (Casper-hardy catalog plants from knowledge/plants.csv); verify sun/water with the planting designer.',
    'No quantities or prices are computed here; concepts are not priced.',
  ],
  sketches: [
    { id: 'existing', label: 'Existing conditions (schematic)', file: 'sketch/existing.svg', note: 'House, garage, driveway, step, four tree canopies, lawn. Everything approximate except the tax-map lot.' },
    { id: 'option-a', label: 'Option A — Front-yard refresh', file: 'sketch/option-a.svg', note: 'Keep all trees and hardscape; new curved flagstone walk to the front door, low-water foundation beds, mulch rings under the front trees.' },
    { id: 'option-b', label: 'Option B — Front refresh + back patio', file: 'sketch/option-b.svg', note: 'Option A plus a 20 x 20 ft shaded flagstone patio behind the house with planting beds on two sides.' },
    { id: 'option-c', label: 'Option C — Shade retreat (full)', file: 'sketch/option-c.svg', note: 'Option B refined with a 12 x 12 cedar pergola on the patio, boulders, more planting beds, path lights along the front walk, and uplights at the big trees.' },
  ],
};
W('sketch.json', meta);
W('OPTIONS.md', `# Pencil sketches and options — 230 S Beverly St, Casper, WY 82601

**Schematic only.** Not a survey, not verified, not priced. Lot dimensions are the tax-map parcel; house footprint is the OSM outline; garage, driveway, step, door, and tree positions are approximate relative placements from the owner-supplied reference views for this test. Every dimension and tree fact needs field verification.

## Sketches

| Sketch | What it shows |
|---|---|
| \`existing.svg\` | Existing conditions: house, garage, driveway, front step, four large tree canopies, front and rear lawn, street on the east side. |
| \`option-a.svg\` | **Option A — Front-yard refresh.** Keep house, garage, driveway, and all trees. Add a curved flagstone walk from the driveway to the front door, low-water foundation beds, and mulch rings under the two front trees. |
| \`option-b.svg\` | **Option B — Front refresh + back patio.** Option A plus a 20 x 20 ft shaded flagstone patio behind the house with planting beds on the west and south edges. |
| \`option-c.svg\` | **Option C — Shade retreat (full).** Option B refined: 12 x 12 cedar pergola on the patio, boulders at bed corners, larger planting beds, path lights along the new walk, and uplights at the large trees. |

## Assumptions to confirm on site

- Lot is 157.4 x 50 ft (parcel \`33791011500500\`), tax-map only.
- House footprint is the OSM outline (~39 x 30 ft) and touches the north lot line in OSM.
- Garage (~20 x 16 ft) on the south side with a driveway (~45 x 14 ft) to S Beverly St; exact position/size unknown.
- Four large tree canopies shown; species, trunk diameter, health, ownership, and root zones are **[CONFIRM]**.
- Front door location and step are approximate; back door location is unknown (needed before building the back patio).
- Plant palette is conceptual (catalog plants only); final list comes from the design squad.
- No quantities or prices are produced for these sketches.
`);
console.log(`sketch-options: wrote ${Object.keys(plans).length} sketches + sketch.json + OPTIONS.md to ${outRel}/`);
