// Live public-data walkthrough for a real property (no client contact, no site visit yet).
// Fetches free public sources (never Google Maps/Street View), builds the artifacts the public data can honestly support,
// renders a preliminary as-is drawing, and writes a run log showing exactly which gates pass and where the pipeline stops.
// Usage: node scripts/walk-property.mjs "<address, city, state zip>" [--job <job-id>]
// This script is NOT part of the synthetic demo and is not run by build-all.mjs. Output is written to work/jobs/<job>/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchPublicSite } from './fetch-public-site.mjs';
import { loadKB, readJSON } from './lib/knowledge.mjs';
import { loadSpecs, makeCtx } from './lib/ctx.mjs';
import { makeGates, render_checks } from './lib/gates.mjs';
import { polygonArea, pointInPolygon, round } from './lib/geometry.mjs';
import { renderPlan } from './lib/pencil-render.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const jobIdx = args.indexOf('--job'); const jobArg = jobIdx >= 0 ? args[jobIdx + 1] : null;
const address = args.find((a, i) => !a.startsWith('--') && !(jobIdx >= 0 && i === jobIdx + 1));
if (!address) { console.error('usage: node scripts/walk-property.mjs "<address, city, state zip>" [--job <id>]'); process.exit(2); }
const slugOf = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 4).join('-');
const job = jobArg ?? `live-${slugOf(address)}`;
const jobRel = `work/jobs/${job}`;
const now = new Date();
const NOW = () => now.toISOString();
const W = (rel, content) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n'); };
const wj = (name, obj) => W(`${jobRel}/${name}`, obj);
const kb = loadKB(root); const style = readJSON(root, 'knowledge/style/colored-pencil-style.json'); const specs = loadSpecs(root);
const env = (agent, artifact, body, status = 'complete') => {
  const s = specs[agent]; let inputs = s.consumes; const st = s.stages?.find((x) => x.produces.includes(artifact)); if (st) inputs = st.consumes;
  const { flags = [], ...rest } = body; return { schema: 1, produced_by: agent, artifact, status, generated: NOW(), inputs, flags, ...rest };
};
const round1 = (n) => Math.round(n * 10) / 10;

async function epqs(lon, lat) {
  const url = `https://epqs.nationalmap.gov/v1/json?x=${lon}&y=${lat}&units=Feet&wkid=4326&includeDate=false`;
  let last; for (let i = 0; i < 2; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'SilverScapes-demo-public-site/1.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); return { elevation_ft: Number(j.value), url }; } catch (e) { last = e; } } throw last;
}
const compass = (deg) => { const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8]; };
const solve3 = (A, b) => { // Cramer's rule for a 3x3 linear system
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A); if (!D) return null;
  return [b, b, b].map((_, k) => { const M = A.map((row, i) => row.map((v, j) => (j === k ? b[i] : v))); return det(M) / D; });
};

// ---------- 1. fetch live public data ----------
console.log('walk: fetching public data for', address);
const psRaw = await fetchPublicSite(address, { now });
const parcelRec = psRaw.data.parcel?.value;
if (!parcelRec?.polygon?.rings?.[0]) throw new Error('no parcel polygon returned; pick an address the state parcel layer covers');
const ring = parcelRec.polygon.rings[0];
const attrs = parcelRec.attributes ?? {};
const lat0 = Math.max(...ring.map((p) => p[1])); const minLon = Math.min(...ring.map((p) => p[0]));
const φ = lat0 * Math.PI / 180;
const ftLat = (111132.92 - 559.82 * Math.cos(2 * φ) + 1.175 * Math.cos(4 * φ)) * 3.28084;
const ftLon = (111412.84 * Math.cos(φ) - 93.5 * Math.cos(3 * φ)) * 3.28084;
const toLocal = (lon, lat) => [round1((lon - minLon) * ftLon), round1((lat0 - lat) * ftLat)];
const toLonLat = (x, y) => [minLon + x / ftLon, lat0 - y / ftLat];
let lotPoly = ring.map((p) => toLocal(p[0], p[1]));
if (lotPoly.length > 1 && Math.hypot(lotPoly[0][0] - lotPoly[lotPoly.length - 1][0], lotPoly[0][1] - lotPoly[lotPoly.length - 1][1]) < 0.05) lotPoly = lotPoly.slice(0, -1);
const lotArea = round1(polygonArea(lotPoly));
const lotB = lotPoly.reduce((b, p) => ({ minX: Math.min(b.minX, p[0]), maxX: Math.max(b.maxX, p[0]), minY: Math.min(b.minY, p[1]), maxY: Math.max(b.maxY, p[1]) }), { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 });
const lotW = round1(lotB.maxX - lotB.minX), lotH = round1(lotB.maxY - lotB.minY);
const assessorSqft = round1((attrs.landgrossa ?? 0) * 43560);

// NAIP image: save the fetched aerial next to the public-site artifact (public domain)
let naipSaved = false;
if (psRaw.data.naip?.value?.export_url) {
  try { const r = await fetch(psRaw.data.naip.value.export_url, { signal: AbortSignal.timeout(45000), headers: { 'User-Agent': 'SilverScapes-demo-public-site/1.0' } }); if (r.ok) { const buf = Buffer.from(await r.arrayBuffer()); mkdirSync(join(root, jobRel), { recursive: true }); writeFileSync(join(root, jobRel, '01a-naip.jpg'), buf); psRaw.data.naip.value.local_image = '01a-naip.jpg'; psRaw.data.naip.value.bytes = buf.length; naipSaved = true; } } catch (e) { psRaw.data.naip.value.save_error = e.message; }
}
const publicSite = env('public-site-data-agent', 'public-site', { ...psRaw });
wj('01a-public-site.json', publicSite);

// ---------- 2. building footprint from OSM (inside parcel) ----------
const buildings = psRaw.data.building_footprint?.value?.buildings ?? [];
let house = null; let houseWay = null;
for (const el of buildings) {
  const pts = el.geometry ?? []; if (pts.length < 4) continue;
  const cen = pts.slice(0, -1).reduce((s, q) => [s[0] + q.lon / (pts.length - 1), s[1] + q.lat / (pts.length - 1)], [0, 0]);
  if (!pointInPolygon(cen, ring)) continue;
  const local = pts.map((q) => toLocal(q.lon, q.lat)); const b = local.slice(0, -1).reduce((a, p) => ({ x1: Math.min(a.x1, p[0]), x2: Math.max(a.x2, p[0]), y1: Math.min(a.y1, p[1]), y2: Math.max(a.y2, p[1]) }), { x1: 1e9, x2: -1e9, y1: 1e9, y2: -1e9 });
  const area = round1((b.x2 - b.x1) * (b.y2 - b.y1));
  if (!house || area > house.area_sqft) { house = { x1: round1(b.x1), y1: round1(b.y1), x2: round1(b.x2), y2: round1(b.y2), area_sqft: area, label: 'HOUSE (OSM footprint, unverified)' }; houseWay = el; }
}

// ---------- 3. terrain: 5-point 3DEP sample + plane fit ----------
const translation = { east_ft_per_ft: 0, south_ft_per_ft: 0 };
const samplePts = [[Math.min(8, lotW / 4), Math.min(8, lotH / 4)], [lotW - Math.min(8, lotW / 4), Math.min(8, lotH / 4)], [lotW - Math.min(8, lotW / 4), lotH - Math.min(8, lotH / 4)], [Math.min(8, lotW / 4), lotH - Math.min(8, lotH / 4)], [lotW / 2, lotH / 2]];
const samples = [];
for (const [x, y] of samplePts) {
  const [lon, lat] = toLonLat(x, y);
  try { const e = await epqs(lon, lat); samples.push({ x: round1(x), y: round1(y), lon: round(lon, 7), lat: round(lat, 7), elevation_ft: round1(e.elevation_ft) }); }
  catch (e) { samples.push({ x: round1(x), y: round1(y), lon: round(lon, 7), lat: round(lat, 7), elevation_ft: null, error: e.message }); }
}
const good = samples.filter((s) => s.elevation_ft != null);
let slope = null;
if (good.length >= 3) {
  const n = good.length; let sx = 0, sy = 0, sz = 0, sxx = 0, sxy = 0, syy = 0, sxz = 0, syz = 0;
  for (const p of good) { sx += p.x; sy += p.y; sz += p.elevation_ft; sxx += p.x * p.x; sxy += p.x * p.y; syy += p.y * p.y; sxz += p.x * p.elevation_ft; syz += p.y * p.elevation_ft; }
  const sol = solve3([[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], [sxz, syz, sz]);
  if (sol) {
    const [a, b] = sol; const grade = Math.hypot(a, b) * 100;
    const az = (Math.atan2(-a, b) * 180 / Math.PI + 360) % 360;
    translation.east_ft_per_ft = round(a, 4); translation.south_ft_per_ft = round(b, 4);
    slope = { grade_pct: round(grade, 1), fall_direction: compass(az), fall_azimuth_deg: Math.round(az), rise_east_ft_per_ft: round(a, 4), rise_south_ft_per_ft: round(b, 4), sample_points: samples, model: 'plane fit to 5 USGS 3DEP 1 m point samples (inset 8 ft inside parcel corners + center)', note: '3DEP 1 m grid is noisy; use for fall direction only, not for grading design. Uncalibrated.' };
  }
}
if (!slope) slope = { grade_pct: null, fall_direction: '[CONFIRM]', sample_points: samples, note: '3DEP samples unavailable; slope [CONFIRM]' };

// ---------- 4. street side from geocode vs parcel centroid ----------
const geocode = psRaw.data.geocode.value; const cen = lotPoly.reduce((s, p) => [s[0] + p[0] / lotPoly.length, s[1] + p[1] / lotPoly.length], [0, 0]);
const gx = (geocode.lon - minLon) * ftLon, gy = (lat0 - geocode.lat) * ftLat; const dxg = gx - cen[0], dyg = gy - cen[1];
const streetSide = Math.abs(dxg) > Math.abs(dyg) ? (dxg > 0 ? 'east' : 'west') : (dyg > 0 ? 'south' : 'north');
const streetName = (geocode.matched_address ?? '').replace(/^\s*\d+\s+/, '').replace(/,.*$/, '').replace(/\b([NSEW]) /, '$1 ');
const sideName = { east: 'east', west: 'west', north: 'north', south: 'south' }[streetSide];

// ---------- 5. write artifacts ----------
const flagsCommon = ['[CONFIRM: property owner contact and consent — no client contact yet]', '[CONFIRM: property use and assessor building details]'];
wj('01-brief.json', env('intake-agent', 'brief', {
  note: 'LIVE PUBLIC-DATA WALKTHROUGH (not a client job). Built from free public records; owner personal fields omitted; no site visit yet.',
  client: { name: '[CONFIRM: property owner not contacted]', contact: '[CONFIRM]', decision_maker: '[CONFIRM]' },
  site: { address, property_type: '[CONFIRM: assessor use code not fetched]', area: 'whole parcel' },
  source_text: `Public-data walkthrough requested for a residential property near SilverScapes (308 N McKinley St): ${address}. No client contact yet. Data from Census geocoder, Wyoming State Lands parcel layer, USGS 3DEP, NRCS SSURGO, FEMA NFHL, OpenStreetMap, and USGS NAIP.`,
  services: [{ request: 'Existing-conditions walkthrough from public data (scope not yet set)', capability_id: 'SVC-DESIGN' }],
  budget: { band: '[CONFIRM]', note: 'no client budget yet' }, timeline: '[CONFIRM]',
  flags: flagsCommon,
}, 'draft'));

const shotList = readJSON(root, 'knowledge/photo-shot-list.json'); const reqIds = shotList.required.map((r) => r.id);
wj('01b-photos.json', env('photo-intake-agent', 'photos', {
  note: 'No photos yet. Client or estimator photos are required for condition grades, doors, utilities, and access widths.',
  photos: [], coverage: { required: reqIds, covered: [], missing: reqIds },
  requests: shotList.required.map((r) => `Please send ${r.id}: ${r.view}`),
  flags: ['[CONFIRM: no photos received; P01-P08 all missing]'],
}, 'awaiting-client-photos'));

const houseRect = house ? { x1: house.x1, y1: house.y1, x2: house.x2, y2: house.y2, area_sqft: house.area_sqft, label: house.label } : null;
const houseTouchSides = house ? [house.y1 < 0.5 ? 'north' : null, house.y2 > lotH - 0.5 ? 'south' : null, house.x1 < 0.5 ? 'west' : null, house.x2 > lotW - 0.5 ? 'east' : null].filter(Boolean) : [];
const siteFlags = ['[CONFIRM: field measurements replace the tax-map parcel and OSM footprint]', '[CONFIRM: door, gate, fence, and utility locations not observed]', '[CONFIRM: usable yard after setbacks and existing features]', ...(houseTouchSides.length ? [`[CONFIRM: OSM house footprint touches or crosses the ${houseTouchSides.join('/')} parcel line (OSM offset can be ~2 ft); verify on site]`] : [])];
wj('02-site.json', env('site-analyst', 'site', {
  coordinate_frame: 'x east, y south, origin NW corner of the tax-map parcel, units feet',
  measured_by: 'Wyoming State Lands Parcels2025 (parcel) + OpenStreetMap building footprint + USGS 3DEP samples; no field measurement yet',
  lot_polygon: lotPoly, lot_area_sqft: lotArea, assessor_acreage: attrs.landgrossa ?? null, assessor_area_sqft: assessorSqft, usable_yard_polygon: null,
  house: houseRect, doors: [], gates: [], fences: [], slope,
  provenance: {
    lot_polygon: { method: 'parcel-line', tolerance_ft: null, uncalibrated: true, source: 'Wyoming State Lands Parcels2025' },
    house: houseRect ? { method: 'osm-outline', tolerance_ft: 2, source: `OpenStreetMap way ${houseWay?.id} (Microsoft BuildingFootprints import)`, uncalibrated: true } : null,
    slope: { method: '3dep-1m', tolerance_ft: null, uncalibrated: true, source: 'USGS 3DEP point service' },
    doors_gates: { method: null, tolerance_ft: null, note: 'not observed' },
  },
  surface: '[CONFIRM: not observed]', existing_irrigation: '[CONFIRM: not observed]', existing_items: 'see 02a/02b — not inventoried yet',
  unmeasured: ['[CONFIRM: door, gate, fence, and utility locations]', '[CONFIRM: surface, slope, and drainage at the house]', '[CONFIRM: existing trees, concrete, and structures]'],
  flags: [...siteFlags, ...(houseRect ? ['[CONFIRM: OSM building footprint unverified; verify against field measurement]'] : ['[CONFIRM: house footprint not in OSM]'])],
}, 'partial'));

wj('03-constraints.json', env('constraints-agent', 'constraints', {
  utilities: { call_811: '[CONFIRM: Wyoming 811 locate not requested; no dig until marked]', note: 'no dig until marked' },
  setbacks: '[CONFIRM: Casper zoning setbacks for this parcel not looked up]', hoa: '[CONFIRM: HOA presence]',
  permits: [{ item: 'any structure or hardscape', status: '[CONFIRM: permit requirements not looked up]' }],
  access: { gate_width_ft: '[CONFIRM]', note: 'access routes not observed; see 02c' },
  season: 'Casper: frozen ground blocks planting, sod, and trenching in winter [CONFIRM install window]',
  risk_class: 'medium',
  constraints: [
    { id: 'CON-1', text: '[CONFIRM: call 811 before any digging]' }, { id: 'CON-2', text: '[CONFIRM: setbacks and permits not yet checked]' },
    { id: 'CON-3', text: '[CONFIRM: HOA covenants not yet checked]' }, { id: 'CON-4', text: '[CONFIRM: access width and staging not observed]' },
  ],
  flags: ['[CONFIRM: 811]', '[CONFIRM: permits and setbacks]', '[CONFIRM: HOA]', '[CONFIRM: access]'],
}, 'partial'));

wj('02a-existing-trees.json', env('existing-trees-agent', 'existing-trees', {
  rubric: 'knowledge/tree-rubric.json', trees: [], status: 'blocked-awaiting-photos',
  notes: ['Public aerial imagery (NAIP, about 1-2 ft pixels) can show canopy blobs but cannot resolve species, trunk diameter, condition grade, or ownership.', 'No tree is recorded from imagery alone. Request P03 photos and a site visit.'],
  flags: ['[CONFIRM: tree inventory requires P03 photos and a site visit]', '[CONFIRM: ownership of any tree near a property line]'],
}, 'blocked'));

wj('02b-existing-hardscape.json', env('existing-hardscape-agent', 'existing-hardscape', {
  rubric: 'knowledge/concrete-rubric.json', elements: [], temporary_works: [], status: 'blocked-awaiting-photos',
  notes: ['NAIP at 1-2 ft pixels cannot show concrete condition, slabs, fences, steps, or drains; OpenStreetMap does not map driveways, slabs, or fences here.', 'No slab, fence, or driveway is recorded from imagery alone. Request P02, P06, and P08 photos and a site visit.'],
  flags: ['[CONFIRM: existing concrete, fences, and flatwork require photos and a site visit]'],
}, 'blocked'));

const sides = { east: { type: 'neighbor', note: '[CONFIRM: use, fence, privacy]' }, west: { type: 'neighbor', note: '[CONFIRM: use, fence, privacy]' }, north: { type: 'neighbor', note: '[CONFIRM: use, fence, privacy]' }, south: { type: 'neighbor', note: '[CONFIRM: use, fence, privacy]' } };
sides[streetSide] = { type: 'street', name: streetName, note: 'side inferred from the Census geocoded point relative to the tax-map parcel; frontage and sidewalk not field-verified [CONFIRM]' };
wj('02c-access-context.json', env('access-context-analyst', 'access-context', {
  access: {
    routes: [{ name: `${streetName} frontage (${streetSide} side, inferred)`, kind: 'street frontage', narrowest_ft: null, measured: false, note: 'no gate, driveway, or side-yard width measured or observed [CONFIRM]' }],
    machine_access: { verdict: '[CONFIRM: not inspected — no gate, driveway, or side-yard width measured]', alternative: '[CONFIRM]', priced_as: null },
    staging: '[CONFIRM: street or driveway staging not observed]', overhead: '[CONFIRM: service lines not observed]',
  },
  context: sides,
  design_implications: ['Public data locates the street side but cannot show fences, gates, grade, or privacy; confirm with P04-P08 photos and a walk.'],
  flags: ['[CONFIRM: access routes and widths]', '[CONFIRM: all four sides need photo confirmation]'],
}, 'partial'));

// existing plan (preliminary): only facts we actually have
const existingObjects = [];
existingObjects.push({ id: 'site-lot', type: 'lot', layer: 'site', tier: 'good', geometry: { kind: 'polygon', points: lotPoly }, props: { label: `parcel ${attrs.parcelnb ?? ''}`, provenance: { method: 'parcel-line', tolerance_ft: null, uncalibrated: true, source: 'Wyoming State Lands Parcels2025' } } });
if (houseRect) existingObjects.push({ id: 'site-house', type: 'house', layer: 'site', tier: 'good', geometry: { kind: 'rect', x1: houseRect.x1, y1: houseRect.y1, x2: houseRect.x2, y2: houseRect.y2 }, props: { label: houseRect.label, provenance: { method: 'osm-outline', tolerance_ft: 2, uncalibrated: true, source: `OpenStreetMap way ${houseWay?.id}` } } });
const finalSlope = slope.grade_pct == null ? 'slope [CONFIRM]' : `3DEP slope: falls ${slope.fall_direction} at ~${slope.grade_pct}% [CONFIRM]`;
const contextLabels = [{ text: `${streetName.toUpperCase()} (${streetSide} side; geocoded, unverified)`, x: round1(lotW / 2), y: round1(lotH + 3.2) }, { text: `parcel ${attrs.parcelnb ?? ''} · public data only · not field verified · not a survey`, x: round1(lotW / 2), y: round1(lotH + 4.8) }];
if (slope.grade_pct != null) contextLabels.push({ text: finalSlope, x: 1, y: round1(lotH + 3.2) });
const weightMethod = {}; const w = (m, v) => { weightMethod[m] = (weightMethod[m] ?? 0) + v; };
w('parcel-line', lotArea); if (houseRect) w('osm-outline', houseRect.area_sqft ?? house.area_sqft);
const shareRaw = Object.fromEntries(Object.entries(weightMethod).map(([k, v]) => [k, Math.round((v / Object.values(weightMethod).reduce((s, x) => s + x, 0)) * 1000) / 10]));
const shareDiff = round1(100 - Object.values(shareRaw).reduce((s, x) => s + x, 0)); if (shareDiff) { const big = Object.entries(shareRaw).sort((a, b) => b[1] - a[1])[0][0]; shareRaw[big] = round1(shareRaw[big] + shareDiff); }
const shortAddr = address.replace(/,.*$/, '');
const existingPlan = env('master-planner', 'existing-plan', {
  units: 'ft', coordinate_frame: 'x east, y south, origin NW parcel corner', synthetic: false, source: 'public data only',
  lot: { w: lotW, h: lotH }, objects: existingObjects, context_labels: contextLabels,
  title: `AS-IS: ${shortAddr} — PUBLIC DATA ONLY`, subtitle: `Casper, WY · parcel ${attrs.parcelnb ?? '[CONFIRM]'} · ${lotW} x ${lotH} ft (tax-map) · dashed = approximate; not a survey`,
  doc_title: `As-is existing conditions plan (public data only): ${shortAddr}`, aria_label: `Preliminary as-is existing conditions plan for ${shortAddr}, public data only`,
  summary: { existing_objects: 0, house_footprint_sqft: houseRect?.area_sqft ?? null, lot_sqft: lotArea, method_share_pct: shareRaw, weighting: 'lot area weighted to parcel-line; house footprint area weighted to osm-outline' },
  flags: ['[CONFIRM: existing trees and hardscape not inventoried — requires photos and site visit]', '[CONFIRM: door, gate, fence, and utility locations not observed]', '[CONFIRM: parcel lines are tax-map, not a survey]'],
}, 'preliminary');
wj('02d-existing-plan.json', existingPlan);
const svgAsIs = renderPlan(existingPlan, style, { mode: 'as-is' }); W(`${jobRel}/02e-existing/as-is.svg`, svgAsIs);
const asIsChecks = render_checks(svgAsIs, existingPlan);
wj('02e-existing/render.review.json', env('render-reviewer', 'render-review', { reviewer_model_class: 'different-from-writer', writer_model_class: 'medium', verdict: asIsChecks.every((c) => c.pass) ? 'pass' : 'fail', checks: asIsChecks, note: 'Preliminary as-is drawing only; the as-is gate is blocked (see 02f).' }, 'preliminary'));

const photoCoverage = { required: reqIds, covered: [], missing: reqIds };
const blockers = ['0/' + reqIds.length + ' required photo views received', 'existing trees not inventoried (0)', 'existing hardscape not inventoried (0)', 'doors, gates, fences, and utilities not observed', 'parcel and building footprint are tax-map / OSM estimates, not field measurements', 'client/owner has not confirmed the as-is drawing'];
wj('02f-existing-verified.json', env('verification-agent', 'existing-verified', {
  status: 'blocked', rule: 'No design stage runs until this is verified or verified-with-flags. A blocked status stops the pipeline.',
  confirmations: [], method_shares_pct: shareRaw, weighting: existingPlan.summary.weighting,
  drawing_checks: asIsChecks, photo_coverage: photoCoverage, flags: [...new Set([...publicSite.flags, ...siteFlags, ...existingPlan.flags])], blockers,
  downstream: 'BLOCKED at the as-is gate: send the client photo shot list (P01-P08), then a site visit (tape, doors, gates, trees, concrete, utilities, ownership). Design, demolition decisions, and pricing do not run yet.',
}, 'blocked'));

// ---------- 6. run log with real gate results ----------
const order = [['intake-agent', 'brief'], ['public-site-data-agent', 'public-site'], ['photo-intake-agent', 'photos'], ['site-analyst', 'site'], ['constraints-agent', 'constraints'], ['existing-trees-agent', 'existing-trees'], ['existing-hardscape-agent', 'existing-hardscape'], ['access-context-analyst', 'access-context'], ['master-planner', 'existing-plan'], ['pencil-renderer', 'existing-render'], ['verification-agent', 'existing-verified']];
W(`${jobRel}/logs/run-log.jsonl`, order.map(([agent, artifact], i) => JSON.stringify({ ts: new Date(now.getTime() + i * 1000).toISOString(), agent, artifact, verdict: 'pending', inputs_present: true })).join('\n') + '\n');
const ctx = makeCtx(root, job); const G = makeGates(ctx); const runLog = [];
for (const [i, [agent, artifact]] of order.entries()) {
  const spec = specs[agent]; const results = []; let executedFail = false, executedPass = 0;
  for (const g of spec.gate.filter((x) => x.automated && !/ORCH/.test(x.id) && G[x.id])) {
    try { const r = G[g.id](); results.push({ gate: g.id, result: r.pass ? 'pass' : 'fail', detail: r.detail }); if (r.pass) executedPass++; else executedFail = true; }
    catch (e) { results.push({ gate: g.id, result: 'not-run', detail: e.code === 'ENOENT' ? 'artifact belongs to a later stage not built yet' : e.message }); }
  }
  const verdict = executedFail ? 'fail' : executedPass > 0 ? 'pass' : 'not-run';
  runLog.push({ ts: new Date(now.getTime() + i * 1000).toISOString(), agent, artifact, verdict, gates: results, inputs_present: true, model_class: spec.model_class, cost_usd: 0, note: 'public-data walkthrough (no model call)' });
}
W(`${jobRel}/logs/run-log.jsonl`, runLog.map((x) => JSON.stringify(x)).join('\n') + '\n');
const passes = runLog.filter((x) => x.verdict === 'pass').length, fails = runLog.filter((x) => x.verdict === 'fail').length;

const summary = [
  `# Public-data walkthrough — ${address} (${job})`,
  '',
  '**Not a client job.** No client contact, no site visit, no photos, no Google Maps/Street View data. Built from free public sources only; owner personal fields omitted.',
  '',
  '## What public data gave us',
  `- Geocode: ${geocode.matched_address} (${geocode.lon}, ${geocode.lat}); address-range interpolation, NOT a survey point.`,
  `- Parcel: ${attrs.parcelnb ?? '[CONFIRM]'} — ${attrs.locationad ?? '[CONFIRM]'}; ${attrs.legal ?? ''}; ${attrs.landgrossa ?? '?'} ac (assessor) / ${lotArea} sq ft by projected tax-map polygon; ${lotW} x ${lotH} ft bounding box. Assessed value ${attrs.assessedva ?? '[CONFIRM]'} (${attrs.taxyear ?? ''}).`,
  `- House footprint: ${houseRect ? `OSM way ${houseWay?.id} (${(houseRect.x2 - houseRect.x1).toFixed(1)} x ${(houseRect.y2 - houseRect.y1).toFixed(1)} ft ≈ ${houseRect.area_sqft} sq ft) — unverified, OSM tolerance ~2 ft${houseTouchSides.length ? `; it touches or crosses the ${houseTouchSides.join('/')} parcel line, so treat its placement as approximate` : ''}` : '[CONFIRM: none inside parcel]'}.`,
  `- Terrain: 3DEP 1 m point samples at 5 points; ${slope.grade_pct == null ? 'slope unavailable' : `plane fit: falls ${slope.fall_direction} (azimuth ${slope.fall_azimuth_deg}°) at ~${slope.grade_pct}% grade`} [CONFIRM: not a topo survey].`,
  `- Flood: FEMA NFHL zone ${psRaw.data.flood?.value?.zone ?? '[CONFIRM]'}${psRaw.data.flood?.value?.subtype ? ' (' + psRaw.data.flood.value.subtype + ')' : ''}.`,
  `- Soil: ${psRaw.data.soil?.value?.map_units?.[0] ? psRaw.data.soil.value.map_units[0].muname + ' (' + psRaw.data.soil.value.map_units[0].mukey + '), ' + (psRaw.data.soil.value.map_units[0].drainagecl ?? 'drainage [CONFIRM]') : '[CONFIRM]'}.`,
  `- Aerial: USGS NAIP image saved as \`01a-naip.jpg\` (public domain; ~1–2 ft pixels — cannot show concrete condition, fences, steps, or species).`,
  `- Street side: ${streetSide} (${streetName}) inferred by comparing geocode point to parcel; [CONFIRM] on site.`,
  '',
  '## Artifacts built',
  ...runLog.map((r) => `- \`${r.artifact}\` — ${r.agent} — **${r.verdict}** (${r.gates.filter((g) => g.result === 'pass').length} pass / ${r.gates.filter((g) => g.result === 'fail').length} fail / ${r.gates.filter((g) => g.result === 'not-run').length} not-run)`),
  '',
  '## How far the pipeline got',
  `${passes} of ${runLog.length} stages pass their gates; ${fails} fail. The pipeline stops at the existing-conditions gate:`,
  ...runLog.filter((r) => r.verdict === 'fail').map((r) => `- ${r.artifact}: ${r.gates.filter((g) => g.result === 'fail').map((g) => `${g.gate} — ${g.detail}`).join('; ')}`),
  '',
  '## What is needed to continue',
  '1. Client photos P01–P08 (shot list in `01b-photos.json`), including tape/ruler references.',
  '2. A site visit to tape the lot, doors, gates, fences, trees, and concrete; check utilities (811).',
  '3. Confirm tree ownership and any shared fences on the parcel / neighbor lines.',
  '4. Client appetite and budget (03a), then removal candidates (03b) and design.',
  '',
].join('\n');
W(`${jobRel}/WALKTHROUGH.md`, summary);
console.log(`walk-property: ${job} — ${passes}/${runLog.length} stages pass, ${fails} fail; ${lotW} x ${lotH} ft parcel (${lotArea} sq ft), house ${house ? `${house.area_sqft} sq ft` : 'not found'}, slope ${slope.grade_pct ?? '?'}% falling ${slope.fall_direction}, flood ${psRaw.data.flood?.value?.zone ?? '?'}`);
for (const r of runLog.filter((x) => x.verdict !== 'pass')) console.log(`  ${r.verdict.toUpperCase()} ${r.agent}: ${r.gates.filter((g) => g.result === 'fail').map((g) => `${g.gate} (${g.detail})`).join('; ')}`);
