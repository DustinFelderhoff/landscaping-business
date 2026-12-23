// Authored design fixtures for the SYNTHETIC demo job (work/jobs/demo-casper-001).
// Stands in for what the design-squad agents would write. Deterministic: same code, same plan.
// Coordinates: feet; x east, y south; origin = NW corner of the lot.
import { smoothOpen, offsetPolyline, pointAlong, polylineLength, pointInPolygon, distToPolygonEdge, round } from '../lib/geometry.mjs';

export const LOT = { w: 64, h: 52 };
export const lotPoly = [[0, 0], [64, 0], [64, 52], [0, 52]];
const clampY = (pts, max) => pts.map(([x, y]) => [x, Math.min(y, max)]);

export const site = {
  lot: lotPoly, usable_yard: [[0, 10], [64, 10], [64, 52], [0, 52]],
  house: { x1: 6, y1: 0, x2: 58, y2: 10, label: 'HOUSE' },
  doors: [{ id: 'door-back', x1: 33, x2: 37, y: 10 }], gates: [{ id: 'gate-south', x1: 54.5, x2: 57.5, y: 52 }],
  fences: [[[0, 10], [0, 52], [64, 52], [64, 10]]],
  north_arrow_deg: 0, slope: { area: [[0, 43], [64, 43], [64, 52], [0, 52]], note: 'south edge falls about 3 ft toward the fence (synthetic)', drop_ft: 3 },
};

// ---- geometry ----
export const patio = [[15, 10], [48.5, 10], [48.5, 22], [46.5, 27.5], [32, 28], [21, 27], [15, 19]];
export const pathCL = smoothOpen([[38.3, 28.2], [42, 33], [47, 39], [52, 45], [56, 51]], 5);
const pathL = offsetPolyline(pathCL, 1.5), pathR = offsetPolyline(pathCL, -1.5);
export const pathPoly = clampY([...pathL, ...pathR.slice().reverse()], 52);
const dWest = clampY(offsetPolyline(pathCL, 2.8), 52), aEast = clampY(offsetPolyline(pathCL, -2.9), 52);

export const lawn = [[9.5, 10], [15, 10], [15, 19], [21, 27], [32, 28], [34.5, 31], [33, 36], [31.5, 40], [26, 43], [14, 44], [9, 42], [8.5, 34], [9, 26], [10, 18]];
export const bedA = [[64, 10], [64, 52], ...aEast.filter((p) => p[1] >= 29.5).reverse(), [49, 27.8], [50.2, 21.5], [50.2, 10]];
export const bedB = [[0, 10], [8, 10], [9, 18], [8, 26], [7.5, 34], [8, 42], [8, 46], [0, 47]];
export const bedC = [[0, 47], [8, 46], [14, 47.5], [21, 48], [28, 47], [35, 45.5], [40, 46], [43, 52], [0, 52]];
export const bedD = [[34.5, 31], ...dWest.filter((p) => p[1] >= 29), [53.6, 52], [43, 52], [40, 46], [35, 45.5], [31.5, 40], [33, 36]];
export const terraceLine = [[9, 44.6], [14, 45.4], [21, 46.2], [28, 45.3], [33, 44.9]];
export const pergolaRect = { x1: 19, y1: 11, x2: 31, y2: 23 };
export const firePit = { cx: 43.2, cy: 22, r: 1.5, clear_r: 4.5 };

// ---- existing conditions (SYNTHETIC) ----
export const slab1 = [[33, 10], [45, 10], [45, 20], [33, 20]];            // builder's pad at the back door: heaved, in the way of the new patio
export const slab2 = [[53.5, 37], [58, 37], [58, 41], [53.5, 41]];        // old cracked pad inside the east bed: retained by default
export const tree1 = { x: 4, y: 5, trunk_in: 8, canopy_r: 7 };            // west side yard, retained
export const tree2 = { x: 38, y: 48, trunk_in: 7, canopy_r: 5 };          // dead tree on the slope: removal required (hazard)
export const fenceLine = [[0, 10], [0, 52], [64, 52], [64, 10]];
export const fencePanel = { x1: 44, x2: 52, y: 52 };
const R = (rules) => rules;
let _id = 0; const nid = (p) => `${p}-${String(++_id).padStart(3, '0')}`;
export const reset = () => { _id = 0; };

export function buildLayers(kb) {
  reset();
  const objects = []; const L = {};
  const put = (layer, o) => { const obj = { id: o.id ?? nid(o.type), layer, ...o }; objects.push(obj); (L[layer] ??= []).push(obj); return obj; };
  const polys = { patio, path: pathPoly, lawn, A: bedA, B: bedB, C: bedC, D: bedD };

  // ---------- site context ----------
  put('site', { id: 'site-lot', type: 'lot', tier: 'good', geometry: { kind: 'polygon', points: lotPoly }, props: {} });
  put('site', { id: 'site-house', type: 'house', tier: 'good', geometry: { kind: 'rect', ...site.house }, props: {} });
  put('site', { id: 'site-door', type: 'door', tier: 'good', geometry: { kind: 'line', points: [[33, 10], [37, 10]] }, props: { label: 'back door' } });
  put('site', { id: 'site-gate', type: 'gate', tier: 'good', geometry: { kind: 'line', points: [[54.5, 52], [57.5, 52]] }, props: { label: 'gate' } });

  // ---------- existing conditions (as-is). Provenance says how each edge was obtained. ----------
  const prov = (method, tol, extra = {}) => ({ method, tolerance_ft: tol, ...extra });
  put('existing', { id: 'ex-slab-1', type: 'existing-concrete', tier: 'good', geometry: { kind: 'polygon', points: slab1 }, props: { label: 'existing concrete pad', grade: 'D', evidence: ['P02-a', 'P02-b'], thickness_in: null, thickness_note: '[CONFIRM: thickness not visible]', condition: 'heaved, 3/4 in offset at the door threshold, ponds toward the house', provenance: prov('tape-measure', 0.1, { by: 'estimator (synthetic)' }), disposition: 'remove-required', reason: 'design-conflict + hazard: new flagstone patio replaces it; offset is a trip hazard' } });
  put('existing', { id: 'ex-slab-2', type: 'existing-concrete', tier: 'good', geometry: { kind: 'polygon', points: slab2 }, props: { label: 'old concrete pad', grade: 'C', evidence: ['P02-c'], thickness_in: null, thickness_note: '[CONFIRM: thickness not visible]', condition: 'cracked, 1/4 in wide, drains toward the east bed, no offset', provenance: prov('tape-measure', 0.1, { by: 'estimator (synthetic)' }), disposition: 'retain', alternate_remove: { reason: 'cracked pad sits inside the planting bed; client may prefer it gone', add_planting: true } } });
  put('existing', { id: 'ex-tree-1', type: 'existing-tree', tier: 'good', geometry: { kind: 'point', x: tree1.x, y: tree1.y }, props: { label: 'existing tree', species: '[CONFIRM: deciduous, elm or cottonwood likely]', trunk_in: tree1.trunk_in, canopy_r_ft: tree1.canopy_r, grade: 'B', evidence: ['P03-a'], ownership: '[CONFIRM: may straddle the west property line]', protect_r_ft: tree1.trunk_in * 1, provenance: prov('client-photo-scaled', 1, { by: 'client (synthetic)' }), disposition: 'retain' } });
  put('existing', { id: 'ex-tree-2', type: 'existing-tree', tier: 'good', geometry: { kind: 'point', x: tree2.x, y: tree2.y }, props: { label: 'dead tree', species: '[CONFIRM]', trunk_in: tree2.trunk_in, canopy_r_ft: tree2.canopy_r, grade: 'D', evidence: ['P03-b'], ownership: 'client', protect_r_ft: 0, provenance: prov('client-photo-scaled', 1, { by: 'client (synthetic)' }), disposition: 'remove-required', reason: 'grade D (dead), hazard on the slope' } });
  put('existing', { id: 'ex-fence', type: 'existing-fence', tier: 'good', geometry: { kind: 'polyline', points: fenceLine }, props: { label: 'existing fence', grade: 'B', evidence: ['P06-a'], condition: 'wood privacy west and south, chain link east (synthetic)', provenance: prov('naip-trace', 2), disposition: 'retain' } });
  put('existing', { id: 'ex-fence-panel', type: 'fence-panel-temp', tier: 'good', geometry: { kind: 'line', points: [[fencePanel.x1, fencePanel.y], [fencePanel.x2, fencePanel.y]] }, props: { label: 'temporary panel removal for machine access', panels: 1, reason: 'south gate is 3 ft wide; machine access needs one 8 ft panel out and re-hung', provenance: prov('tape-measure', 0.1), disposition: 'temporary' } });

  // ---------- hardscape ----------
  put('hardscape', { id: 'hs-patio', type: 'flagstone-area', catalog_id: 'MAT-FLG-001', tier: 'good', geometry: { kind: 'polygon', points: patio }, props: { detail: 'flagstone_patio', label: 'flagstone patio', stone_coverage: 1 }, rules: R(['DR-HRD-01', 'DR-HRD-02', 'DR-ZON-01']) });
  put('hardscape', { id: 'hs-path', type: 'flagstone-area', catalog_id: 'MAT-FLG-001', tier: 'better', geometry: { kind: 'polygon', points: pathPoly }, props: { detail: 'stepping_path', label: 'stepping path', stone_coverage: 0.7 }, rules: R(['DR-CIR-01', 'DR-CIR-02']) });
  const edgeOf = (id, pts, tier) => put('hardscape', { id, type: 'edging', catalog_id: 'MAT-EDG-001', tier, geometry: { kind: 'polyline', points: pts }, props: { label: 'steel edging' }, rules: R(['DR-HRD-02']) });
  edgeOf('hs-edge-lawn', [[15, 19], [21, 27], [32, 28], [34.5, 31], [33, 36], [31.5, 40], [26, 43]], 'good');
  edgeOf('hs-edge-A', [[50.2, 10], [50.2, 21.5], [49, 27.8], ...aEast.filter((p) => p[1] >= 29.5)], 'good');
  edgeOf('hs-edge-B', [[8, 10], [9, 18], [8, 26], [7.5, 34], [8, 42]], 'good');
  edgeOf('hs-edge-D', [[34.5, 31], ...dWest.filter((p) => p[1] >= 29)], 'better');

  // ---------- retaining / terrace ----------
  put('retaining', { id: 'rt-terrace', type: 'terrace-line', catalog_id: 'MAT-BLD-001', tier: 'better', geometry: { kind: 'polyline', points: terraceLine }, props: { label: 'boulder terrace', max_height_ft: 2.5 }, rules: R(['DR-WAL-01', 'DR-WAL-02', 'DR-GRD-02']) });
  const sizes = [2.5, 3, 2, 2.5, 3, 2.5, 2, 3, 2.5, 2];
  const len = polylineLength(terraceLine); const n = 9;
  for (let i = 0; i < n; i++) {
    const s = 1 + (i * (len - 2)) / (n - 1); const { p, d } = pointAlong(terraceLine, s); const off = i % 2 ? 0.45 : -0.45; const size = sizes[i];
    put('retaining', { id: `rt-boulder-${String(i + 1).padStart(2, '0')}`, type: 'boulder', catalog_id: 'MAT-BLD-001', tier: 'better', geometry: { kind: 'point', x: round(p[0] - d[1] * off, 2), y: round(p[1] + d[0] * off, 2) }, props: { size_ft: size, tons: round(0.35 * (size / 2.5) ** 3, 2) }, rules: R(['DR-WAL-02']) });
  }

  // ---------- turf ----------
  put('turf', { id: 'tf-lawn', type: 'lawn', catalog_id: 'MAT-SOD-001', tier: 'good', geometry: { kind: 'polygon', points: lawn }, props: { label: 'Kentucky bluegrass lawn', topsoil_in: 3 }, rules: R(['DR-TRF-01']) });

  // ---------- planting beds ----------
  const bed = (id, label, pts, tier, mulch, sun, water) => put('planting', { id, type: 'bed', catalog_id: mulch === 'rock' ? 'MAT-RCK-001' : 'MAT-MLC-001', tier, geometry: { kind: 'polygon', points: pts }, props: { label, mulch, sun, water_zone: water }, rules: R(['DR-PLN-01', 'DR-PLN-02', 'DR-PLN-04']) });
  bed('bed-A', 'East border bed', bedA, 'good', 'bark', 'full', 'drip'); bed('bed-B', 'West border bed', bedB, 'good', 'bark', 'full-part', 'drip');
  bed('bed-C', 'Slope rock bed', bedC, 'better', 'rock', 'full', 'drip'); bed('bed-D', 'Path-side bed', bedD, 'better', 'bark', 'full', 'drip');

  // ---------- plant placement ----------
  const placed = [];
  const spread = (id) => Number(kb.plants.get(id).mature_spread_ft);
  const inHard = (p) => pointInPolygon(p, patio) || pointInPolygon(p, pathPoly);
  const inExisting = (p) => (pointInPolygon(p, slab2) || distToPolygonEdge(p, slab2) < 1) || Math.hypot(p[0] - tree1.x, p[1] - tree1.y) < 2.5;
  const okAt = (poly, id, p) => pointInPolygon(p, poly) && distToPolygonEdge(p, poly) >= 0.4 && !inHard(p) && !inExisting(p) && placed.every((q) => Math.hypot(q.x - p[0], q.y - p[1]) >= 0.55 * Math.min(spread(id), spread(q.catalog_id)) + 0.25);
  const place = (layer, bedId, plantId, tier, pts) => {
    for (const p of pts) {
      if (!okAt(polys[bedId], plantId, p)) throw new Error(`placement failed: ${plantId} at ${p} in bed ${bedId}`);
      const o = put(layer, { id: nid('pl'), type: 'plant', catalog_id: plantId, tier, geometry: { kind: 'point', x: p[0], y: p[1] }, props: { bed: bedId, spread_ft: spread(plantId) }, rules: R(['DR-PLN-01', 'DR-PLN-03']) }); placed.push({ x: p[0], y: p[1], catalog_id: plantId, id: o.id });
    }
  };
  // drift: n plants spiralled around a center; throws if the bed cannot hold them
  const drift = (layer, bedId, plantId, tier, cx, cy, n) => {
    const got = []; const sp = Math.max(1.2, 0.8 * spread(plantId));
    for (let ring = 0; got.length < n && ring < 40; ring++) {
      const r = ring === 0 ? 0 : sp * Math.ceil(ring / 3) * 0.75; const a = ring * 2.399963;
      const p = [round(cx + r * Math.cos(a), 1), round(cy + r * Math.sin(a), 1)];
      if (okAt(polys[bedId], plantId, p) && !got.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < sp * 0.85)) got.push(p);
    }
    if (got.length < n) throw new Error(`drift failed: ${plantId} ${got.length}/${n} near (${cx},${cy}) in ${bedId}`);
    place(layer, bedId, plantId, tier, got);
  };
  // trees and shrubs
  place('trees-shrubs', 'B', 'PLT-TRE-001', 'good', [[3.4, 29]]);            // blue spruce (west windbreak)
  place('trees-shrubs', 'A', 'PLT-TRE-002', 'good', [[58, 27]]);             // crabapple
  place('trees-shrubs', 'A', 'PLT-TRE-004', 'better', [[60, 42]]);           // chokecherry
  place('trees-shrubs', 'B', 'PLT-SHR-002', 'good', [[3.5, 14]]); place('trees-shrubs', 'B', 'PLT-SHR-006', 'good', [[4, 21]]);
  place('trees-shrubs', 'B', 'PLT-SHR-004', 'good', [[4.2, 37]]); place('trees-shrubs', 'B', 'PLT-SHR-005', 'good', [[3.8, 43.5]]);
  place('trees-shrubs', 'A', 'PLT-SHR-002', 'good', [[61.5, 17]]); place('trees-shrubs', 'A', 'PLT-SHR-006', 'good', [[61.5, 34]]);
  place('trees-shrubs', 'A', 'PLT-SHR-007', 'good', [[53, 14], [53, 24]]); place('trees-shrubs', 'A', 'PLT-SHR-001', 'good', [[57, 13], [57, 21], [56.5, 35]]);
  place('trees-shrubs', 'C', 'PLT-SHR-005', 'better', [[16, 50], [30, 50]]); place('trees-shrubs', 'C', 'PLT-SHR-004', 'better', [[5, 50], [24, 50.5]]);
  place('trees-shrubs', 'D', 'PLT-SHR-003', 'better', [[41, 40], [44.5, 45]]); place('trees-shrubs', 'D', 'PLT-SHR-004', 'better', [[36.5, 43]]);
  // perennial and grass drifts
  drift('perennials', 'A', 'PLT-PER-001', 'good', 55.5, 17.5, 5); drift('perennials', 'A', 'PLT-PER-003', 'good', 58, 30.5, 5); drift('perennials', 'A', 'PLT-PER-002', 'good', 55, 30.5, 5);
  drift('perennials', 'A', 'PLT-PER-005', 'good', 60.5, 24, 5); drift('perennials', 'A', 'PLT-GRS-002', 'good', 62, 38, 3);
  drift('perennials', 'B', 'PLT-PER-005', 'good', 4.8, 17, 5); drift('perennials', 'B', 'PLT-PER-010', 'good', 4.8, 25, 5); drift('perennials', 'B', 'PLT-PER-006', 'good', 5, 32, 5); drift('perennials', 'B', 'PLT-PER-009', 'good', 5, 40, 5);
  drift('perennials', 'C', 'PLT-GRS-001', 'better', 10.5, 50, 3); drift('perennials', 'C', 'PLT-GRS-003', 'better', 20, 50.2, 3); drift('perennials', 'C', 'PLT-GRS-004', 'better', 34, 49.5, 3);
  drift('perennials', 'D', 'PLT-PER-007', 'better', 38.5, 36.5, 5); drift('perennials', 'D', 'PLT-PER-008', 'better', 36, 33, 5); drift('perennials', 'D', 'PLT-PER-003', 'better', 42.5, 41.5, 5); drift('perennials', 'D', 'PLT-PER-006', 'better', 46.5, 49, 5);
  drift('perennials', 'A', 'PLT-PER-004', 'best', 60.5, 44.5, 5); drift('perennials', 'A', 'PLT-PER-007', 'best', 59, 48.5, 5); drift('perennials', 'D', 'PLT-GRS-002', 'best', 37.5, 40.5, 3);

  // ---------- irrigation ----------
  const heads = [[11.5, 13], [12.5, 25], [14, 37], [26, 34], [21, 41]];
  heads.forEach((h, i) => put('irrigation', { id: `ir-head-${i + 1}`, type: 'sprinkler-head', catalog_id: 'MAT-IRR-001', tier: 'good', geometry: { kind: 'point', x: h[0], y: h[1] }, props: { zone: 'Z1 lawn rotors' }, rules: R(['DR-IRR-01', 'DR-IRR-02']) }));
  put('irrigation', { id: 'ir-backflow', type: 'backflow', catalog_id: 'MAT-IRR-007', tier: 'good', geometry: { kind: 'point', x: 51.5, y: 10.8 }, props: { note: '[CONFIRM: Casper backflow requirement and device type]' }, rules: R(['DR-IRR-03']) });
  put('irrigation', { id: 'ir-controller', type: 'controller', catalog_id: 'MAT-IRR-005', tier: 'good', geometry: { kind: 'point', x: 53.5, y: 10.8 }, props: { zones: 3 } });
  [['ir-valve-1', 'good', 'Z1 lawn', 51.5, 12.4], ['ir-valve-2', 'good', 'Z2 beds A+B drip', 53, 12.4], ['ir-valve-3', 'better', 'Z3 beds C+D drip', 54.5, 12.4]].forEach(([id, tier, z, x, y]) => put('irrigation', { id, type: 'valve', catalog_id: 'MAT-IRR-004', tier, geometry: { kind: 'point', x, y }, props: { zone: z }, rules: R(['DR-IRR-01']) }));
  const pipe = (id, tier, z, pts) => put('irrigation', { id, type: 'pipe-route', catalog_id: 'MAT-IRR-002', tier, geometry: { kind: 'polyline', points: pts }, props: { zone: z, note: 'routes around the patio; sleeve under patio not assumed' }, rules: R(['DR-IRR-02']) });
  pipe('ir-pipe-1a', 'good', 'Z1', [[51.5, 12.4], [50.4, 29], [44, 30.4], [36, 30.2], [30, 30.2], [26, 34]]); pipe('ir-pipe-1b', 'good', 'Z1', [[26, 34], [21, 41]]); pipe('ir-pipe-1c', 'good', 'Z1', [[26, 34], [14, 37]]); pipe('ir-pipe-1d', 'good', 'Z1', [[14, 37], [12.5, 25]]); pipe('ir-pipe-1e', 'good', 'Z1', [[12.5, 25], [11.5, 13]]);
  pipe('ir-pipe-2a', 'good', 'Z2', [[53, 12.4], [57, 12], [60, 24], [60, 40]]); pipe('ir-pipe-2b', 'good', 'Z2', [[53, 12.4], [50.4, 29.6], [44, 30.8], [36, 30.6], [23, 30.6], [9.5, 30.4], [4, 30]]);
  pipe('ir-pipe-3a', 'better', 'Z3', [[54.5, 12.4], [52, 30], [48.5, 36.5], [45, 42], [40, 47], [30, 50.6], [20, 50.8], [10, 50.5]]);
  [['A', bedA, 'good'], ['B', bedB, 'good'], ['C', bedC, 'better'], ['D', bedD, 'better']].forEach(([b, pts, tier]) => put('irrigation', { id: `ir-drip-${b}`, type: 'drip-zone', tier, geometry: { kind: 'polygon', points: pts }, props: { bed: b, bed_points: pts, row_spacing_ft: 2, note: 'drip line rows 2 ft apart; one emitter per plant (counted with the plants)' }, rules: R(['DR-IRR-01', 'DR-IRR-04']) }));

  // ---------- lighting ----------
  put('lighting', { id: 'lt-xfmr', type: 'transformer', catalog_id: 'MAT-LGT-003', tier: 'better', geometry: { kind: 'point', x: 40, y: 10.4 }, props: { watts: 300, note: 'on house wall' }, rules: R(['DR-LGT-01']) });
  let k = 0; for (const s of [4, 12, 20, 28]) { const { p, d } = pointAlong(pathCL, s); const sgn = k % 2 ? -1 : 1; k++; put('lighting', { id: nid('lt-path'), type: 'light-path', catalog_id: 'MAT-LGT-001', tier: 'better', geometry: { kind: 'point', x: round(p[0] - d[1] * 2.3 * sgn, 2), y: round(p[1] + d[0] * 2.3 * sgn, 2) }, props: { watts: 3 }, rules: R(['DR-LGT-01']) }); }
  [[33.5, 29.4], [47.5, 29.2]].forEach(([x, y]) => put('lighting', { id: nid('lt-path'), type: 'light-path', catalog_id: 'MAT-LGT-001', tier: 'better', geometry: { kind: 'point', x, y }, props: { watts: 3 }, rules: R(['DR-LGT-01']) }));
  [[5.5, 29, 'spruce'], [56, 28.6, 'crabapple'], [58.2, 43.2, 'chokecherry']].forEach(([x, y, t]) => put('lighting', { id: nid('lt-up'), type: 'light-up', catalog_id: 'MAT-LGT-002', tier: 'best', geometry: { kind: 'point', x, y }, props: { watts: 5, target: t }, rules: R(['DR-LGT-01']) }));
  put('lighting', { id: 'lt-cable-main', type: 'cable-route', catalog_id: 'MAT-LGT-004', tier: 'better', geometry: { kind: 'polyline', points: [[40, 10.4], [49.8, 10.8], [49.7, 28.4], [43, 30.3], [40.5, 31.5], [44.5, 36], [49.5, 42.5], [54.5, 48.5]] }, props: {}, rules: R(['DR-LGT-01']) });
  put('lighting', { id: 'lt-cable-up', type: 'cable-route', catalog_id: 'MAT-LGT-004', tier: 'best', geometry: { kind: 'polyline', points: [[49.7, 28.4], [56, 28.6], [49.7, 28.4], [54.5, 48.5], [58.2, 43.2]] }, props: { note: 'spurs to crabapple and chokecherry uplights' }, rules: R(['DR-LGT-01']) });
  put('lighting', { id: 'lt-cable-west', type: 'cable-route', catalog_id: 'MAT-LGT-004', tier: 'best', geometry: { kind: 'polyline', points: [[40, 10.4], [14, 10.7], [8, 12], [5.5, 29]] }, props: { note: 'spur to spruce uplight' }, rules: R(['DR-LGT-01']) });

  // ---------- feature + structure ----------
  put('water-fire', { id: 'wf-firepit', type: 'fire-pit', catalog_id: 'MAT-FIR-001', tier: 'best', geometry: { kind: 'circle', cx: firePit.cx, cy: firePit.cy, r: firePit.r, clear_r: firePit.clear_r }, props: { label: 'fire pit', fuel: 'wood (assumed)', note: '[CONFIRM: Casper fire code and burn restrictions]' }, rules: R(['DR-FIR-01', 'DR-FIR-02']) });
  put('structures', { id: 'st-pergola', type: 'pergola', catalog_id: 'MAT-PRG-001', tier: 'best', geometry: { kind: 'rect', ...pergolaRect }, props: { label: 'cedar pergola 12 x 12', footings: 6, note: '[CONFIRM: permit, frost depth, wind and snow load]' }, rules: R(['DR-STR-01', 'DR-STR-02']) });
  // furniture (drawing only, zero cost)
  put('structures', { id: 'fx-table', type: 'furniture', tier: 'best', geometry: { kind: 'rect', x1: 22, y1: 15, x2: 28, y2: 19 }, props: { label: 'dining table' } });
  put('structures', { id: 'fx-seat-1', type: 'furniture', tier: 'best', geometry: { kind: 'rect', x1: 40, y1: 25.2, x2: 41.4, y2: 26.4 }, props: { label: 'chair' } });
  put('structures', { id: 'fx-seat-2', type: 'furniture', tier: 'best', geometry: { kind: 'rect', x1: 45, y1: 25.2, x2: 46.4, y2: 26.4 }, props: { label: 'chair' } });

  return { objects, layers: L, polys, placed };
}
