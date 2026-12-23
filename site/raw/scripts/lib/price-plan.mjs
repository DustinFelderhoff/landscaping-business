// Deterministic takeoff + pricing for the SilverScapes design-to-price demo.
// Agents never compute numbers; this module does. Pure functions: no I/O, no randomness, no clock.
import { polygonArea, polylineLength, round, overlapArea } from './geometry.mjs';

export const TIERS = [
  { id: 'good', name: 'Good', includes: ['good'], blurb: 'Patio, lawn, east and west planting beds, rotor and drip irrigation.' },
  { id: 'better', name: 'Better', includes: ['good', 'better'], blurb: 'Adds the stepping path, slope planting beds, boulder terrace, and path lighting.' },
  { id: 'best', name: 'Best', includes: ['good', 'better', 'best'], blurb: 'Adds the pergola, fire pit, tree uplighting, and extra color drifts.' },
];
const c2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const q3 = (n) => Math.round((n + Number.EPSILON) * 1000) / 1000;
const CUFT_PER_CUYD = 27;

/** Build knowledge base maps from parsed knowledge files. */
export function buildKB(raw) {
  const materials = new Map(raw.materials.map((r) => [r.item_id, r]));
  const plants = new Map(raw.plants.map((r) => [r.plant_id, r]));
  // install assemblies = labor-production + demolition (separate artifacts, merged at load; deterministic)
  const dem = raw.demolition ?? { assemblies: {}, assembly_equipment: {} };
  const assemblies = { ...raw.production.assemblies, ...dem.assemblies };
  const assemblyEquipment = { ...raw.equipment.assembly_equipment, ...dem.assembly_equipment };
  return { ...raw, materials, plants, assemblies, assemblyEquipment };
}

/** Blended billable person-hour rate (crew composition x role wage x burden). */
export function blendedLaborRate(labor) {
  const comp = labor.crew.composition; let hrs = 0, wage = 0;
  for (const [role, n] of Object.entries(comp)) { hrs += n; wage += n * labor.roles[role].base_usd_hr; }
  const avg = wage / hrs;
  return c2(avg * (1 + labor.burden_pct.value / 100));
}

const plantAssembly = (kb, id) => {
  const p = kb.plants.get(id); if (!p) return null;
  if (p.type === 'tree') return 'ASM-PLANT-TREE';
  return /^5/.test(p.container) ? 'ASM-PLANT-5GAL' : 'ASM-PLANT-1GAL';
};

/** Turn master-plan objects into takeoff lines. Quantities are NET; waste is added at pricing. */
export function takeoffFromPlan(master, kb) {
  const conv = kb.basePrep.conversions; const lines = []; const spoilsFactor = kb.disposal.rules.spoils_cuyd_factor_vs_excavation;
  const add = (kind, item_id, qty, unit, tier, obj, group, note = '') => { if (!(qty > 0)) return; lines.push({ kind, item_id, qty, unit, tier, object: obj.id, group, note }); };
  const sunk = (A, inches) => (A * inches) / 12 / CUFT_PER_CUYD; // cu yd
  const retained = master.objects.filter((o) => o.type === 'existing-concrete' && o.props.disposition === 'retain');
  const netArea = (pts) => Math.max(0, polygonArea(pts) - retained.reduce((s, r) => s + overlapArea(pts, r.geometry.points, 0.5), 0)); // retained slabs are not planted or sodded
  const dem = kb.demolition; const sizeClass = (trunk) => (trunk <= dem.tree_size_class.S.trunk_in_max ? 'S' : trunk <= dem.tree_size_class.M.trunk_in_max ? 'M' : 'L');
  /** removal lines for one existing object, at the given tier label (a tier id, or 'alt:<id>' for an optional alternate) */
  const removalLines = (o, tier) => {
    const g = o.geometry;
    if (o.type === 'existing-concrete') {
      const A = polygonArea(g.points); const th = o.props.thickness_in ?? 4; const cy = ((A * th) / 12 / CUFT_PER_CUYD) * dem.disposal.concrete_bulking_factor;
      add('labor', 'ASM-CONC-DEMO', A, 'sqft', tier, o, 'site', `${round(A, 1)} sq ft at ${o.props.thickness_in ?? '4 (assumed)'} in`);
      add('labor', 'ASM-HAULOFF', cy, 'cuyd', tier, o, 'site'); add('fee', 'FEE-CONC-TIPPING', cy, 'cuyd', tier, o, 'site');
      if (tier.startsWith('alt:') && o.props.alternate_remove?.add_planting) { // freed area becomes planting bed
        const mulch = sunk(A, kb.basePrep.details.planting_bed.mulch_in), comp = sunk(A, kb.basePrep.details.planting_bed.amend_in);
        add('material', 'MAT-MLC-001', mulch, 'cuyd', tier, o, 'softscape'); add('material', 'MAT-CMP-001', comp * conv.compost_ton_per_cuyd, 'ton', tier, o, 'softscape');
        add('labor', 'ASM-MULCH', mulch, 'cuyd', tier, o, 'softscape'); add('labor', 'ASM-SOIL-AMEND', comp, 'cuyd', tier, o, 'softscape');
      }
    } else if (o.type === 'existing-tree') {
      const c = sizeClass(o.props.trunk_in); const cy = dem.disposal.brush_cuyd_per_tree[c];
      add('labor', `ASM-TREE-REMOVE-${c}`, 1, 'each', tier, o, 'site'); add('labor', 'ASM-STUMP', 1, 'each', tier, o, 'site');
      add('labor', 'ASM-HAULOFF', cy, 'cuyd', tier, o, 'site'); add('fee', 'FEE-TIPPING', cy, 'cuyd', tier, o, 'site');
    }
  };

  for (const o of master.objects) {
    const t = o.tier; const g = o.geometry;
    switch (o.type) {
      case 'existing-concrete': case 'existing-tree':
        if (o.props.disposition === 'remove-required') removalLines(o, t);
        else if (o.props.alternate_remove) removalLines(o, `alt:${o.id}`);
        break;
      case 'fence-panel-temp': add('labor', 'ASM-FENCE-PANEL', o.props.panels, 'each', t, o, 'site'); break;
      case 'existing-fence': break;
      case 'flagstone-area': {
        const A = polygonArea(g.points); const d = kb.basePrep.details[o.props.detail]; const cov = o.props.stone_coverage ?? 1;
        add('material', 'MAT-FLG-001', (A * cov) / 65, 'ton', t, o, 'hardscape', `${round(A, 1)} sq ft area, ${cov * 100}% stone coverage`);
        const baseTon = sunk(A, d.base_in) * conv.base_ton_per_cuyd, sandTon = sunk(A, d.sand_in) * conv.sand_ton_per_cuyd;
        add('material', 'MAT-BASE-001', baseTon, 'ton', t, o, 'hardscape'); add('material', 'MAT-SND-001', sandTon, 'ton', t, o, 'hardscape');
        if (d.fabric) add('material', 'MAT-FAB-001', A, 'sqft', t, o, 'hardscape');
        add('labor', 'ASM-EXCAVATE', A, 'sqft', t, o, 'hardscape'); add('labor', 'ASM-BASE-PREP', baseTon + sandTon, 'ton', t, o, 'hardscape');
        add('labor', 'ASM-FLG-SET', A * cov, 'sqft', t, o, 'hardscape');
        add('labor', 'ASM-HAULOFF', sunk(A, d.excavate_in) * spoilsFactor, 'cuyd', t, o, 'hardscape'); add('fee', 'FEE-TIPPING', sunk(A, d.excavate_in) * spoilsFactor, 'cuyd', t, o, 'hardscape');
        break;
      }
      case 'lawn': {
        const A = netArea(g.points); const d = kb.basePrep.details.sod_area; const soil = sunk(A, d.topsoil_in);
        add('material', 'MAT-SOD-001', A, 'sqft', t, o, 'softscape'); add('material', 'MAT-SOL-001', soil, 'cuyd', t, o, 'softscape');
        add('labor', 'ASM-SOIL-AMEND', soil, 'cuyd', t, o, 'softscape'); add('labor', 'ASM-SOD-LAY', A, 'sqft', t, o, 'softscape');
        break;
      }
      case 'bed': {
        const A = netArea(g.points); const d = kb.basePrep.details.planting_bed;
        if (o.props.mulch === 'rock') {
          const tons = sunk(A, 2) * 1.35; add('material', 'MAT-RCK-001', tons, 'ton', t, o, 'softscape'); add('material', 'MAT-FAB-001', A, 'sqft', t, o, 'softscape');
          add('labor', 'ASM-ROCK-SPREAD', tons, 'ton', t, o, 'softscape'); add('labor', 'ASM-FABRIC', A, 'sqft', t, o, 'softscape');
        } else {
          const mulch = sunk(A, d.mulch_in), comp = sunk(A, d.amend_in);
          add('material', 'MAT-MLC-001', mulch, 'cuyd', t, o, 'softscape'); add('material', 'MAT-CMP-001', comp * conv.compost_ton_per_cuyd, 'ton', t, o, 'softscape');
          add('labor', 'ASM-MULCH', mulch, 'cuyd', t, o, 'softscape'); add('labor', 'ASM-SOIL-AMEND', comp, 'cuyd', t, o, 'softscape');
        }
        break;
      }
      case 'drip-zone': {
        const lf = netArea(o.props.bed_points) / 2; // 2 ft row spacing, net of retained slabs
        add('material', 'MAT-IRR-003', lf, 'lf', t, o, 'irrigation'); add('labor', 'ASM-IRR-DRIP', lf, 'lf', t, o, 'irrigation');
        break;
      }
      case 'edging': { const lf = polylineLength(g.points); add('material', 'MAT-EDG-001', lf, 'lf', t, o, 'hardscape'); add('labor', 'ASM-EDGE-SET', lf, 'lf', t, o, 'hardscape'); break; }
      case 'plant': {
        add('material', o.catalog_id, 1, 'each', t, o, 'softscape'); add('labor', plantAssembly(kb, o.catalog_id), 1, 'each', t, o, 'softscape');
        add('material', 'MAT-IRR-006', 1, 'each', t, o, 'irrigation');
        break;
      }
      case 'boulder': add('material', 'MAT-BLD-001', o.props.tons, 'ton', t, o, 'hardscape'); add('labor', 'ASM-BLD-SET', o.props.tons, 'ton', t, o, 'hardscape'); break;
      case 'terrace-line': {
        const A = polylineLength(g.points) * 3; const d = kb.basePrep.details.boulder_terrace; const baseTon = sunk(A, d.base_in) * conv.base_ton_per_cuyd;
        add('material', 'MAT-BASE-001', baseTon, 'ton', t, o, 'hardscape'); add('material', 'MAT-FAB-001', A, 'sqft', t, o, 'hardscape');
        add('labor', 'ASM-EXCAVATE', A, 'sqft', t, o, 'hardscape'); add('labor', 'ASM-BASE-PREP', baseTon, 'ton', t, o, 'hardscape');
        add('labor', 'ASM-HAULOFF', sunk(A, d.excavate_in) * spoilsFactor, 'cuyd', t, o, 'hardscape'); add('fee', 'FEE-TIPPING', sunk(A, d.excavate_in) * spoilsFactor, 'cuyd', t, o, 'hardscape');
        break;
      }
      case 'sprinkler-head': add('material', 'MAT-IRR-001', 1, 'each', t, o, 'irrigation'); add('labor', 'ASM-IRR-HEAD', 1, 'each', t, o, 'irrigation'); break;
      case 'pipe-route': { const lf = polylineLength(g.points); add('material', 'MAT-IRR-002', lf, 'lf', t, o, 'irrigation'); add('labor', 'ASM-IRR-PIPE', lf, 'lf', t, o, 'irrigation'); break; }
      case 'valve': add('material', 'MAT-IRR-004', 1, 'each', t, o, 'irrigation'); add('material', 'MAT-IRR-008', 1, 'each', t, o, 'irrigation'); add('labor', 'ASM-IRR-VALVE', 1, 'each', t, o, 'irrigation'); break;
      case 'controller': add('material', 'MAT-IRR-005', 1, 'each', t, o, 'irrigation'); add('labor', 'ASM-IRR-VALVE', 1, 'each', t, o, 'irrigation'); break;
      case 'backflow': add('material', 'MAT-IRR-007', 1, 'each', t, o, 'irrigation'); add('labor', 'ASM-IRR-VALVE', 1, 'each', t, o, 'irrigation'); break;
      case 'light-path': case 'light-up':
        add('material', o.type === 'light-path' ? 'MAT-LGT-001' : 'MAT-LGT-002', 1, 'each', t, o, 'lighting'); add('material', 'MAT-LGT-005', 2, 'each', t, o, 'lighting'); add('labor', 'ASM-LGT-FIX', 1, 'each', t, o, 'lighting'); break;
      case 'transformer': add('material', 'MAT-LGT-003', 1, 'each', t, o, 'lighting'); add('labor', 'ASM-LGT-XFMR', 1, 'each', t, o, 'lighting'); break;
      case 'cable-route': { const lf = polylineLength(g.points); add('material', 'MAT-LGT-004', lf, 'lf', t, o, 'lighting'); add('labor', 'ASM-LGT-CABLE', lf, 'lf', t, o, 'lighting'); break; }
      case 'fire-pit': {
        const blocks = Math.ceil((2 * Math.PI * 2.5) / (11.75 / 12)) * 3;
        add('material', 'MAT-FIR-001', 1, 'each', t, o, 'feature'); add('material', 'MAT-RWB-001', blocks, 'each', t, o, 'feature'); add('labor', 'ASM-FIRE-SET', 1, 'each', t, o, 'feature'); break;
      }
      case 'pergola': add('material', 'MAT-PRG-001', 1, 'each', t, o, 'structure'); add('material', 'MAT-CON-001', o.props.footings * 4, 'each', t, o, 'structure'); add('labor', 'ASM-PRG-ERECT', 1, 'each', t, o, 'structure'); break;
      default: break; // context objects (house, fence, door, labels) carry no cost
    }
  }
  // aggregate by kind+item+tier
  const m = new Map();
  for (const l of lines) {
    const k = `${l.kind}|${l.item_id}|${l.tier}`; const cur = m.get(k);
    if (cur) { cur.qty += l.qty; if (!cur.objects.includes(l.object)) cur.objects.push(l.object); } else m.set(k, { kind: l.kind, item_id: l.item_id, qty: l.qty, unit: l.unit, tier: l.tier, group: l.group, objects: [l.object] });
  }
  const out = [...m.values()].map((l, i) => ({ line_id: `L${String(i + 1).padStart(3, '0')}`, ...l, qty: q3(l.qty) }));
  return out.sort((a, b) => (a.kind + a.item_id + a.tier).localeCompare(b.kind + b.item_id + b.tier)).map((l, i) => ({ ...l, line_id: `L${String(i + 1).padStart(3, '0')}` }));
}

export function checkTakeoff(lines, kb) {
  const failures = [];
  for (const l of lines) {
    if (l.kind === 'material' && !(kb.materials.has(l.item_id) || kb.plants.has(l.item_id))) failures.push(`${l.line_id} ${l.item_id}: not in catalog`);
    if (l.kind === 'labor' && !(kb.assemblies ?? kb.production.assemblies)[l.item_id]) failures.push(`${l.line_id} ${l.item_id}: no production rate`);
    if (!(l.qty > 0)) failures.push(`${l.line_id} ${l.item_id}: quantity must be positive`);
    if (!['good', 'better', 'best'].includes(l.tier) && !/^alt:/.test(l.tier)) failures.push(`${l.line_id}: bad tier`);
  }
  return { pass: failures.length === 0, failures };
}

export function linesForTier(lines, tierId) {
  const tier = TIERS.find((t) => t.id === tierId); if (!tier) throw new Error('unknown tier ' + tierId);
  return lines.filter((l) => tier.includes.includes(l.tier));
}

/** Price one tier. Returns line detail and totals rounded to cents. */
export function priceTier(lines, kb, tierId, opts = {}) { return priceSet(linesForTier(lines, tierId), kb, tierId, opts); }

/** Price an explicit set of lines. opts.marginal = true prices an optional alternate on top of a mobilized job (no base mobilization or equipment haul). */
export function priceSet(L, kb, tierId, opts = {}) {
  const risk = opts.riskClass ?? 'medium';
  const rate = blendedLaborRate(kb.labor); const eq = { items: kb.equipment.items, assembly_equipment: kb.assemblyEquipment ?? kb.equipment.assembly_equipment }; const asm = kb.assemblies ?? kb.production.assemblies;
  const detail = []; const flags = []; const unpriced = [];
  let materials = 0, labor = 0, equipment = 0, fees = 0, laborHours = 0, equipHours = 0;

  for (const l of L) {
    if (l.kind === 'material') {
      const mat = kb.materials.get(l.item_id); const pl = kb.plants.get(l.item_id);
      const wclass = mat ? mat.waste_class : 'plants'; const w = kb.waste.classes[wclass]?.pct ?? 0;
      const raw = l.qty * (1 + w / 100); const gross = l.unit === 'each' ? Math.ceil(raw - 1e-9) : c2(raw);
      const cost = kb.costs.items[l.item_id]; const unit_cost = cost?.unit_cost ?? null; const amount = unit_cost == null ? 0 : c2(gross * unit_cost);
      if (unit_cost == null) unpriced.push(l.item_id);
      materials += amount;
      detail.push({ ...l, name: mat ? mat.name : `${pl.common_name} (${pl.container})`, waste_pct: w, gross_qty: gross, unit_cost, amount, basis: cost?.basis ?? 'missing', confidence: cost?.confidence ?? 'none', status: cost?.status ?? 'missing' });
    } else if (l.kind === 'labor') {
      const a = asm[l.item_id]; const hours = q3(l.qty * a.crew_hr_per_unit); const amount = c2(hours * rate);
      laborHours += hours; labor += amount;
      let eqAmt = 0, eqHrs = 0; const ae = eq.assembly_equipment[l.item_id];
      if (ae) { eqHrs = q3(l.qty * ae.hr_per_unit); eqAmt = c2(eqHrs * eq.items[ae.equipment].usd_per_hr); equipHours += eqHrs; equipment += eqAmt; }
      detail.push({ ...l, name: l.item_id, hours, rate, amount, equipment: ae?.equipment ?? null, equipment_hours: eqHrs, equipment_amount: eqAmt, basis: a.basis, confidence: 'low', status: 'assumed' });
    } else if (l.kind === 'fee') {
      const fee = l.item_id === 'FEE-CONC-TIPPING' ? kb.demolition.disposal.concrete_tipping_usd_per_cuyd : kb.disposal.rules.tipping_usd_per_cuyd;
      const amount = c2(l.qty * fee); fees += amount;
      detail.push({ ...l, name: l.item_id === 'FEE-CONC-TIPPING' ? 'Tipping fee (broken concrete)' : 'Tipping fee (spoils)', unit_cost: fee, amount, basis: 'assumed', confidence: 'low', status: 'assumed' });
    }
  }
  const phases = new Set(L.map((l) => l.group)).size; const mob = kb.mobilization.rules;
  const mobilization = c2(opts.marginal ? mob.per_phase_trip_usd * phases : mob.base_usd + mob.per_phase_trip_usd * phases + (equipHours > 0 ? mob.equipment_haul_usd : 0));
  materials = c2(materials); labor = c2(labor); equipment = c2(equipment); fees = c2(fees);
  const mk = kb.markup;
  const mkM = c2(materials * mk.materials_pct / 100), mkL = c2(labor * mk.labor_pct / 100), mkE = c2(equipment * mk.equipment_pct / 100);
  const afterMarkup = c2(materials + labor + equipment + fees + mobilization + mkM + mkL + mkE);
  const contPct = kb.contingency.classes[risk]; const contingency = c2(afterMarkup * contPct / 100);
  const taxBase = c2(materials + mkM); const tax = c2(taxBase * kb.tax.rate_pct / 100);
  const total = c2(afterMarkup + contingency + tax);
  if (unpriced.length) flags.push(`Unpriced items (needs-quote): ${[...new Set(unpriced)].join(', ')}`);
  const minJob = kb.mobilization.rules.minimum_job_usd; if (!opts.marginal && total < minJob) flags.push(`Total below minimum job ${minJob}`);
  return {
    tier: tierId, risk_class: risk, labor_rate_usd_hr: rate, phases,
    lines: detail,
    totals: { materials, labor, equipment, fees, mobilization, markup_materials: mkM, markup_labor: mkL, markup_equipment: mkE, subtotal_after_markup: afterMarkup, contingency_pct: contPct, contingency, tax_rate_pct: kb.tax.rate_pct, tax_base: taxBase, tax, total, labor_hours: c2(laborHours), equipment_hours: c2(equipHours) },
    flags, unpriced: [...new Set(unpriced)],
  };
}

/** Independent recomputation from line detail only (used by estimate-reviewer). */
export function recomputeTotals(tierResult, kb) {
  const mat = c2(tierResult.lines.filter((l) => l.kind === 'material').reduce((s, l) => s + l.amount, 0));
  const lab = c2(tierResult.lines.filter((l) => l.kind === 'labor').reduce((s, l) => s + l.amount, 0));
  const eqp = c2(tierResult.lines.filter((l) => l.kind === 'labor').reduce((s, l) => s + (l.equipment_amount ?? 0), 0));
  const fee = c2(tierResult.lines.filter((l) => l.kind === 'fee').reduce((s, l) => s + l.amount, 0));
  const t = tierResult.totals;
  const after = c2(mat + lab + eqp + fee + t.mobilization + t.markup_materials + t.markup_labor + t.markup_equipment);
  const total = c2(after + c2(after * t.contingency_pct / 100) + c2(c2(mat + t.markup_materials) * t.tax_rate_pct / 100));
  return { materials: mat, labor: lab, equipment: eqp, fees: fee, subtotal_after_markup: after, total, matches: mat === t.materials && lab === t.labor && eqp === t.equipment && fee === t.fees && after === t.subtotal_after_markup && total === t.total };
}

/** Optional alternates (tier label alt:<object id>): each priced on its own as a delta on top of the job. Never included in a tier total. */
export function priceAlternates(lines, kb, opts = {}) {
  const ids = [...new Set(lines.filter((l) => /^alt:/.test(l.tier)).map((l) => l.tier))].sort();
  return ids.map((tier) => { const r = priceSet(lines.filter((l) => l.tier === tier), kb, tier, { ...opts, marginal: true }); return { id: tier.slice(4), tier, delta_total: r.totals.total, totals: r.totals, lines: r.lines, flags: r.flags }; });
}
export function priceAllTiers(lines, kb, opts = {}) {
  const out = {}; for (const t of TIERS) out[t.id] = priceTier(lines, kb, t.id, opts); return out;
}
export function bandFor(total, bands) {
  const b = bands.find((x) => total >= x.usd_min && (x.usd_max == null || total <= x.usd_max)); return b ? b.id : 'below-published-bands';
}
export function fmtUSD(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
export function takeoffToCSV(lines) {
  const cols = ['line_id', 'kind', 'item_id', 'qty', 'unit', 'tier', 'group', 'objects'];
  return cols.join(',') + '\n' + lines.map((l) => [l.line_id, l.kind, l.item_id, l.qty, l.unit, l.tier, l.group, `"${l.objects.join(' ')}"`].join(',')).join('\n') + '\n';
}
