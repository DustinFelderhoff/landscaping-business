// Regenerates every artifact of the SYNTHETIC demo job deterministically. No model calls.
// Stands in for the agent pipeline: each block below is the artifact one agent would write.
// Usage: node scripts/run-demo.mjs
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadKB, readJSON } from './lib/knowledge.mjs';
import { loadSpecs, makeCtx } from './lib/ctx.mjs';
import { buildLayers, site as siteFx, pathCL, patio, lawn, bedA, bedB, bedC, bedD, pathPoly, pergolaRect, firePit } from './demo/layers.mjs';
import { polygonArea, polylineLength, round, centroid } from './lib/geometry.mjs';
import { takeoffFromPlan, checkTakeoff, priceAllTiers, takeoffToCSV, bandFor, fmtUSD, TIERS } from './lib/price-plan.mjs';
import { renderPlan } from './lib/pencil-render.mjs';
import { design_checks, render_checks, estimate_checks, makeGates } from './lib/gates.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const JOB = 'demo-casper-001'; const jobRel = `work/jobs/${JOB}`;
const NOW = (m = 0) => new Date(Date.UTC(2026, 11, 22, 15, m)).toISOString();
const W = (rel, content) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n'); };
const wj = (name, obj) => W(`${jobRel}/${name}`, obj);
const kb = loadKB(root); const style = readJSON(root, 'knowledge/style/colored-pencil-style.json'); const specs = loadSpecs(root);
const env = (agent, artifact, body, status = 'complete') => {
  const s = specs[agent]; let inputs = s.consumes; const st = s.stages?.find((x) => x.produces.includes(artifact)); if (st) inputs = st.consumes;
  const { flags = [], ...rest } = body; return { schema: 1, produced_by: agent, artifact, status, generated: NOW(), inputs, flags, ...rest };
};
const L = buildLayers(kb);
const slim = (o) => ({ id: o.id, type: o.type, catalog_id: o.catalog_id, tier: o.tier, geometry: o.geometry, props: o.props, rules: o.rules });
const layerObjs = (name) => (L.layers[name] ?? []).map(slim);
const byType = (t) => L.objects.filter((o) => o.type === t);
const A = (pts) => round(polygonArea(pts), 1);

// ------------- 01 brief (intake-agent) -------------
const brief = env('intake-agent', 'brief', {
  note: 'SYNTHETIC client and address. No real client data.',
  client: { name: 'Demo Client A (synthetic)', contact: '[CONFIRM: phone/email not collected]', decision_maker: '[CONFIRM]' },
  site: { address: '[CONFIRM: street address] , Casper, WY (synthetic lot)', property_type: 'residential single-family', area: 'rear yard' },
  source_text: 'Hi, we just bought a house in Casper and the back yard is bare dirt with a slope at the back. We want a place to eat outside, a fire pit, some shade, a little lawn, and plants that actually survive the wind. We would like lights at night. Budget is flexible but we do not want to overspend. Can you draw it up and give us options?',
  services: [
    { request: 'Design of the back yard', capability_id: 'SVC-DESIGN' }, { request: 'Patio and path (flagstone)', capability_id: 'SVC-HARD' }, { request: 'Boulders to hold the slope', capability_id: 'SVC-HARD' },
    { request: 'Lawn and wind-hardy plants', capability_id: 'SVC-SOFT' }, { request: 'Irrigation', capability_id: 'SVC-IRR' }, { request: 'Landscape lighting', capability_id: 'SVC-LIGHT' },
    { request: 'Fire pit', capability_id: 'SVC-WATER-FIRE' }, { request: 'Shade structure (pergola)', capability_id: 'SVC-PERGOLA' },
  ],
  budget: { band: 'medium (published $10,000-$60,000)', note: 'client said flexible; owner to confirm', confirm: '[CONFIRM: budget ceiling]' },
  timeline: 'Spring install preferred [CONFIRM: owner install window]',
  flags: ['[CONFIRM: street address]', '[CONFIRM: budget ceiling]', '[CONFIRM: contact details]'],
});
wj('01-brief.json', brief);

// ------------- 02 site (site-analyst) -------------
const siteArt = env('site-analyst', 'site', {
  coordinate_frame: 'x east, y south, origin at NW lot corner, units feet', measured_by: 'SYNTHETIC lot for the demo; real jobs use field measurements',
  lot_polygon: siteFx.lot, lot_area_sqft: A(siteFx.lot), usable_yard_polygon: siteFx.usable_yard, usable_yard_sqft: A(siteFx.usable_yard),
  house: siteFx.house, doors: siteFx.doors, gates: siteFx.gates, fences: siteFx.fences, slope: siteFx.slope,
  existing: { surface: 'bare soil with sparse weeds', irrigation: 'none', trees: 'none', removal: 'none assumed', access: '[CONFIRM: gate width for machine access]' },
  unmeasured: ['[CONFIRM: exact fence line and property corners]', '[CONFIRM: spot elevations on the south slope]', '[CONFIRM: location of hose bib, gas, electric, and buried utilities]'],
  flags: ['[CONFIRM: field measurements replace this synthetic lot]'],
});
wj('02-site.json', siteArt);

// ------------- 03 constraints (constraints-agent) -------------
const constraints = env('constraints-agent', 'constraints', {
  utilities: { call_811: '[CONFIRM: Wyoming 811 locate not yet requested]', note: 'no dig until marked' },
  setbacks: '[CONFIRM: Casper setback rules for structures]', hoa: '[CONFIRM: HOA presence]',
  permits: [{ item: 'pergola', status: '[CONFIRM: building permit, footing depth, wind/snow load]' }, { item: 'fire pit', status: '[CONFIRM: Casper fire code and burn restrictions]' }, { item: 'irrigation backflow', status: '[CONFIRM: device type and permit]' }],
  access: { gate_width_ft: '[CONFIRM]', note: 'machine access is assumed through a 5 ft side gate (not verified)' },
  season: 'frozen ground blocks planting, sod, and trenching in winter; install window late spring to early fall [CONFIRM]',
  risk_class: 'medium',
  constraints: [
    { id: 'CON-1', text: 'Call 811 before digging.', source: 'DR-SITE-01' }, { id: 'CON-2', text: 'Pergola needs permit and footing depth confirmation. [CONFIRM]', rule: 'DR-STR-01' },
    { id: 'CON-3', text: 'Fire pit clearance and burn-ban rules. [CONFIRM]', rule: 'DR-FIR-01' }, { id: 'CON-4', text: 'Irrigation must include backflow prevention. [CONFIRM: type]', rule: 'DR-IRR-03' },
    { id: 'CON-5', text: 'Install only when ground is unfrozen.', source: 'DR-CLM-04' },
  ],
  flags: ['[CONFIRM: 811]', '[CONFIRM: permits]', '[CONFIRM: HOA]'],
});
wj('03-constraints.json', constraints);

// ------------- 04 program (lead-designer: program) -------------
const program = env('lead-designer', 'program', {
  uses: [
    { id: 'dining', text: 'Outdoor dining for 4-6 near the back door', capability_id: 'SVC-HARD' }, { id: 'shade', text: 'Shade over dining', capability_id: 'SVC-PERGOLA' },
    { id: 'lounge', text: 'Fire pit lounge', capability_id: 'SVC-WATER-FIRE' }, { id: 'lawn', text: 'Small mowable lawn', capability_id: 'SVC-SOFT' },
    { id: 'planting', text: 'Wind-hardy low-water planting beds', capability_id: 'SVC-SOFT' }, { id: 'path', text: 'Path from patio to the south gate', capability_id: 'SVC-HARD' },
    { id: 'slope', text: 'Hold the south slope with boulders', capability_id: 'SVC-HARD' }, { id: 'irrigation', text: 'Irrigation for lawn and beds', capability_id: 'SVC-IRR' }, { id: 'lighting', text: 'Evening lighting', capability_id: 'SVC-LIGHT' },
  ],
  tiers: TIERS.map((t) => ({ id: t.id, name: t.name, scope: t.blurb })),
  priorities: ['safety and code', 'function', 'budget tier', 'appearance'],
  note: 'Tier scopes are additive (better includes good; best includes better).',
});
wj('04-program.json', program);

// ------------- 05 analysis layers -------------
wj('05-climate.json', env('climate-zone-advisor', 'climate', {
  zone: 'USDA ~4b-5a (Casper) [CONFIRM current map for the address]', zone_ceiling: 5,
  sources: [{ url: 'https://www.uwyo.edu/barnbackyard/resources/native-plants.html', note: 'UW extension native plant guidance' }],
  wind: { prevailing: 'west', note: 'persistent strong wind; anchor structures, use windbreak planting on the west side' },
  frost: 'short season; late spring and early fall frosts [CONFIRM dates]', snow: 'snow load applies to the pergola [CONFIRM]',
  implications: ['Only zone 5 or hardier plants', 'Prefer drought-tolerant natives and adapted cultivars', 'Evergreen windbreak on the west', 'Winterize irrigation'],
}));
wj('05-sun.json', env('sun-microclimate-analyst', 'sun', { areas: [
  { id: 'sun-patio', class: 'full', polygon: patio, note: 'south-facing; reflected heat from house wall' }, { id: 'sun-lawn', class: 'full', polygon: lawn, note: 'open, wind exposed' },
  { id: 'sun-east', class: 'full', polygon: bedA, note: 'full sun; afternoon heat' }, { id: 'sun-west', class: 'part', polygon: bedB, note: 'partial shade morning from the house' },
  { id: 'sun-slope', class: 'full', polygon: bedC, note: 'exposed slope, driest area' }, { id: 'sun-path-bed', class: 'full', polygon: bedD, note: 'open' } ] }));
wj('05-soil-grading.json', env('soil-grading-drainage-agent', 'soil-grading', {
  soil: { test: '[CONFIRM: soil test not done]', assumed: 'alkaline, low organic matter, well drained (agent assumption, unverified)' },
  slopes: [{ area: 'south yard edge', rise_ft: 3, run_ft: 9, ratio_run_per_rise: 3, treatment: 'boulder terrace (rt-terrace) with planting pockets', rules: ['DR-GRD-02'] }],
  drainage: ['Surface falls south and away from the house', 'No ponding expected [CONFIRM after grading]'],
  grading_intent: ['Maintain >= 2% fall away from the house across the patio', 'Terrace the south slope with boulders', 'Amend beds with compost'],
  flags: ['[CONFIRM: soil test]'],
}));
const zones = [
  { id: 'zone-dining', use: 'dining', polygon: [[19, 11], [31, 11], [31, 23], [19, 23]], rules: ['DR-ZON-01'] }, { id: 'zone-lounge', use: 'lounge', polygon: [[38.7, 17.5], [47.7, 17.5], [47.7, 26.5], [38.7, 26.5]], rules: ['DR-ZON-01', 'DR-FIR-01'] },
  { id: 'zone-shade', use: 'shade', polygon: [[19, 11], [31, 11], [31, 23], [19, 23]], note: 'pergola over dining (intentional overlap)', rules: ['DR-STR-02'] },
  { id: 'zone-lawn', use: 'lawn', polygon: lawn, rules: ['DR-TRF-01'] }, { id: 'zone-planting', use: 'planting', polygon: bedA, extra: ['bed-B', 'bed-C', 'bed-D'], rules: ['DR-PLN-02'] },
  { id: 'zone-path', use: 'path', polygon: pathPoly, rules: ['DR-CIR-01'] }, { id: 'zone-slope', use: 'slope', polygon: bedC, rules: ['DR-GRD-02'] },
  { id: 'zone-irrigation', use: 'irrigation', polygon: [[50, 10], [56, 10], [56, 14], [50, 14]], note: 'valve manifold in the NE bed', rules: ['DR-IRR-01'] },
  { id: 'zone-lighting', use: 'lighting', polygon: [[38, 10], [42, 10], [42, 11.5], [38, 11.5]], note: 'transformer on house wall', rules: ['DR-LGT-01'] },
];
wj('05-zoning.json', env('spatial-zoning-agent', 'zoning', { zones, rationale: 'Dining at the back door under the pergola; lounge east of it; lawn west/south-west; planting around; path SE to the gate; slope treated at the south.' }));
wj('05-circulation.json', env('circulation-agent', 'circulation', {
  paths: [{ id: 'path-main', centerline: pathCL, width_ft: 3, class: 'secondary', connects: ['hs-patio', 'site-gate'], rules: ['DR-CIR-01', 'DR-CIR-02'] }],
  door_connections: [{ door: 'site-door', surface: 'hs-patio' }, { door: 'site-gate', surface: 'hs-path' }], clear_routes: ['3 ft clear around the fire circle', 'furniture kept inside pergola footprint'],
}));

// ------------- 06 concept (lead-designer: concept) -------------
wj('06-concept.json', env('lead-designer', 'concept', {
  options: [
    { id: 'A', name: 'Straight lawn and rectangular patio', patterns: [], scores: { program_fit: 3, budget_fit: 5, rule_fit: 4, appeal: 2 }, note: 'cheapest but plain; no slope story' },
    { id: 'B', name: 'Flagstone outdoor room with sweeping beds and boulder terrace', patterns: ['LP-01', 'LP-02', 'LP-03', 'LP-04', 'LP-05', 'LP-06', 'LP-07'], scores: { program_fit: 5, budget_fit: 4, rule_fit: 5, appeal: 5 }, note: 'matches owner references; additive tiers map cleanly' },
    { id: 'C', name: 'Large lawn with perimeter beds only', patterns: ['LP-01'], scores: { program_fit: 3, budget_fit: 3, rule_fit: 4, appeal: 3 }, note: 'high water use; no gathering place' },
  ], selected: 'B', reason: 'Option B scores highest on program fit and rules, maps to additive tiers, and echoes the owner reference drawings (flagstone, curved beds, boulders).',
}));

// ------------- 07 layers -------------
wj('07-palette.json', env('materials-palette-agent', 'palette', {
  hardscape: { dominant: 'MAT-FLG-001', accent: 'MAT-BLD-001' }, softscape: { mulch: 'MAT-MLC-001', rock: 'MAT-RCK-001' }, ids: ['MAT-FLG-001', 'MAT-BLD-001', 'MAT-MLC-001', 'MAT-RCK-001', 'MAT-EDG-001', 'MAT-SOD-001'],
  rationale: 'Warm tan flagstone dominant, boulders as the single accent, dark bark mulch for beds, rock mulch on the dry slope.',
  availability_risks: ['Flagstone source is a regional proxy; lead time unknown', 'Sod and plants unavailable while ground is frozen'],
}));
wj('07-hardscape.json', env('hardscape-designer', 'hardscape', { objects: layerObjs('hardscape'), cross_sections: { patio: kb.basePrep.details.flagstone_patio, path: kb.basePrep.details.stepping_path }, patio_area_sqft: A(patio), path_area_sqft: A(pathPoly) }));
wj('07-retaining.json', env('retaining-wall-terrace-designer', 'retaining', { objects: layerObjs('retaining'), max_boulder_ft: 3, engineering: 'No wall over 3 ft. Terrace is single-course boulders; engineering review required if any wall exceeds 3 ft (DR-WAL-01).', drainage: 'drainage rock and fabric behind the row (base prep line)' }));
wj('07-planting.json', env('planting-designer', 'planting', {
  beds: [
    { id: 'bed-A', name: 'East border bed', sun: 'full', water_zone: 'Z2 drip', layer_intent: 'tall at fence, mid shrubs, low drifts at the patio side', bloom_targets: ['Jun', 'Jul', 'Aug', 'Sep'], evergreen_backbone: false },
    { id: 'bed-B', name: 'West border bed', sun: 'full-part', water_zone: 'Z2 drip', layer_intent: 'blue spruce windbreak, lilac/ninebark mid, perennials in front', bloom_targets: ['May', 'Jun', 'Jul'], evergreen_backbone: true },
    { id: 'bed-C', name: 'Slope rock bed', sun: 'full', water_zone: 'Z3 drip', layer_intent: 'grasses and junipers on rock mulch', bloom_targets: ['Aug', 'Sep'], evergreen_backbone: true },
    { id: 'bed-D', name: 'Path-side bed', sun: 'full', water_zone: 'Z3 drip', layer_intent: 'color drifts along the path', bloom_targets: ['Jun', 'Jul', 'Aug', 'Sep'], evergreen_backbone: false },
  ], pattern: 'LP-01 + LP-05',
}));
const treesShrubs = L.layers['trees-shrubs'].map(slim); const perenObjs = L.layers['perennials'].map(slim);
wj('07-trees-shrubs.json', env('tree-shrub-specialist', 'trees-shrubs', { objects: treesShrubs, counts: treesShrubs.reduce((m, o) => ((m[o.catalog_id] = (m[o.catalog_id] ?? 0) + 1), m), {}) }));
const drifts = []; { const g = {}; for (const o of perenObjs) { const k = o.props.bed + '|' + o.catalog_id + '|' + o.tier; g[k] = (g[k] ?? 0) + 1; } for (const [k, n] of Object.entries(g)) { const [bed, plant, tier] = k.split('|'); drifts.push({ bed, plant, tier, count: n }); } }
wj('07-perennials.json', env('perennial-color-specialist', 'perennials', { objects: perenObjs, drifts }));
wj('07-turf.json', env('lawn-turf-specialist', 'turf', { objects: layerObjs('turf'), area_sqft: A(lawn), turf_type: 'Kentucky bluegrass blend (MAT-SOD-001)', topsoil_in: 3 }));
wj('07-structures.json', env('structures-designer', 'structures', { objects: layerObjs('structures'), pergola: { size_ft: '12 x 12', footings: 6, orientation: 'over dining, shades afternoon sun', flags: ['[CONFIRM: permit]', '[CONFIRM: footing depth below frost]', '[CONFIRM: wind and snow load / anchoring]'] }, outdoor_kitchen: 'not requested', flags: ['[CONFIRM: pergola permit, footing depth, wind and snow load]'] }));
wj('07-water-fire.json', env('water-feature-fire-pit-designer', 'water-fire', {
  objects: layerObjs('water-fire'), water_feature: 'not requested',
  clearances: { to_house_ft: round(Math.hypot(0, firePit.cy - 10) - firePit.r, 1), to_pergola_ft: round(firePit.cx - firePit.r - pergolaRect.x2, 1), noncombustible_beyond_ring_ft: round(48.5 - firePit.cx - firePit.r, 1) }, flags: ['[CONFIRM: fire code and burn restrictions]'],
}));
const emitters = byType('plant').length; const heads = byType('sprinkler-head').length;
wj('07-irrigation.json', env('irrigation-designer', 'irrigation', {
  objects: layerObjs('irrigation'), emitters, rotor_heads: heads,
  zones: [{ id: 'Z1', type: 'rotor lawn', heads }, { id: 'Z2', type: 'drip beds A+B', tier: 'good' }, { id: 'Z3', type: 'drip beds C+D', tier: 'better' }],
  pipe_lf: round(L.objects.filter((o) => o.type === 'pipe-route').reduce((s, o) => s + polylineLength(o.geometry.points), 0), 1),
  assumptions: ['Mainline routes around the patio; a sleeve under the patio is not assumed', 'Water source and pressure [CONFIRM]'], flags: ['[CONFIRM: water source/pressure]', '[CONFIRM: backflow type]'],
}));
const loadW = byType('light-path').concat(byType('light-up')).reduce((s, o) => s + o.props.watts, 0);
wj('07-lighting.json', env('lighting-designer', 'lighting', { objects: layerObjs('lighting'), load_watts: loadW, transformer_watts: 300, cable_lf: round(L.objects.filter((o) => o.type === 'cable-route').reduce((s, o) => s + polylineLength(o.geometry.points), 0), 1), fixtures: { path: byType('light-path').length, uplight: byType('light-up').length } }));
wj('07-recreation.json', env('recreation-areas-designer', 'recreation', { reason: 'Brief did not request a play or sport area (conditional agent skipped).', status: 'skipped', objects: [] }, 'skipped'));

// ------------- 08 design decisions (lead-designer: reconcile) -------------
wj('08-design-decisions.json', env('lead-designer', 'design-decisions', { decisions: [
  { id: 'DD-1', conflict: 'Fire pit 7 ft from the house wall and 7.5 ft from the pergola in the first layout', resolution: 'Moved the fire pit to (43.2, 22) and widened the patio east so the ring is >= 10 ft from house and pergola with 3 ft of flagstone beyond the ring', rules: ['DR-FIR-01', 'DR-FIR-02'] },
  { id: 'DD-2', conflict: 'Pergola post blocked the back door route', resolution: 'Shifted the door to x 33-37 and kept the pergola at x 19-31', rules: ['DR-CIR-02', 'DR-STR-02'] },
  { id: 'DD-3', conflict: 'Irrigation mainline would cross the patio', resolution: 'Routed all mainlines around the patio south edge; no sleeve assumed', rules: ['DR-IRR-02'] },
  { id: 'DD-4', conflict: 'Large spruce and crabapple canopies reach beyond narrow beds', resolution: 'Kept both, placed >= 14 ft from the house; canopy overhang onto lawn accepted', rules: ['DR-PLN-03'] },
  { id: 'DD-5', conflict: 'Boulder terrace along the lawn edge could undercut turf', resolution: 'Held a 1.5 ft setback and placed the drainage base under the boulder row', rules: ['DR-WAL-02', 'DR-GRD-02'] },
] }));

// ------------- 08 master plan (master-planner) -------------
const objects = L.objects.map((o) => {
  const out = { ...slim(o), layer: o.layer };
  if (o.type === 'plant') { const p = kb.plants.get(o.catalog_id); out.props = { ...o.props, common_name: p.common_name, botanical_name: p.botanical_name, plant_type: p.type, symbol: p.pencil_symbol, color: p.pencil_color, container: p.container }; }
  return out;
});
const sumA = (t) => round(objects.filter((o) => o.type === t).reduce((s, o) => s + polygonArea(o.geometry.points), 0), 1);
const plantCount = {}; for (const o of objects.filter((o) => o.type === 'plant')) plantCount[o.catalog_id] = (plantCount[o.catalog_id] ?? 0) + 1;
const masterFlags = ['[CONFIRM: 811 utility locate before any dig]', '[CONFIRM: fire pit - Casper fire code and burn restrictions]', '[CONFIRM: pergola - permit, footing depth, wind/snow load]', '[CONFIRM: backflow device type and requirement]', '[CONFIRM: soil test]', '[CONFIRM: field measurements replace this synthetic lot]'];
const master = env('master-planner', 'master-plan', {
  units: 'ft', coordinate_frame: 'x east, y south, origin NW lot corner', synthetic: true,
  lot: { w: 64, h: 52 }, objects,
  summary: { patio_sqft: A(patio), path_sqft: A(pathPoly), lawn_sqft: A(lawn), beds_sqft: sumA('bed'), plants: objects.filter((o) => o.type === 'plant').length, plant_counts: plantCount, boulders: byType('boulder').length, rotor_heads: heads, object_count: objects.length },
  flags: masterFlags,
});
wj('08-master-plan.json', master);

// ------------- review: design -------------
const dchecks = design_checks(master, kb);
const designReview = env('design-reviewer', 'design-review', { reviewer_model_class: 'different-from-writer', writer_model_class: 'medium', verdict: dchecks.every((c) => c.pass) ? 'pass' : 'fail', checks: dchecks, note: 'Reviewer reads master-plan.json and never edits it.' });
wj('08-master-plan.review.json', designReview);
if (designReview.verdict !== 'pass') { console.log('design review FAILED: pipeline halts (reviewer never edits; designer must fix)'); for (const c of dchecks.filter((x) => !x.pass)) console.log('  ', c.id, c.detail, c.objects.slice(0, 5).join(',')); process.exit(1); }

// ------------- 09 render -------------
const svgBest = renderPlan(master, style, { tier: 'best' });
W(`${jobRel}/09-render/plan.svg`, svgBest);
const rchecks = render_checks(svgBest, master);
wj('09-render/render.review.json', env('render-reviewer', 'render-review', { reviewer_model_class: 'different-from-writer', writer_model_class: 'medium', verdict: rchecks.every((c) => c.pass) ? 'pass' : 'fail', checks: rchecks }));

// ------------- 11-14 takeoff, costs, estimate -------------
const lines = takeoffFromPlan(master, kb); const tk = checkTakeoff(lines, kb); if (!tk.pass) throw new Error('takeoff gate failed: ' + tk.failures.join('; '));
W(`${jobRel}/11-takeoff.csv`, takeoffToCSV(lines));
const est = priceAllTiers(lines, kb, { riskClass: constraints.risk_class });
const best = est.best; const bands = kb.capabilities.published_price_bands;
wj('12-material-costs.json', env('material-pricing-agent', 'material-costs-job', {
  basis: 'REFERENCE prices found online (see knowledge/online-prices.csv); not SilverScapes costs', lines: best.lines.filter((l) => l.kind === 'material'),
  by_tier: Object.fromEntries(TIERS.map((t) => [t.id, est[t.id].totals.materials])), unpriced: best.unpriced, flags: best.unpriced.length ? [`needs-quote: ${best.unpriced.join(', ')}`] : [],
}));
wj('13-labor-equipment.json', env('labor-equipment-pricing-agent', 'labor-equipment', {
  basis: 'ASSUMED labor production, wages, equipment, disposal, mobilization (see knowledge/*.json status fields)', labor_rate_usd_hr: best.labor_rate_usd_hr,
  lines: best.lines.filter((l) => l.kind === 'labor' || l.kind === 'fee'),
  by_tier: Object.fromEntries(TIERS.map((t) => [t.id, { labor: est[t.id].totals.labor, equipment: est[t.id].totals.equipment, fees: est[t.id].totals.fees, mobilization: est[t.id].totals.mobilization, labor_hours: est[t.id].totals.labor_hours }])),
}));
const estimate = env('estimate-agent', 'estimate', {
  basis: 'REFERENCE ESTIMATE for a SYNTHETIC job. Material prices are online reference prices, not SilverScapes costs. Labor, equipment, markup, contingency and tax are labeled assumptions awaiting owner input.',
  script: 'scripts/lib/price-plan.mjs', tiers: est, price_bands: bands, band_check: Object.fromEntries(TIERS.map((t) => [t.id, bandFor(est[t.id].totals.total, bands)])),
  assumptions: { markup: kb.markup.status, labor_rates: kb.labor.status, production: kb.production.status, tax: kb.tax.status, contingency: kb.contingency.status, risk_class: constraints.risk_class },
});
wj('14-estimate.json', estimate);
const tierRow = (t) => { const x = est[t.id].totals; return `| ${t.name} | ${fmtUSD(x.materials)} | ${fmtUSD(x.labor)} | ${fmtUSD(x.equipment)} | ${fmtUSD(x.fees + x.mobilization)} | ${fmtUSD(x.markup_materials + x.markup_labor + x.markup_equipment)} | ${fmtUSD(x.contingency)} | ${fmtUSD(x.tax)} | **${fmtUSD(x.total)}** |`; };
const estMd = `# Estimate (REFERENCE, SYNTHETIC JOB ${JOB})

> Every number below is copied from \`14-estimate.json\`, produced by \`scripts/lib/price-plan.mjs\`. Material prices are **online reference prices**, not SilverScapes' costs. Labor, equipment, markup, contingency, and tax are **labeled assumptions** awaiting owner input. DRAFT: not reviewed or approved by the owner.

| Tier | Materials | Labor | Equipment | Fees + mobilization | Markup | Contingency | Tax | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
${TIERS.map(tierRow).join('\n')}

Published SilverScapes bands for comparison (sanity only): small $1,500-$10,000; medium $10,000-$60,000; large $60,000+. Band check: ${TIERS.map((t) => `${t.name}: ${estimate.band_check[t.id]}`).join('; ')}.

## What is in each tier

${TIERS.map((t) => `- **${t.name}:** ${t.blurb}`).join('\n')}

## Assumptions to replace with owner inputs

- Markup ${kb.markup.materials_pct}% materials / ${kb.markup.labor_pct}% labor / ${kb.markup.equipment_pct}% equipment (assumed).
- Blended labor rate ${fmtUSD(best.labor_rate_usd_hr)}/h from a public wage anchor plus assumed burden.
- Production rates (crew-hours per unit) are assumed.
- Sales tax ${kb.tax.rate_pct}% on materials (sources disagree: ${kb.tax.alt_rate_pct}% possible). [CONFIRM]
- Contingency ${best.totals.contingency_pct}% (medium risk class).
- Items needing a quote (not priced): ${best.unpriced.length ? best.unpriced.join(', ') : 'none in this scope'}.
`;
W(`${jobRel}/14-estimate.md`, estMd);
const echecks = estimate_checks(estimate, lines, master, kb);
wj('14-estimate.review.json', env('estimate-reviewer', 'estimate-review', { reviewer_model_class: 'different-from-writer', writer_model_class: 'medium', verdict: echecks.every((c) => c.pass) ? 'pass' : 'fail', checks: echecks }));

// ------------- 15 proposal (proposal-agent) -------------
const scopeFor = (t) => objects.filter((o) => o.tier === t.id && !['furniture'].includes(o.type));
const proposal = `# Proposal draft: backyard landscape (SYNTHETIC DEMO)

**DRAFT. Not approved by the owner. Not sent to any client.**

Prepared for: ${brief.client.name}, ${brief.site.address}

## What we heard
${brief.source_text}

## The plan
See the colored-pencil plan (\`09-render/plan.svg\`). Three options, each including the one before it.

${TIERS.map((t) => `### ${t.name}: ${fmtUSD(est[t.id].totals.total)}

${t.blurb}

Includes: ${[...new Set(scopeFor(t).filter((o) => o.tier === t.id).map((o) => ({ 'flagstone-area': o.props.label, lawn: 'sod lawn', bed: o.props.label, boulder: 'boulders', plant: 'plantings', 'sprinkler-head': 'rotor irrigation', valve: 'irrigation valves', 'drip-zone': 'drip irrigation', 'light-path': 'path lights', 'light-up': 'tree uplighting', transformer: 'lighting transformer', pergola: 'cedar pergola', 'fire-pit': 'fire pit', 'terrace-line': 'boulder terrace', edging: 'steel edging', 'pipe-route': 'irrigation piping', 'cable-route': 'lighting cable', backflow: 'backflow preventer', controller: 'irrigation controller' }[o.type])).filter(Boolean))].join(', ')}.
`).join('\n')}

## Open items ([CONFIRM])
${master.flags.map((f) => `- ${f}`).join('\n')}

## Assumptions
- Prices are reference estimates built from online material prices and labeled assumptions; final pricing needs SilverScapes' real costs, owner markup, and site measurements.
- Nothing here is a contract, permit determination, or engineering approval.
`;
W(`${jobRel}/15-proposal.md`, proposal);

// ------------- 16 client sheet (presentation-agent) -------------
const tokens = readJSON(root, 'knowledge/web/design-tokens.json').portal; const tv = (k) => tokens[k].value;
const sheet = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Client sheet (DRAFT) · The SilverScape demo</title>
<style>body{margin:0;font:16px/1.5 system-ui,sans-serif;color:${tv('text')};background:${tv('surface')}}main{max-width:1100px;margin:0 auto;padding:1rem}
.banner{background:${tv('warn')};color:#fff;padding:.6rem 1rem;font-weight:700}.tiers{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;margin:1rem 0}
.tier{border:3px solid ${tv('divider')};padding:1rem}.tier b{font-size:1.6rem;display:block}.flags{background:${tv('surface-alt')};border-left:6px solid ${tv('confirm')};padding:.8rem 1rem}
h1,h2{font-family:Montserrat,system-ui,sans-serif;color:${tv('brand')}}svg{max-width:100%;height:auto}</style></head>
<body><div class="banner">DRAFT: not approved by the owner. Synthetic demo data. Nothing here has been sent to a client.</div>
<main><h1>Backyard concept: three options</h1><p>${esc2(brief.source_text)}</p>
<figure>${svgBest.replace(/<svg /, '<svg style="width:100%" ')}<figcaption>Colored-pencil style plan drawn from <code>08-master-plan.json</code>. Procedural imitation, not a hand drawing.</figcaption></figure>
<div class="tiers">${TIERS.map((t) => `<div class="tier"><h2>${t.name}</h2><b>${fmtUSD(est[t.id].totals.total)}</b><p>${t.blurb}</p></div>`).join('')}</div>
<div class="flags"><h2>Open items and assumptions</h2><ul>${master.flags.map((f) => `<li>${esc2(f)}</li>`).join('')}<li>Prices are reference estimates: online material prices plus labeled assumptions (labor, markup, tax). Replace with SilverScapes' real inputs before quoting.</li></ul></div>
</main></body></html>
`;
function esc2(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
W(`${jobRel}/16-client-sheet.html`, sheet);

// ------------- seeds: owner-decisions, learned-patterns -------------
W('knowledge/owner-decisions.jsonl', [
  { id: 'OD-0001', date: '2026-12-22', scope: 'material-costs', value: 'No real material costs exist yet. Price from what can be found online now; build owner inputs and APIs later.', source: 'owner message in session', status: 'approved' },
  { id: 'OD-0002', date: '2026-12-22', scope: 'style', value: 'Colored-pencil style references are the collage at storage.googleapis.com/msgsndr/CgvOgO3743xCjHf2CC1L/media/65f957524d78695697c2e6ac.jpeg', source: 'owner message in session', status: 'approved' },
  { id: 'OD-0003', date: '2026-12-22', scope: 'hosting', value: 'Build in this repo (the only landscaping project) and host the HTML from git (GitHub Pages). Do not push without owner say-so.', source: 'owner message in session', status: 'approved' },
  { id: 'OD-0004', date: '2026-12-22', scope: 'architecture', value: 'Each design aspect is its own agent with one main designer; each agent consumes and produces artifacts; the framework must be portable beyond OpenCode.', source: 'owner message in session', status: 'approved' },
  { id: 'OD-0005', date: '2026-12-22', scope: 'deploy-approval', value: 'Owner approved committing, pushing to origin, and publishing the portal via GitHub Pages.', source: 'owner message in session', status: 'approved' },
].map((x) => JSON.stringify(x)).join('\n') + '\n');
if (!existsSync(join(root, 'memory/learned-patterns.jsonl'))) W('memory/learned-patterns.jsonl', [
  { id: 'LP-0001', date: '2026-12-22', pattern: 'Fire pit placement failed the 10 ft clearance check in the first layout; move before adding hardscape detail.', rule: 'DR-FIR-01', evidence: ['work/jobs/demo-casper-001/08-design-decisions.json#DD-1'], count: 1, status: 'candidate', promote_when: 'seen in >= 2 jobs or owner confirms' },
  { id: 'LP-0002', date: '2026-12-22', pattern: 'Online reference prices exist for retail materials but not for plants, bulk aggregate, or custom features; flag needs-quote early.', rule: 'DR-PRS-02', evidence: ['knowledge/online-prices.csv'], count: 1, status: 'candidate', promote_when: 'seen in >= 2 jobs or owner confirms' },
].map((x) => JSON.stringify(x)).join('\n') + '\n');

// ------------- run-log (job-orchestrator) with gate verdicts -------------
const order = [['intake-agent', 'brief'], ['site-analyst', 'site'], ['constraints-agent', 'constraints'], ['lead-designer', 'program'], ['climate-zone-advisor', 'climate'], ['sun-microclimate-analyst', 'sun'], ['soil-grading-drainage-agent', 'soil-grading'], ['spatial-zoning-agent', 'zoning'], ['circulation-agent', 'circulation'], ['lead-designer', 'concept'], ['materials-palette-agent', 'palette'], ['hardscape-designer', 'hardscape'], ['retaining-wall-terrace-designer', 'retaining'], ['planting-designer', 'planting'], ['tree-shrub-specialist', 'trees-shrubs'], ['perennial-color-specialist', 'perennials'], ['lawn-turf-specialist', 'turf'], ['structures-designer', 'structures'], ['water-feature-fire-pit-designer', 'water-fire'], ['irrigation-designer', 'irrigation'], ['lighting-designer', 'lighting'], ['recreation-areas-designer', 'recreation'], ['lead-designer', 'design-decisions'], ['master-planner', 'master-plan'], ['design-reviewer', 'design-review'], ['pencil-renderer', 'render'], ['render-reviewer', 'render-review'], ['takeoff-agent', 'takeoff'], ['material-pricing-agent', 'material-costs-job'], ['labor-equipment-pricing-agent', 'labor-equipment'], ['estimate-agent', 'estimate'], ['estimate-reviewer', 'estimate-review'], ['proposal-agent', 'proposal'], ['presentation-agent', 'client-sheet']];
// write a provisional run-log so ORCH gates can read; then compute verdicts with a real ctx
W(`${jobRel}/logs/run-log.jsonl`, order.map(([agent, artifact], i) => JSON.stringify({ ts: NOW(i), agent, artifact, verdict: 'pending', inputs_present: true })).join('\n') + '\n');
const ctx = makeCtx(root, JOB); const G = makeGates(ctx); const runLog = [];
for (const [i, [agent, artifact]] of order.entries()) {
  const spec = specs[agent]; const stageGates = spec.gate.filter((g) => g.automated && !/ORCH/.test(g.id) && G[g.id]); let pass = true; const results = [];
  for (const g of stageGates) { let r; try { r = G[g.id](); } catch (e) { r = { pass: false, detail: 'error: ' + e.message }; } results.push({ gate: g.id, pass: r.pass }); if (!r.pass) pass = false; }
  const skipped = artifact === 'recreation';
  runLog.push({ ts: NOW(i), agent, artifact, verdict: skipped ? 'skipped' : pass ? 'pass' : 'fail', gates: results, inputs_present: true, model_class: spec.model_class, cost_usd: 0, note: 'seeded by scripts/run-demo.mjs (no model call)' });
}
W(`${jobRel}/logs/run-log.jsonl`, runLog.map((x) => JSON.stringify(x)).join('\n') + '\n');
const fails = runLog.filter((x) => x.verdict === 'fail');
console.log(`run-demo: ${order.length} stages, ${fails.length} failing; totals good ${est.good.totals.total} better ${est.better.totals.total} best ${est.best.totals.total}`);
if (fails.length) { for (const f of fails) console.log('  FAIL', f.agent, f.artifact, JSON.stringify(f.gates.filter((g) => !g.pass))); process.exit(1); }
