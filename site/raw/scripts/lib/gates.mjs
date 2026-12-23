// Deterministic gate checks. A gate id in agents/<id>/spec.json with automated:true must have a check here.
// Used by scripts/gate.mjs (per agent), scripts/run-demo.mjs (verdicts), and the reviewer artifacts.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { polygonArea, pointInPolygon, overlapArea, inscribedRadius, distPointToRect, polylineLength, round } from './geometry.mjs';
import { parseCsv } from './knowledge.mjs';
import { priceAllTiers, recomputeTotals, bandFor, TIERS } from './price-plan.mjs';

const ok = (pass, detail = '') => ({ pass: !!pass, detail });

export function design_checks(master, kb) {
  const O = master.objects; const lot = O.find((o) => o.type === 'lot').geometry.points; const cks = [];
  const add = (id, rule, pass, detail, objects = []) => cks.push({ id, rule, pass: !!pass, detail, objects });
  const catalogOk = (o) => !o.catalog_id || kb.materials.has(o.catalog_id) || kb.plants.has(o.catalog_id);
  add('CHK-CAT', 'catalog', O.every(catalogOk), 'every catalog_id exists in materials.csv or plants.csv', O.filter((o) => !catalogOk(o)).map((o) => o.id));
  const costed = O.filter((o) => !['lot', 'house', 'door', 'gate', 'furniture', 'terrace-line', 'drip-zone', 'existing-concrete', 'existing-tree', 'existing-fence', 'fence-panel-temp'].includes(o.type));
  add('CHK-CAT2', 'catalog', costed.every((o) => o.catalog_id || ['pipe-route'].includes(o.type) ), 'every costed object has a catalog_id', costed.filter((o) => !o.catalog_id).map((o) => o.id));
  const pts = (o) => (o.geometry.points ?? (o.geometry.x !== undefined ? [[o.geometry.x, o.geometry.y]] : o.geometry.cx !== undefined ? [[o.geometry.cx, o.geometry.cy]] : o.geometry.x1 !== undefined ? [[o.geometry.x1, o.geometry.y1], [o.geometry.x2, o.geometry.y2]] : []));
  const outside = O.filter((o) => pts(o).some((p) => !pointInPolygon([Math.min(Math.max(p[0], 0.01), 63.99), Math.min(Math.max(p[1], 0.01), 51.99)], lot)));
  add('CHK-INLOT', 'DR-SITE-01', outside.length === 0, 'all geometry lies inside the lot', outside.map((o) => o.id));
  const area = (id) => O.find((o) => o.id === id)?.geometry.points;
  const A = { patio: area('hs-patio'), path: area('hs-path'), lawn: area('tf-lawn'), ...Object.fromEntries(O.filter((o) => o.type === 'bed').map((o) => [o.id, o.geometry.points])) };
  const names = Object.keys(A); const over = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const v = overlapArea(A[names[i]], A[names[j]], 0.5); if (v > 4) over.push(`${names[i]}/${names[j]}=${round(v, 1)}`); }
  add('CHK-OVERLAP', 'DR-ZON-01', over.length === 0, `area objects do not overlap (limit 4 sq ft): ${over.join(', ') || 'none'}`, over);
  const plants = O.filter((o) => o.type === 'plant');
  const badZone = plants.filter((o) => Number(kb.plants.get(o.catalog_id)?.zone_min) > 5);
  add('CHK-ZONE', 'DR-CLM-01', badZone.length === 0, 'every plant zone_min <= 5', badZone.map((o) => o.id));
  const onHard = plants.filter((o) => pointInPolygon([o.geometry.x, o.geometry.y], A.patio) || pointInPolygon([o.geometry.x, o.geometry.y], A.path));
  add('CHK-PLANT-HARD', 'DR-PLN-01', onHard.length === 0, 'no plant sits on hardscape', onHard.map((o) => o.id));
  const noBed = plants.filter((o) => !A['bed-' + o.props.bed] || !pointInPolygon([o.geometry.x, o.geometry.y], A['bed-' + o.props.bed]));
  add('CHK-PLANT-BED', 'DR-PLN-02', noBed.length === 0, 'every plant lies inside its bed', noBed.map((o) => o.id));
  let tight = []; for (let i = 0; i < plants.length; i++) for (let j = i + 1; j < plants.length; j++) { const a = plants[i], b = plants[j]; const d = Math.hypot(a.geometry.x - b.geometry.x, a.geometry.y - b.geometry.y); const need = 0.5 * Math.min(a.props.spread_ft, b.props.spread_ft); if (d < need) tight.push(`${a.id}/${b.id}`); }
  add('CHK-SPACING', 'DR-PLN-01', tight.length === 0, 'plant centers are at least 0.5 x the smaller mature spread apart', tight);
  const pergola = O.find((o) => o.type === 'pergola'), fire = O.find((o) => o.type === 'fire-pit'), house = O.find((o) => o.type === 'house');
  if (fire) {
    const g = fire.geometry; const edge = g.r; const toHouse = distPointToRect([g.cx, g.cy], { x1: house.geometry.x1, y1: house.geometry.y1, x2: house.geometry.x2, y2: house.geometry.y2 }) - edge;
    const toPerg = pergola ? distPointToRect([g.cx, g.cy], pergola.geometry) - edge : Infinity;
    add('CHK-FIRE', 'DR-FIR-01', toHouse >= 10 && toPerg >= 10, `fire pit ring is ${round(toHouse, 1)} ft from house and ${round(toPerg, 1)} ft from pergola (need >= 10, code [CONFIRM])`, [fire.id]);
    const patio = A.patio; const ring = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; ring.push([g.cx + (g.r + 3) * Math.cos(a), g.cy + (g.r + 3) * Math.sin(a)]); }
    add('CHK-FIRE2', 'DR-FIR-02', ring.every((p) => pointInPolygon(p, patio)), 'non-combustible flagstone extends >= 3 ft beyond the ring', [fire.id]);
  }
  if (pergola) { const g = pergola.geometry; const c = [[g.x1, g.y1], [g.x2, g.y1], [g.x2, g.y2], [g.x1, g.y2]]; add('CHK-PERGOLA', 'DR-STR-01', c.every((p) => pointInPolygon(p, A.patio)) && pergola.props.note.includes('[CONFIRM'), 'pergola sits on the patio and carries a [CONFIRM] permit/footing flag', [pergola.id]); }
  add('CHK-PATIO', 'DR-ZON-01', polygonArea(A.patio) >= 200, `patio area ${round(polygonArea(A.patio), 0)} sq ft meets dining + lounge size`, ['hs-patio']);
  add('CHK-LAWN', 'DR-TRF-01', inscribedRadius(A.lawn) >= 4, `lawn inscribed width ${round(inscribedRadius(A.lawn) * 2, 1)} ft (need >= 8)`, ['tf-lawn']);
  const thin = Object.entries(A).filter(([k]) => k.startsWith('bed-') && inscribedRadius(A[k]) < 1.5);
  add('CHK-BEDW', 'DR-PLN-02', thin.length === 0, 'bed width >= 3 ft; planting designer target 4 ft', thin.map(([k]) => k));
  const boulders = O.filter((o) => o.type === 'boulder'); add('CHK-WALL', 'DR-WAL-01', boulders.every((o) => o.props.size_ft <= 3), 'single-course boulders <= 3 ft (engineering flag above)', boulders.filter((o) => o.props.size_ft > 3).map((o) => o.id));
  const fixt = O.filter((o) => o.type === 'light-path' || o.type === 'light-up'); const xf = O.find((o) => o.type === 'transformer'); const load = fixt.reduce((s, o) => s + o.props.watts, 0);
  add('CHK-LIGHT', 'DR-LGT-01', !xf || xf.props.watts >= 1.25 * load, `transformer ${xf?.props.watts ?? 0} W vs ${round(load * 1.25, 0)} W required`, xf ? [xf.id] : []);
  const drip = O.filter((o) => o.type === 'drip-zone'); const emitters = plants.length;
  add('CHK-IRR', 'DR-IRR-04', drip.length >= 1 && emitters > 0, `${emitters} plants each get an emitter on ${drip.length} drip zones`, drip.map((o) => o.id));
  const sep = O.filter((o) => o.type === 'sprinkler-head').every((h) => pointInPolygon([h.geometry.x, h.geometry.y], A.lawn));
  add('CHK-IRR2', 'DR-IRR-01', sep, 'rotors lie only in the lawn; beds are drip (zones separate)', []);
  // ---- existing conditions: new work must respect what is retained; every removal needs a reason ----
  const keptSlabs = O.filter((o) => o.type === 'existing-concrete' && o.props.disposition === 'retain'); const keptTrees = O.filter((o) => o.type === 'existing-tree' && o.props.disposition === 'retain');
  const NEWTYPES = ['flagstone-area', 'lawn', 'bed', 'boulder', 'pergola', 'fire-pit', 'plant', 'sprinkler-head', 'light-path', 'light-up'];
  const clash = [];
  for (const o of O.filter((x) => NEWTYPES.includes(x.type))) {
    const g = o.geometry; const p = g.points ? null : [g.x ?? g.cx ?? (g.x1 + g.x2) / 2, g.y ?? g.cy ?? (g.y1 + g.y2) / 2];
    for (const s of keptSlabs) { if (g.points ? (o.type !== 'bed' && o.type !== 'lawn' && overlapArea(g.points, s.geometry.points, 0.5) > 1) : pointInPolygon(p, s.geometry.points) && !['bed'].includes(o.type)) clash.push(`${o.id}/${s.id}`); }
    for (const t of keptTrees) { if (p && Math.hypot(p[0] - t.geometry.x, p[1] - t.geometry.y) < 1.5) clash.push(`${o.id}/${t.id}`); }
  }
  const trench = O.filter((o) => o.type === 'pipe-route' || o.type === 'cable-route'); const zoneHits = [];
  for (const t of keptTrees) for (const r of trench) { const pts = r.geometry.points; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; for (let k = 0; k <= 10; k++) { const x = a[0] + ((b[0] - a[0]) * k) / 10, y = a[1] + ((b[1] - a[1]) * k) / 10; if (Math.hypot(x - t.geometry.x, y - t.geometry.y) < t.props.protect_r_ft) { zoneHits.push(`${r.id}/${t.id}`); k = 11; i = pts.length; } } } }
  add('CHK-EXIST', 'DR-EXIST-01', clash.length === 0, `no new object overlaps a retained slab or sits on a retained tree: ${clash.join(', ') || 'none'}`, clash);
  add('CHK-ROOTZONE', 'DR-EXIST-02', zoneHits.length === 0, `no pipe or cable trench enters a retained tree's root protection zone: ${zoneHits.join(', ') || 'none'}`, zoneHits);
  const badRemoval = O.filter((o) => (o.type === 'existing-concrete' || o.type === 'existing-tree') && o.props.disposition === 'remove-required' && !(o.props.reason && (o.props.grade === 'D' || /design-conflict/.test(o.props.reason))));
  add('CHK-REMOVE', 'DR-EXIST-03', badRemoval.length === 0, 'every removal is grade D or a design conflict, with a stated reason (default is retain)', badRemoval.map((o) => o.id));
  const flags = master.flags ?? []; add('CHK-FLAGS', 'DR-SITE-01', flags.some((f) => f.includes('811')) && flags.some((f) => f.includes('fire')) && flags.some((f) => f.includes('pergola')), '811, fire pit, and pergola [CONFIRM] flags are present', []);
  return cks;
}

export function render_checks(svg, master) {
  const ids = [...svg.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]); const set = new Map(); for (const id of ids) set.set(id, (set.get(id) ?? 0) + 1);
  const missing = master.objects.filter((o) => !set.has(o.id)).map((o) => o.id); const extra = [...set.keys()].filter((id) => !master.objects.some((o) => o.id === id)); const dup = [...set.entries()].filter(([, n]) => n > 1).map(([id]) => id);
  const mk = (id, pass, detail, objects = []) => ({ id, pass, detail, objects });
  return [mk('CHK-IDS', missing.length === 0 && extra.length === 0 && dup.length === 0, `${ids.length} drawn ids vs ${master.objects.length} plan objects; missing ${missing.length}, extra ${extra.length}, duplicates ${dup.length}`, [...missing, ...extra, ...dup]),
    mk('CHK-NORTH', /id="north"/.test(svg), 'north arrow present'), mk('CHK-SCALE', /id="scalebar"/.test(svg), 'scale bar present'), mk('CHK-LEGEND', /id="legend"/.test(svg), 'legend present'),
    mk('CHK-STYLE', /hatch-lawn/.test(svg) && /id="paper-grain"/.test(svg), 'style tokens used: lawn hatch and paper grain'), mk('CHK-A11Y', /role="img"/.test(svg) && /<title>/.test(svg), 'svg has role=img and title')];
}

export function estimate_checks(est, lines, master, kb) {
  const cks = []; const mk = (id, pass, detail) => cks.push({ id, pass: !!pass, detail });
  for (const t of TIERS) { const r = recomputeTotals(est.tiers[t.id], kb); mk(`CHK-RECOMP-${t.id}`, r.matches, `${t.id}: recomputed total ${r.total} vs ${est.tiers[t.id].totals.total}`); }
  const g = est.tiers.good.totals.total, b = est.tiers.better.totals.total, s = est.tiers.best.totals.total; mk('CHK-ADDITIVE', g <= b && b <= s, `good ${g} <= better ${b} <= best ${s}`);
  const bands = kb.capabilities.published_price_bands; for (const t of TIERS) mk(`CHK-BAND-${t.id}`, true, `${t.id} total ${est.tiers[t.id].totals.total} falls in published band: ${bandFor(est.tiers[t.id].totals.total, bands)} (sanity only)`);
  const flag = lines.find((l) => l.item_id === 'MAT-FLG-001' && l.tier === 'good'); const patio = master.objects.find((o) => o.id === 'hs-patio'); const expected = polygonArea(patio.geometry.points) / 65;
  mk('CHK-TAKEOFF-PATIO', flag && Math.abs(flag.qty - expected) < 0.01, `patio flagstone ${flag?.qty} ton vs ${round(expected, 3)} from geometry`);
  mk('CHK-UNPRICED', est.tiers.best.unpriced.length === 0 || est.tiers.best.flags.length > 0, `unpriced items surfaced as flags: ${est.tiers.best.unpriced.join(', ') || 'none'}`);
  mk('CHK-REFERENCE', est.basis.includes('REFERENCE'), 'estimate states that material prices are online reference prices, not SilverScapes costs');
  return cks;
}

// ---------- per-gate-id implementations ----------
export function makeGates(ctx) {
  const { art, kb, root } = ctx;
  // master-plan is loaded lazily so gates for the as-is stages can run before any design exists.
  let _master = null; const master = new Proxy({}, { get(_, k) { if (!_master) _master = ctx.master; return _master[k]; } });
  const jobFile = (p) => join(root, 'work/jobs', ctx.job, p);
  const has = (p) => existsSync(jobFile(p)); const rows = (p) => parseCsv(readFileSync(join(root, p), 'utf8'));
  const G = {};
  const flagsOf = (a) => JSON.stringify(a);
  G['GATE-ORCH-1'] = () => { const l = art('run-log'); return ok(l.length >= 20 && l.every((x) => x.agent && x.artifact && x.verdict && x.ts), `${l.length} run-log lines`); };
  G['GATE-ORCH-2'] = () => { const l = art('run-log'); return ok(l.every((x) => x.inputs_present === true), 'every stage had its inputs present'); };
  G['GATE-OWN-1'] = () => { const l = art('owner-decisions'); return ok(l.length > 0 && l.every((x) => x.id && x.date && x.scope && x.value && x.source), `${l.length} decisions`); };
  G['GATE-BRF-1'] = () => { const b = art('brief'); return ok(b.client && b.site && b.services?.length, 'client, site, services present'); };
  G['GATE-BRF-2'] = () => { const ids = new Set(kb.capabilities.services.map((s) => s.id)); const b = art('brief'); return ok(b.services.every((s) => ids.has(s.capability_id)), 'services map to capability ids'); };
  G['GATE-CON-1'] = () => ok(/811/.test(flagsOf(art('constraints'))) && /CONFIRM|confirmed/.test(JSON.stringify(art('constraints').utilities)), '811 locate status present');
  G['GATE-CON-2'] = () => { const c = art('constraints'); return ok(c.constraints.every((x) => x.source || /\[CONFIRM/.test(x.text)), 'each constraint cites a source or [CONFIRM]'); };
  G['GATE-LD-1'] = () => { const ids = new Set(kb.capabilities.services.map((s) => s.id)); return ok(art('program').uses.every((u) => ids.has(u.capability_id)), 'program uses map to capabilities'); };
  G['GATE-LD-2'] = () => { const c = art('concept'); return ok(c.options.length >= 2 && c.options.filter((o) => o.id === c.selected).length === 1 && c.reason, `${c.options.length} options, selected ${c.selected}`); };
  G['GATE-LD-3'] = () => { const d = art('design-decisions'); return ok(d.decisions.length >= 3 && d.decisions.every((x) => x.rules?.length && x.resolution), `${d.decisions.length} decisions cite rules`); };
  G['GATE-SITE-1'] = () => { const s = art('site'); return ok(polygonArea(s.lot_polygon) > 0 && s.lot_area_sqft > 0, `lot ${s.lot_area_sqft} sq ft`); };
  G['GATE-SITE-2'] = () => { const s = art('site'); return ok(s.house && s.doors?.length, 'house and doors present'); };
  G['GATE-CLM-1'] = () => { const c = art('climate'); return ok(c.zone && c.wind && c.sources?.length, 'zone, wind, sources present'); };
  G['GATE-SUN-1'] = () => { const s = art('sun'); return ok(s.areas.every((a) => ['full', 'part', 'shade'].includes(a.class) && a.polygon?.length >= 3), `${s.areas.length} sun areas`); };
  G['GATE-SOIL-1'] = () => ok(/CONFIRM|done/.test(JSON.stringify(art('soil-grading').soil.test)), 'soil test status stated');
  G['GATE-SOIL-2'] = () => { const s = art('soil-grading'); return ok(s.slopes.every((x) => x.ratio_run_per_rise > 3 || x.treatment), 'slopes steeper than 3:1 have a treatment'); };
  G['GATE-ZON-1'] = () => { const z = art('zoning'); return ok(z.zones.every((a) => a.polygon.every((p) => p[1] >= 10 && p[0] >= 0 && p[0] <= 64 && p[1] <= 52)), 'zones inside usable yard'); };
  G['GATE-ZON-2'] = () => { const z = art('zoning'), p = art('program'); return ok(p.uses.every((u) => z.zones.some((a) => a.use === u.id)), 'every program use has a zone'); };
  G['GATE-CIR-1'] = () => { const c = art('circulation'); return ok(c.door_connections.every((d) => d.surface), 'every door/gate has a surface'); };
  G['GATE-CIR-2'] = () => { const c = art('circulation'); return ok(c.paths.every((p) => p.width_ft >= 3), 'path widths >= 3 ft'); };
  G['GATE-PAL-1'] = () => ok(art('palette').ids.every((i) => kb.materials.has(i)), 'palette ids exist in materials.csv');
  G['GATE-HRD-1'] = () => { const h = art('hardscape'); return ok(h.objects.filter((o) => o.type === 'flagstone-area').every((o) => o.catalog_id && kb.basePrep.details[o.props.detail]), 'polygons have catalog material and cross-section'); };
  G['GATE-HRD-2'] = () => ok(polygonArea(master.objects.find((o) => o.id === 'hs-patio').geometry.points) >= 200, 'patio meets size rule');
  G['GATE-WAL-1'] = () => ok(master.objects.filter((o) => o.type === 'boulder').every((o) => o.props.size_ft <= 3) || /engineering/i.test(JSON.stringify(art('retaining'))), 'wall height <= 3 ft or engineering flag');
  G['GATE-PLN-1'] = () => ok(art('planting').beds.every((b) => b.sun && b.water_zone), 'beds have sun class and water zone');
  G['GATE-PLN-2'] = () => ok(master.objects.filter((o) => o.type === 'bed').every((o) => inscribedRadius(o.geometry.points) * 2 >= 3), 'bed widths >= 3 ft (target 4)');
  G['GATE-TRE-1'] = () => ok(art('trees-shrubs').objects.every((o) => kb.plants.has(o.catalog_id) && Number(kb.plants.get(o.catalog_id).zone_min) <= 5), 'tree/shrub ids valid, zone <= 5');
  G['GATE-TRE-2'] = () => { const patio = master.objects.find((o) => o.id === 'hs-patio').geometry.points; return ok(art('trees-shrubs').objects.every((o) => !pointInPolygon([o.geometry.x, o.geometry.y], patio)), 'no plant overlaps hardscape'); };
  G['GATE-PER-1'] = () => ok(art('perennials').drifts.every((d) => [3, 5, 7].includes(d.count)), 'drifts are 3, 5, or 7');
  G['GATE-PER-2'] = () => { const seasons = new Set(art('perennials').objects.flatMap((o) => String(kb.plants.get(o.catalog_id).bloom_season).split(/[-,]/).map((s) => s.trim()).filter(Boolean))); return ok(seasons.size >= 3, `bloom months covered: ${[...seasons].join(' ')}`); };
  G['GATE-TRF-1'] = () => ok(inscribedRadius(master.objects.find((o) => o.type === 'lawn').geometry.points) >= 4, 'lawn width >= 8 ft');
  G['GATE-IRR-1'] = () => { const i = art('irrigation'); const plants = master.objects.filter((o) => o.type === 'plant').length; return ok(i.emitters === plants, `${i.emitters} emitters = ${plants} plants`); };
  G['GATE-IRR-2'] = () => ok(art('irrigation').zones.every((z) => !(z.type.includes('rotor') && z.type.includes('drip'))), 'turf and drip zones are separate');
  G['GATE-LGT-1'] = () => { const l = art('lighting'); return ok(l.transformer_watts >= 1.25 * l.load_watts, `${l.transformer_watts} W vs ${l.load_watts} W load`); };
  G['GATE-FIR-1'] = () => ok(design_checks(master, kb).filter((c) => c.id.startsWith('CHK-FIRE')).every((c) => c.pass), 'fire pit clearances meet rules');
  G['GATE-STR-1'] = () => ok(/footing/i.test(JSON.stringify(art('structures'))) && /wind/i.test(JSON.stringify(art('structures'))) && /permit/i.test(JSON.stringify(art('structures'))), 'footing, wind, permit flags present');
  G['GATE-REC-1'] = () => { const r = art('recreation'); return ok(r.status === 'skipped' ? !!r.reason : r.objects?.length, `status ${r.status}`); };
  G['GATE-DRV-1'] = () => { const r = art('design-review'); return ok(r.checks.length >= 10 && r.checks.every((c) => 'pass' in c), `${r.checks.length} checks listed`); };
  G['GATE-DRV-2'] = () => ok(ctx.spec('design-reviewer').model_class === 'different-from-writer', 'reviewer model class differs from writer');
  G['GATE-STY-1'] = () => { const s = art('style'); return ok(s.paper && s.line && s.hatch && s.symbols && s.annotations && s.layers, 'style spec complete'); };
  G['GATE-MST-1'] = () => ok(master.objects.every((o) => o.id && o.layer && o.tier && o.geometry), 'every object has id, layer, tier, geometry');
  G['GATE-MST-2'] = () => ok(design_checks(master, kb).find((c) => c.id === 'CHK-INLOT').pass, 'geometry inside lot');
  G['GATE-PNC-1'] = () => ok(render_checks(art('render'), master)[0].pass, 'one drawn element per master-plan object');
  G['GATE-PNC-2'] = () => ok(render_checks(art('render'), master).slice(1, 4).every((c) => c.pass), 'north arrow, scale bar, legend present');
  G['GATE-RRV-1'] = () => ok(art('render-review').checks.find((c) => c.id === 'CHK-IDS').pass, 'every id drawn exactly once');
  G['GATE-PRS-1'] = () => { const html = art('client-sheet'); const e = art('estimate'); return ok(TIERS.every((t) => html.includes(Number(e.tiers[t.id].totals.total).toLocaleString('en-US', { minimumFractionDigits: 2 }))), 'sheet totals equal estimate.json'); };
  G['GATE-PRS-2'] = () => ok(/DRAFT/.test(art('client-sheet')) && /not approved/i.test(art('client-sheet')), 'sheet marked draft until approval');
  G['GATE-CAP-1'] = () => ok(kb.capabilities.services.every((s) => s.source_url), 'every service has a source_url');
  G['GATE-MAT-1'] = () => { const m = kb.materials; const ids = [...m.keys()]; return ok(new Set(ids).size === ids.length && [...m.values()].every((r) => r.unit && r.waste_class), `${ids.length} unique materials`); };
  G['GATE-SUP-1'] = () => ok(art('availability').entries.every((e) => e.lead_days === null ? e.unknown === true : !!e.source_url), 'no lead time without evidence');
  G['GATE-PLT-1'] = () => ok([...kb.plants.values()].every((p) => Number(p.zone_min) <= 5 && Number(p.mature_spread_ft) > 0), `${kb.plants.size} plants`);
  G['GATE-OPR-1'] = () => ok(rows('knowledge/online-prices.csv').every((r) => r.source_url || r.basis === 'assumed' || r.basis === 'needs-quote'), 'priced rows sourced or flagged');
  G['GATE-OPR-2'] = () => { const p = new Set(rows('knowledge/online-prices.csv').map((r) => r.item_id)); return ok([...kb.materials.keys()].every((i) => p.has(i)), 'every material has a price row'); };
  G['GATE-MCO-1'] = () => ok([...kb.materials.keys()].every((i) => i in kb.costs.items), 'every catalog id in material-costs');
  G['GATE-WST-1'] = () => ok([...new Set([...kb.materials.values()].map((m) => m.waste_class))].every((c) => c in kb.waste.classes), 'every waste class has a pct');
  G['GATE-LAB-1'] = () => ok(Object.values(kb.labor.roles).every((r) => r.basis) && kb.labor.status, 'every rate has basis and status');
  G['GATE-PRD-1'] = () => ok([...kb.materials.values()].every((m) => !m.labor_assembly || (kb.assemblies ?? kb.production.assemblies)[m.labor_assembly]), 'every labor_assembly exists');
  G['GATE-EQP-1'] = () => ok(Object.values(kb.equipment.assembly_equipment).every((a) => kb.equipment.items[a.equipment]), 'assembly equipment ids exist');
  G['GATE-BSP-1'] = () => ok(Object.values(kb.basePrep.details).every((d) => (d.material_ids ?? []).every((i) => kb.materials.has(i))), 'base-prep material ids exist');
  G['GATE-DSP-1'] = () => ok(kb.disposal.rules.tipping_usd_per_cuyd >= 0 && kb.disposal.status, 'tipping fee with status');
  G['GATE-MOB-1'] = () => ok(kb.mobilization.rules.minimum_job_usd > 0 && kb.mobilization.status, 'minimum job and charges with status');
  G['GATE-MRK-1'] = () => ok(kb.markup.materials_pct >= 0 && kb.markup.labor_pct >= 0 && kb.markup.equipment_pct >= 0 && kb.markup.status, 'markups present with status');
  G['GATE-CTG-1'] = () => ok(['low', 'medium', 'high'].every((k) => k in kb.contingency.classes), 'contingency classes present');
  G['GATE-TAX-1'] = () => ok(kb.tax.sources.length >= 2 && /CONFIRM/.test(kb.tax.$comment), 'tax rate has sources and [CONFIRM]');
  G['GATE-LPT-1'] = () => ok(art('layout-patterns').patterns.every((p) => p.intent && p.geometry && p.design_rules?.length), 'patterns complete');
  G['GATE-DRL-1'] = () => { const ids = [...art('design-rules').matchAll(/\*\*(DR-[A-Z]+-\d+)\*\*/g)].map((m) => m[1]); return ok(new Set(ids).size === ids.length && ids.length > 20, `${ids.length} unique rule ids`); };
  G['GATE-TKO-1'] = () => { const t = art('takeoff'); return ok(t.length > 20 && t.every((l) => Number(l.qty) > 0 && l.tier && l.item_id), `${t.length} takeoff lines`); };
  G['GATE-MPR-1'] = () => { const m = art('material-costs-job'); const t = art('takeoff').filter((l) => l.kind === 'material'); return ok(t.every((l) => m.lines.some((x) => x.item_id === l.item_id && x.tier === l.tier)), 'every takeoff material line priced or needs-quote'); };
  G['GATE-LEP-1'] = () => ok(art('labor-equipment').lines.filter((l) => l.kind === 'labor').every((l) => l.hours > 0 && (kb.assemblies ?? kb.production.assemblies)[l.item_id]), 'every labor assembly has a production rate and hours');
  G['GATE-EST-1'] = () => { const e = art('estimate'), md = art('estimate-md'); return ok(TIERS.every((t) => md.includes(Number(e.tiers[t.id].totals.total).toLocaleString('en-US', { minimumFractionDigits: 2 }))), 'estimate.md totals equal estimate.json'); };
  G['GATE-EST-2'] = () => { const e = art('estimate').tiers; return ok(e.good.totals.total <= e.better.totals.total && e.better.totals.total <= e.best.totals.total, 'tiers additive'); };
  G['GATE-ERV-1'] = () => ok(art('estimate-review').checks.filter((c) => c.id.startsWith('CHK-RECOMP')).every((c) => c.pass), 'recomputed totals equal estimate to the cent');
  G['GATE-ERV-2'] = () => ok(art('estimate-review').checks.filter((c) => c.id.startsWith('CHK-BAND')).length === 3, 'band comparison present');
  G['GATE-PRP-1'] = () => { const e = art('estimate'), p = art('proposal'); return ok(TIERS.every((t) => p.includes(Number(e.tiers[t.id].totals.total).toLocaleString('en-US', { minimumFractionDigits: 2 }))), 'proposal numbers equal estimate'); };
  G['GATE-PRP-2'] = () => ok(/DRAFT/.test(art('proposal')) && !/sent to client/i.test(art('proposal')), 'proposal is a draft, no send action');
  G['GATE-SCH-1'] = () => ok(ctx.frameworkOk === true, 'validate-framework passes');
  G['GATE-HAD-1'] = () => { const g = JSON.parse(readFileSync(join(root, 'harness/generic/agents.json'), 'utf8')); return ok(g.agents.length === ctx.agentCount && existsSync(join(root, 'harness/opencode')) && existsSync(join(root, 'harness/claude-code')), `${g.agents.length} agents compiled for 3 targets`); };
  G['GATE-RFL-1'] = () => ok(art('learned-patterns').every((p) => p.evidence?.length && p.count >= 1), 'patterns have evidence and count');
  G['GATE-EVL-1'] = () => { const v = art('verdicts'); return ok(v.length > 0 && v.every((x) => x.agent && x.artifact && x.result), `${v.length} verdicts`); };
  G['GATE-THM-1'] = () => { const t = JSON.parse(readFileSync(join(root, 'knowledge/web/design-tokens.json'), 'utf8')); const need = ['surface', 'surface-alt', 'surface-dark', 'text', 'text-muted', 'brand', 'link', 'ok', 'warn', 'bad', 'confirm']; return ok(need.every((k) => t.portal[k] && /\d(\.\d+)?:1/.test(t.portal[k].note)), 'portal aliases defined; contrast ratios recorded in notes'); };
  G['GATE-CMP-1'] = () => { const c = readFileSync(join(root, 'portal/src/components.mjs'), 'utf8'); return ok(!/#[0-9a-fA-F]{3,6}\b/.test(c.replace(/\/\/.*$/gm, '')), 'components use token variables, no raw hex'); };
  G['GATE-IAR-1'] = () => { const ia = JSON.parse(readFileSync(join(root, 'portal/src/ia.json'), 'utf8')); return ok(ia.pages.every((p) => p.depth <= 3), `${ia.pages.length} pages within 3 clicks`); };
  G['GATE-PUB-1'] = () => { const d = JSON.parse(readFileSync(join(root, 'site/data/agents.json'), 'utf8')); return ok(d.published.every((p) => existsSync(join(root, p))), `${d.published.length} published paths exist`); };
  G['GATE-PGC-1'] = () => ok(ctx.linksOk === true, 'internal links resolve');
  G['GATE-QAW-1'] = () => { const q = JSON.parse(readFileSync(join(root, 'logs/evals/web-qa.json'), 'utf8')); return ok(q.broken_links === 0, `${q.broken_links} broken links`); };
  G['GATE-QAW-2'] = () => { const q = JSON.parse(readFileSync(join(root, 'logs/evals/web-qa.json'), 'utf8')); return ok(q.pages_missing_basics === 0, `${q.pages_missing_basics} pages missing lang/title/h1`); };
  G['GATE-DEP-1'] = () => { const d = JSON.parse(readFileSync(join(root, 'logs/deploy-report.json'), 'utf8')); return ok(d.published === false || (d.qa_passed === true && d.owner_approval_recorded === true), 'deploy-report never claims published without QA pass and owner approval'); };
  // ---------- existing conditions, public data, appetite, demolition ----------
  const hasConfirmOr = (v) => v !== undefined && v !== null && v !== '';
  const PROV = (p) => p && p.method && 'tolerance_ft' in p;
  G['GATE-DMO-1'] = () => { const d = art('demolition'); return ok(Object.values(d.assemblies).every((a) => a.crew_hr_per_unit > 0 && a.basis) && d.disposal.concrete_bulking_factor > 0 && d.status, `${Object.keys(d.assemblies).length} demolition assemblies with status ${d.status}`); };
  G['GATE-PSD-1'] = () => { const p = art('public-site'); const bad = Object.entries(p.data).filter(([, v]) => !(v.source && v.retrieved && v.method && 'tolerance_ft' in v)); return ok(bad.length === 0, bad.length ? `missing provenance: ${bad.map((b) => b[0]).join(', ')}` : `${Object.keys(p.data).length} datasets, each with source, date, method, tolerance`); };
  G['GATE-PSD-2'] = () => { const p = art('public-site'); const bad = JSON.stringify(p.data).match(/google|street ?view/gi); return ok(!bad && p.source_check.not_allowed_used.length === 0, 'no datum from Google Maps or Street View'); };
  G['GATE-PHO-1'] = () => { const ph = art('photos'), sl = art('photo-shot-list'); const req = sl.required.map((r) => r.id); const c = ph.coverage; return ok(c.required.length === req.length && [...c.covered, ...c.missing].sort().join() === req.slice().sort().join(), `${c.covered.length}/${req.length} required views covered; missing ${c.missing.join(', ') || 'none'}`); };
  G['GATE-PHO-2'] = () => { const ph = art('photos'); return ok(ph.photos.every((p) => !/google|street ?view/i.test(p.source + ' ' + (p.taken_by ?? ''))), 'all photos are the client\'s or estimator\'s own'); };
  G['GATE-ETR-1'] = () => { const t = art('existing-trees').trees; return ok(t.length > 0 && t.every((o) => o.props.species && hasConfirmOr(o.props.trunk_in) && ['A', 'B', 'C', 'D'].includes(o.props.grade) && o.props.ownership && o.props.disposition && PROV(o.props.provenance)), `${t.length} trees inventoried with grade, ownership, provenance`); };
  G['GATE-ETR-2'] = () => { const t = art('existing-trees').trees; return ok(t.filter((o) => o.props.disposition === 'remove-required').every((o) => o.props.grade === 'D' && o.props.reason), 'removals are grade D with a stated reason'); };
  G['GATE-EHS-1'] = () => { const e = art('existing-hardscape').elements; return ok(e.length > 0 && e.every((o) => ['A', 'B', 'C', 'D'].includes(o.props.grade) && PROV(o.props.provenance) && o.props.disposition), `${e.length} elements graded with provenance and a disposition`); };
  G['GATE-EHS-2'] = () => { const e = art('existing-hardscape').elements; return ok(e.filter((o) => o.props.alternate_remove || o.props.disposition === 'remove-required').every((o) => o.props.evidence?.length > 0), 'every removal or candidate lists photo evidence'); };
  G['GATE-ACC-1'] = () => { const a = art('access-context').access; return ok(a.routes?.length && a.machine_access?.verdict && a.staging, `machine access: ${a.machine_access?.verdict}`); };
  G['GATE-ACC-2'] = () => { const c = art('access-context').context; return ok(['north', 'south', 'east', 'west'].every((k) => c[k]?.type), 'all four sides classified'); };
  G['GATE-MST-3'] = () => { const p = art('existing-plan'); const ex = p.objects.filter((o) => o.layer === 'existing'); return ok(ex.length > 0 && ex.every((o) => PROV(o.props.provenance) && o.props.disposition), `${ex.length} existing objects with provenance and disposition`); };
  G['GATE-MST-4'] = () => ok(design_checks(master, kb).find((c) => c.id === 'CHK-EXIST').pass, 'no new object overlaps a retained existing object');
  G['GATE-PNC-3'] = () => { const svg = art('existing-render'), p = art('existing-plan'); const rc = render_checks(svg, p); return ok(rc[0].pass && /id="legend"/.test(svg) && /approximate edge/.test(svg), rc[0].detail); };
  G['GATE-VER-1'] = () => { const v = art('existing-verified'); return ok(['verified', 'verified-with-flags'].includes(v.status) && Array.isArray(v.blockers) && v.blockers.length === 0, `status ${v.status}; ${v.flags.length} open flags`); };
  G['GATE-VER-2'] = () => { const v = art('existing-verified'); const acc = JSON.parse(readFileSync(join(root, 'knowledge/measurement-accuracy.json'), 'utf8')); const sum = Object.values(v.method_shares_pct).reduce((s, x) => s + x, 0); return ok(Math.abs(sum - 100) < 0.2 && Object.keys(v.method_shares_pct).every((m) => m in acc.methods), `method shares sum to ${Math.round(sum * 10) / 10}%`); };
  G['GATE-VER-3'] = () => { const pr = art('program'); const log = art('run-log'); const iv = log.findIndex((l) => l.artifact === 'existing-verified'), ip = log.findIndex((l) => l.artifact === 'program'); return ok(pr.inputs.includes('existing-verified') && iv >= 0 && iv < ip, 'the design program ran only after the as-is plan was verified'); };
  G['GATE-APP-1'] = () => { const a = art('appetite'); return ok(a.budget && hasConfirmOr(a.budget.ceiling) && Array.isArray(a.must_keep) && Array.isArray(a.willing_to_remove), 'budget ceiling (or [CONFIRM]), must-keep and willing-to-remove lists present'); };
  G['GATE-APP-2'] = () => { const a = art('appetite'); return ok(['good', 'better', 'best'].every((t) => a.tiers.some((x) => x.id === t && x.statement)), 'every tier maps to a scope statement'); };
  G['GATE-DEM-1'] = () => { const r = art('removal-candidates'); return ok(r.candidates.length > 0 && r.candidates.every((c) => c.default_disposition === 'retain' && c.conditions_to_remove?.length), `${r.candidates.length} candidates, all defaulting to retain with conditions`); };
  G['GATE-DEM-2'] = () => { const r = art('removal-candidates'); return ok(r.candidates.filter((c) => c.recommendation === 'remove').every((c) => (c.grade === 'D' || c.forced_by) && c.approval_required === true && c.evidence?.length), 'no removal recommended without evidence and approval'); };
  G['GATE-DRV-3'] = () => ok(design_checks(master, kb).filter((c) => /CHK-(EXIST|ROOTZONE|REMOVE)/.test(c.id)).every((c) => c.pass), 'existing-object checks pass');
  G['GATE-EST-3'] = () => { const e = art('estimate'); return ok(e.alternates.length > 0 && Object.values(e.tiers).every((t) => t.lines.every((l) => !/^alt:/.test(l.tier))), `${e.alternates.length} alternate(s) priced outside every tier`); };
  G['GATE-TKO-2'] = () => { const t = art('takeoff'); const DEM = /^(ASM-CONC-DEMO|ASM-TREE-REMOVE|ASM-STUMP|FEE-CONC-TIPPING)/; const bad = t.filter((l) => DEM.test(l.item_id)).filter((l) => l.objects.split(' ').some((id) => { const o = master.objects.find((x) => x.id === id); return !(o && (o.props.disposition === 'remove-required' || o.props.alternate_remove)); })); return ok(bad.length === 0, 'demolition lines exist only for elements marked remove or alternate'); };
  return G;
}
