// Roster v2: merge thin agents, add the existing-conditions squad, rewire artifacts. Applies to agents-data.mjs.
import { AGENTS as A0, ART as ART0, SQUADS as S0, PRINCIPLES, JOB } from './agents-data.mjs';
export { PRINCIPLES, JOB };
const J = (f) => `work/jobs/<job>/${f}`;
const g = (id, text, automated = true) => ({ id, text, automated });
const rank = { fast: 0, medium: 1, heavy: 2, 'different-from-writer': 3 };

// ---------------- artifacts ----------------
const drop = new Set([]);
const mv = (id, path) => { const a = ART0.find((x) => x[0] === id); if (a) a[1] = path; };
mv('site', J('02-site.json')); // unchanged path; new neighbors are numbered 01a/01b/02a...
export const ART = [
  ...ART0,
  ['ext-public-data', 'public geodata services (parcel, NAIP, 3DEP, soils, flood, OSM)', 'json', 'external', 'Free public map services queried for an address: parcel polygon, aerial, elevation, soil, flood zone, building outlines.', true],
  ['ext-client-photos', 'client or estimator photos and video', 'jpeg', 'external', 'The client\'s or estimator\'s own photos following the shot list. Never Google Maps or Street View screenshots.', true],
  ['ext-client-answers', 'client questionnaire and confirmations', 'json', 'external', 'The client\'s answers (goals, budget ceiling, must-keep, willing-to-remove, disruption tolerance) and their confirmation of the as-is drawing.', true],
  ['demolition', 'knowledge/demolition.json', 'json', 'knowledge', 'Removal and demolition production rates, equipment, and disposal for concrete, trees, stumps, fence panels.'],
  ['measurement-accuracy', 'knowledge/measurement-accuracy.json', 'json', 'knowledge', 'Tolerance of each measurement method; drives price tolerance and what must be field-verified.'],
  ['concrete-rubric', 'knowledge/concrete-rubric.json', 'json', 'knowledge', 'Condition grades and removal rules for existing concrete.'],
  ['tree-rubric', 'knowledge/tree-rubric.json', 'json', 'knowledge', 'Condition grades, protection zone, and removal rules for existing trees.'],
  ['photo-shot-list', 'knowledge/photo-shot-list.json', 'json', 'knowledge', 'Photos required from the client or estimator, with a reference scale in each.'],
  ['public-data-sources', 'knowledge/public-data-sources.json', 'json', 'knowledge', 'Public data sources tested live, with cost, accuracy, and what is not allowed as a pipeline input.'],
  ['public-site', J('01a-public-site.json'), 'json', 'job', 'Parcel, building outline, terrain, soil, flood, and aerial for the address, each datum with source, date, method, and tolerance.'],
  ['photos', J('01b-photos.json'), 'json', 'job', 'Client/estimator photos classified against the shot list, with observations, scale references, and missing views.'],
  ['existing-trees', J('02a-existing-trees.json'), 'json', 'job', 'Inventory of existing trees: position, species, trunk, health grade, ownership, protection zone, default disposition.'],
  ['existing-hardscape', J('02b-existing-hardscape.json'), 'json', 'job', 'Inventory of existing concrete, fences, steps, and structures with condition grade and default disposition (retain).'],
  ['access-context', J('02c-access-context.json'), 'json', 'job', 'Ingress (gates, widths, machine access, staging) and context (alley, view, privacy, neighbors).'],
  ['existing-plan', J('02d-existing-plan.json'), 'json', 'job', 'The as-is plan: site, house, and every existing object with provenance and tolerance.'],
  ['existing-render', J('02e-existing/as-is.svg'), 'svg', 'job', 'The as-is drawing: what exists, condition-coded, with approximate vs measured edges marked.'],
  ['existing-verified', J('02f-existing-verified.json'), 'json', 'job', 'The gate before design: confirmation status, provenance statistics, blocking [CONFIRM] items. Nothing downstream runs until this passes.'],
  ['appetite', J('03a-client-appetite.json'), 'json', 'job', 'How much change the client will take on: budget ceiling, must-keep, willing-to-remove, disruption tolerance; mapped to option tiers.'],
  ['removal-candidates', J('03b-removal-candidates.json'), 'json', 'job', 'Existing elements that could be removed, each defaulting to retain, with evidence needed and the priced delta shown as an alternate.'],
];

// ---------------- squads ----------------
export const SQUADS = [
  S0[0], { id: 'existing', name: 'Site Discovery & Existing Conditions', color: 'teal', order: 2, description: 'Finds what is really on the property and verifies the as-is drawing before any design starts.' },
  ...S0.slice(1).map((s, i) => ({ ...s, order: i + 3 })),
];

// ---------------- merge helper ----------------
const byId = Object.fromEntries(A0.map((a) => [a.id, a]));
function merge(ids, o) {
  const ms = ids.map((i) => byId[i]); const produced = new Set(ms.flatMap((m) => m.produces));
  const take = ms.length === 2 ? 3 : 2;
  const merged = {
    id: o.id, name: o.name, squad: o.squad ?? ms[0].squad, model: o.model ?? ms.map((m) => m.model).sort((a, b) => rank[b] - rank[a])[0], autonomy: o.autonomy ?? ms[0].autonomy, summary: o.summary,
    consumes: [...new Set(ms.flatMap((m) => m.consumes))].filter((c) => !produced.has(c)), produces: [...new Set(ms.flatMap((m) => m.produces))],
    stages: ms.map((m) => ({ name: m.id.replace(/-agent$/, ''), consumes: m.consumes, produces: m.produces })),
    procedure: ms.flatMap((m) => m.procedure.slice(0, take)).slice(0, 6), gate: ms.flatMap((m) => m.gate), expertise: ms.flatMap((m) => m.expertise ?? []).slice(0, 6),
    owner_inputs: [...new Set(ms.flatMap((m) => m.owner_inputs))], principles: [...new Set([...ms.flatMap((m) => m.principles), ...(o.principles ?? [])])].sort(),
  };
  if (!merged.expertise.length) delete merged.expertise; return merged;
}
const merges = [
  [['markup-agent', 'contingency-agent', 'tax-agent'], { id: 'commercial-terms-agent', name: 'Commercial Terms Agent', autonomy: 'owner-led', summary: 'Holds the owner\'s commercial terms: markup by category, contingency by risk class, and the sales-tax rate and base (with source disagreement shown). Never sets margin on its own.' }],
  [['equipment-agent', 'disposal-agent', 'mobilization-agent'], { id: 'site-operations-cost-agent', name: 'Site Operations Cost Agent', autonomy: 'owner-led', summary: 'Owns what it costs to run the job on site: equipment rates, haul-off and tipping, mobilization and minimums, and (new) demolition and removal production for concrete, trees, stumps and fence panels.' }],
  [['waste-factor-agent', 'base-prep-agent'], { id: 'install-methods-agent', name: 'Install Methods Agent', autonomy: 'owner-led', summary: 'Owns how things are built: waste factors by material class and excavation/base cross-sections by surface type. Both come from the same install methods, so one agent keeps them consistent.' }],
  [['labor-rate-agent', 'labor-production-agent'], { id: 'labor-agent', name: 'Labor Agent', autonomy: 'owner-led', summary: 'Owns the labor side of price: wages, burden, crew composition, and crew-hours per unit for every install assembly. Starts from public wage data and labeled assumptions; owner job history replaces them.' }],
  [['online-price-research-agent', 'material-cost-agent'], { id: 'price-book-agent', name: 'Price Book Agent', autonomy: 'assisted', summary: 'Finds reference prices online for every catalog item (source, date, basis, confidence) and normalizes them into unit costs; owner invoices override any online value. Online prices are references, not SilverScapes\' costs.' }],
  [['climate-zone-advisor', 'sun-microclimate-analyst'], { id: 'climate-microclimate-analyst', name: 'Climate & Microclimate Analyst', summary: 'Turns Casper climate and the real site into design limits: hardiness zone, wind, snow, frost, plus sun hours, reflected heat, and shade cast by the house and existing trees.' }],
  [['material-pricing-agent', 'labor-equipment-pricing-agent'], { id: 'cost-build-agent', name: 'Cost Build Agent', squad: 'estimate', summary: 'Builds the cost lines from the takeoff by running the pricing script: materials with waste and source status, and labor, equipment, base prep, disposal, demolition and mobilization. Unpriced items stay visible.' }],
  [['portal-information-architect', 'artifact-publisher-agent', 'page-composer-agent'], { id: 'portal-composer-agent', name: 'Portal Composer Agent', summary: 'Designs the portal structure (drill-down levels), publishes only what exists on disk as data, and composes the pages from components with relative links.' }],
];
const removed = new Set(merges.flatMap(([ids]) => ids));
let AG = A0.filter((a) => !removed.has(a.id));
for (const [ids, o] of merges) AG.push(merge(ids, o));
const idx = (id) => AG.findIndex((a) => a.id === id);
const get = (id) => AG[idx(id)];
const add = (id, list, stage) => { const a = get(id); if (!a) throw new Error('no agent ' + id); for (const c of list) { if (!a.consumes.includes(c) && !(a.produces.includes(c))) a.consumes.push(c); } if (a.stages) for (const s of a.stages) if (!stage || s.name === stage) for (const c of list) if (!s.consumes.includes(c) && !s.produces.includes(c)) s.consumes.push(c); };

// ---------------- extra demolition stage for site-operations ----------------
{
  const a = get('site-operations-cost-agent'); a.produces.push('demolition');
  a.stages.push({ name: 'demolition', consumes: ['labor-production', 'equipment', 'disposal', 'ext-gov-data', 'owner-decisions'], produces: ['demolition'] });
  for (const c of ['labor-production', 'ext-gov-data', 'owner-decisions']) if (!a.consumes.includes(c)) a.consumes.push(c);
  a.procedure = a.procedure.slice(0, 5).concat(['DEMOLITION: define production, equipment, and haul/tipping for concrete, trees, stumps and fence panels; flag every unknown fee as assumed.']);
  a.gate.push(g('GATE-DMO-1', 'demolition assemblies each have production, status, and a disposal rule'));
  a.expertise = ['Broken concrete bulks about 1.5x; haul volume must reflect that.', 'Tree removal over a size threshold goes to an arborist; mark it [CONFIRM].', 'Removal is priced only when an element is marked for removal.'];
}
// ---------------- measurement-accuracy etc: new agents ----------------
const NEW = [
  { id: 'public-site-data-agent', name: 'Public Site Data Agent', squad: 'existing', model: 'fast', autonomy: 'autonomous', summary: 'Pulls everything free and public for an address: parcel, building outline, aerial, terrain, soil, flood. Records each datum with source, date, method, and tolerance, and refuses sources whose terms forbid pipeline use (Google Maps content).',
    consumes: ['brief', 'ext-public-data', 'measurement-accuracy'], produces: ['public-data-sources', 'public-site'],
    stages: [{ name: 'catalog', consumes: ['ext-public-data'], produces: ['public-data-sources'] }, { name: 'fetch', consumes: ['brief', 'ext-public-data', 'public-data-sources', 'measurement-accuracy'], produces: ['public-site'] }],
    procedure: ['CATALOG: test each public source and record cost, accuracy, and what it can and cannot be used for.', 'GEOCODE the address, then query parcel, aerial, elevation, soil, flood, and building outline (scripts/fetch-public-site.mjs).', 'Convert to the local site frame (feet) and attach method and tolerance to each datum.', 'Reject any datum from a source marked not-allowed; list what could not be fetched.'],
    expertise: ['Parcel lines are tax-map, not a survey.', 'NAIP pixels are about 1-2 ft: good for house and canopy, useless for condition, fences, or steps.', 'Google Maps and Street View content is not a pipeline input under its terms.'],
    gate: [g('GATE-PSD-1', 'every datum has source, retrieved date, method, and tolerance or uncalibrated'), g('GATE-PSD-2', 'no datum comes from a not-allowed source')],
    owner_inputs: ['Whether county/city 3-inch ortho and 1 ft contours may be used', 'Paid imagery subscription, if any'], principles: [1, 2, 3, 7] },
  { id: 'photo-intake-agent', name: 'Photo Intake Agent', squad: 'existing', model: 'medium', autonomy: 'assisted', summary: 'Defines the photo shot list and reads the client\'s or estimator\'s own photos against it: what is shown, what scale reference exists, and what views are still missing. Never takes a measurement from a photo without a reference object.',
    consumes: ['brief', 'ext-client-photos', 'measurement-accuracy', 'ext-owner-notes'], produces: ['photo-shot-list', 'photos'],
    stages: [{ name: 'protocol', consumes: ['ext-owner-notes'], produces: ['photo-shot-list'] }, { name: 'intake', consumes: ['brief', 'ext-client-photos', 'photo-shot-list', 'measurement-accuracy'], produces: ['photos'] }],
    procedure: ['PROTOCOL: maintain the shot list the client follows (each view with a reason and a scale reference).', 'Classify each photo to a shot-list item; reject Google Maps or Street View screenshots.', 'Record observations (features, condition cues) with confidence; no measurement without a reference object.', 'Report coverage and the exact missing views to request.'],
    gate: [g('GATE-PHO-1', 'coverage computed against the shot list and missing views listed'), g('GATE-PHO-2', 'no photo sourced from Google Maps or Street View')],
    owner_inputs: ['Edits to the shot list', 'Photos the estimator took on site'], principles: [1, 2, 3] },
  { id: 'existing-trees-agent', name: 'Existing Trees Agent', squad: 'existing', model: 'medium', autonomy: 'assisted', summary: 'Inventories existing trees: position, species, trunk size, health grade, ownership, protection zone. Default is retain; removal needs a grade, a reason, confirmed ownership, and client approval.',
    consumes: ['site', 'public-site', 'photos', 'ext-site-data', 'owner-decisions', 'ext-owner-notes'], produces: ['tree-rubric', 'existing-trees'],
    stages: [{ name: 'rubric', consumes: ['ext-owner-notes'], produces: ['tree-rubric'] }, { name: 'inspect', consumes: ['site', 'public-site', 'photos', 'ext-site-data', 'tree-rubric', 'owner-decisions'], produces: ['existing-trees'] }],
    procedure: ['RUBRIC: keep the tree condition grades, protection-zone rule, and removal requirements.', 'List each tree from aerial canopy plus photos; mark species, trunk, and grade or [CONFIRM].', 'Compute the root-protection radius; confirm who owns the tree.', 'Set disposition: retain by default; a removal needs evidence and appears as a candidate, never silently.'],
    expertise: ['Casper conditions: wind-damaged limbs and drought dieback are the common defects.', 'A neighbor\'s overhanging tree is not removable by the client.', 'Trees up to 15 ft are serviced in-house per the website; larger work goes to an arborist [CONFIRM].'],
    gate: [g('GATE-ETR-1', 'every tree has species and trunk or [CONFIRM], a grade, ownership, and default disposition retain'), g('GATE-ETR-2', 'any removal has a grade D or C-with-conflict reason')],
    owner_inputs: ['Arborist partner', 'City tree-removal rules'], principles: [2, 3, 5] },
  { id: 'existing-hardscape-agent', name: 'Existing Hardscape Agent', squad: 'existing', model: 'medium', autonomy: 'assisted', summary: 'Inventories existing concrete, fences, steps, and structures with a condition grade from the rubric. Default is retain; removal needs grade D (or C with a conflict or client request), evidence, and approval, and is priced as an alternate.',
    consumes: ['site', 'public-site', 'photos', 'ext-site-data', 'owner-decisions', 'ext-owner-notes'], produces: ['concrete-rubric', 'existing-hardscape'],
    stages: [{ name: 'rubric', consumes: ['ext-owner-notes'], produces: ['concrete-rubric'] }, { name: 'inspect', consumes: ['site', 'public-site', 'photos', 'ext-site-data', 'concrete-rubric', 'owner-decisions'], produces: ['existing-hardscape'] }],
    procedure: ['RUBRIC: keep the concrete condition grades and the six disposition options.', 'Outline each slab, walk, fence, and step from aerial plus photos with method and tolerance.', 'Grade each from photo evidence (crack width, offset, settlement, drainage) or [CONFIRM]; thickness stays unknown unless a broken edge shows.', 'Default disposition retain; list removal candidates with the evidence still needed.'],
    expertise: ['Offset over about 1/2 in between slabs is a trip hazard; cracks wider than 1/4 in or settlement point to replacement.', 'Concrete can often be kept, overlaid, or crushed for base: replacement is not automatic.', 'Slab thickness and reinforcement are rarely visible; do not guess.'],
    gate: [g('GATE-EHS-1', 'every element has a rubric grade or [CONFIRM], tolerance, and default disposition retain'), g('GATE-EHS-2', 'any removal candidate lists the evidence required')],
    owner_inputs: ['SilverScapes standard for replace vs overlay', 'Reuse of crushed concrete as base'], principles: [2, 3, 5] },
  { id: 'access-context-analyst', name: 'Access & Context Analyst', squad: 'existing', model: 'medium', autonomy: 'assisted', summary: 'Works out how crews and materials get in (gate widths, side yards, alley, steps, overhead lines, staging) and what surrounds the yard (alley, open view, fences, privacy, neighbors).',
    consumes: ['brief', 'site', 'public-site', 'photos', 'ext-site-data'], produces: ['access-context'],
    procedure: ['List each ingress route with the narrowest width (measured or [CONFIRM]) and obstacles.', 'Decide machine access (skid steer, dump trailer, hand only) and staging area; flag a temporary fence-panel removal if needed.', 'Classify each of the four sides: alley, street, neighbor, or open view, with fence height and privacy.', 'Note what the access limits do to cost (hand-carry vs machine).'],
    expertise: ['A 36 in gate means hand work unless a fence panel comes out.', 'Alley frontage helps delivery but exposes the yard; an open view is a design asset and a privacy question.', 'Overhead lines limit dump-truck and tree work.'],
    gate: [g('GATE-ACC-1', 'access has gate width, machine-access verdict, and staging'), g('GATE-ACC-2', 'context classifies all four sides')],
    owner_inputs: ['Equipment dimensions', 'Local delivery restrictions'], principles: [2, 3] },
  { id: 'verification-agent', name: 'Verification Agent', squad: 'existing', model: 'different-from-writer', autonomy: 'owner-led', summary: 'Gate before design. Checks that the as-is drawing matches the as-is plan, computes how much of it is field-measured vs approximate, lists what must be confirmed, and records the client\'s or estimator\'s confirmation. Also owns the measurement-accuracy table and its calibration. Nothing downstream runs until this passes.',
    consumes: ['existing-plan', 'existing-render', 'site', 'photos', 'public-site', 'ext-client-answers', 'ext-site-data', 'owner-decisions'], produces: ['measurement-accuracy', 'existing-verified'],
    stages: [{ name: 'calibrate', consumes: ['ext-site-data', 'owner-decisions'], produces: ['measurement-accuracy'] }, { name: 'verify', consumes: ['existing-plan', 'existing-render', 'site', 'photos', 'public-site', 'ext-client-answers', 'measurement-accuracy', 'owner-decisions'], produces: ['existing-verified'] }],
    procedure: ['CALIBRATE: compare public-derived and photo-derived measurements to tape measurements on pilot lots and update tolerances.', 'Check the as-is drawing draws exactly the as-is plan objects.', 'Compute the share of plan area by method (field-measured, photo-scaled, aerial-traced) and list every [CONFIRM] that blocks design.', 'Record the confirmation (who, when, what was corrected); set status verified, verified-with-flags, or blocked.'],
    expertise: ['An unverified fact may support a concept but never a firm quantity.', 'Corrections from the client are recorded as owner decisions and override the plan.'],
    gate: [g('GATE-VER-1', 'status is verified or verified-with-flags and every blocker is listed'), g('GATE-VER-2', 'method shares sum to 100% and tolerances come from measurement-accuracy'), g('GATE-VER-3', 'the design program consumed the verified as-is plan')],
    owner_inputs: ['Client or estimator confirmation of the as-is drawing', 'Tape measurements from the site visit'], principles: [2, 3, 6, 7] },
  { id: 'client-appetite-agent', name: 'Client Appetite Agent', squad: 'existing', model: 'medium', autonomy: 'owner-led', summary: 'Captures how much change the client will take on: budget ceiling, must-keep list, willing-to-remove list, disruption tolerance, timeline. Maps it to the option tiers so scope follows appetite and price.',
    consumes: ['brief', 'ext-client-answers', 'existing-verified', 'capabilities', 'owner-decisions'], produces: ['appetite'],
    procedure: ['Record the client\'s answers verbatim with [CONFIRM] for anything missing.', 'Turn must-keep and willing-to-remove into constraints on dispositions.', 'Map appetite to the option tiers (keep-and-enhance, refresh, transform) using the capabilities.', 'Flag conflicts (e.g. low budget but wants a full rebuild).'],
    gate: [g('GATE-APP-1', 'budget ceiling or [CONFIRM], must-keep and willing-to-remove lists are present'), g('GATE-APP-2', 'every tier maps to a scope statement')],
    owner_inputs: ['Questionnaire wording', 'How to word budget questions'], principles: [2, 3] },
  { id: 'demolition-decision-agent', name: 'Demolition Decision Agent', squad: 'existing', model: 'medium', autonomy: 'assisted', summary: 'Lists every existing element that could be removed. Each defaults to retain, states the evidence and conditions needed to remove it, and shows the cost delta (from the pricing script) as an alternate so the client can choose.',
    consumes: ['existing-verified', 'existing-plan', 'existing-trees', 'existing-hardscape', 'appetite', 'demolition', 'concrete-rubric', 'tree-rubric', 'design-rules'], produces: ['removal-candidates'],
    procedure: ['For each existing element start at retain; pull its grade and evidence.', 'Mark it a removal candidate only if grade D, or grade C with a design conflict or client request.', 'List the conditions still needed (evidence, ownership, approval) and the options (repair, overlay, remove, reuse as base).', 'Attach the priced delta from the script as an alternate; never choose removal on cost alone.'],
    expertise: ['Default retain: keeping concrete saves demolition, haul-off, and new base.', 'Removal is forced only by a design conflict or hazard; those become priced scope, the rest stay alternates.'],
    gate: [g('GATE-DEM-1', 'every candidate defaults to retain and lists conditions to remove'), g('GATE-DEM-2', 'no removal is recommended without evidence and approval')],
    owner_inputs: ['When SilverScapes recommends replacing vs overlaying concrete'], principles: [2, 3, 5] },
];
AG.push(...NEW);

// ---------------- rewire consumers ----------------
add('site-analyst', ['public-site', 'photos', 'measurement-accuracy']);
add('constraints-agent', ['public-site']);
add('lead-designer', ['existing-verified', 'appetite', 'removal-candidates'], 'program');
add('lead-designer', ['existing-plan', 'access-context'], 'concept');
add('lead-designer', ['existing-plan', 'removal-candidates'], 'reconcile');
add('spatial-zoning-agent', ['existing-plan', 'access-context']);
add('circulation-agent', ['existing-plan', 'access-context']);
add('climate-microclimate-analyst', ['public-site'], 'climate-zone-advisor');
add('climate-microclimate-analyst', ['public-site', 'existing-trees'], 'sun-microclimate-analyst');
add('soil-grading-drainage-agent', ['public-site']);
add('hardscape-designer', ['existing-plan']);
add('retaining-wall-terrace-designer', ['existing-plan']);
add('planting-designer', ['existing-trees']);
add('tree-shrub-specialist', ['existing-trees']);
add('lawn-turf-specialist', ['existing-trees']);
add('irrigation-designer', ['existing-plan']);
add('design-reviewer', ['existing-plan']);
add('takeoff-agent', ['demolition', 'removal-candidates']);
add('cost-build-agent', ['demolition'], 'labor-equipment-pricing');
add('estimate-agent', ['appetite', 'removal-candidates']);
add('presentation-agent', ['existing-render', 'existing-verified']);
add('proposal-agent', ['existing-verified', 'removal-candidates']);
add('portal-composer-agent', ['existing-render', 'existing-verified', 'public-data-sources', 'removal-candidates']);

// master-planner and pencil-renderer: two modes
{
  const mp = get('master-planner'); mp.produces = ['existing-plan', 'master-plan'];
  mp.stages = [{ name: 'existing', consumes: ['site', 'existing-trees', 'existing-hardscape', 'access-context'], produces: ['existing-plan'] }, { name: 'proposed', consumes: ['design-decisions', 'hardscape', 'retaining', 'planting', 'trees-shrubs', 'perennials', 'turf', 'irrigation', 'lighting', 'water-fire', 'structures', 'recreation', 'site', 'zoning', 'existing-plan', 'removal-candidates'], produces: ['master-plan'] }];
  mp.consumes = [...new Set(mp.stages.flatMap((s) => s.consumes))].filter((c) => !mp.produces.includes(c));
  mp.summary = 'Compiles geometry. First it compiles the as-is plan (what exists, with provenance); after design it compiles the master plan with every existing object marked retain or remove. Drawing, takeoff, and price all read these files.';
  mp.procedure = ['EXISTING: merge site, existing trees, concrete, fences, and access notes into the as-is plan with method and tolerance per object.', 'PROPOSED: merge all design layers and the as-is objects; mark each existing object retain or remove-required with its reason.', 'Compute areas, lengths, and counts with the script (no arithmetic by the model).', 'Reject objects outside the lot, without a catalog id (new work), or overlapping a retained existing object.'];
  mp.gate = [...mp.gate, g('GATE-MST-3', 'every existing object has provenance (method, tolerance) and a disposition'), g('GATE-MST-4', 'no new object overlaps a retained existing object')];
  const pr = get('pencil-renderer'); pr.produces = ['existing-render', 'render'];
  pr.stages = [{ name: 'as-is', consumes: ['existing-plan', 'style'], produces: ['existing-render'] }, { name: 'proposed', consumes: ['master-plan', 'style'], produces: ['render'] }];
  pr.consumes = ['existing-plan', 'master-plan', 'style'];
  pr.summary = 'Draws the plan in colored pencil from style tokens: first the as-is drawing (existing items condition-coded, approximate edges dashed), then the proposed plan (retained items light, removals hatched, new work in full color). Deterministic: same input, same drawing.';
  pr.procedure = ['AS-IS: draw only existing objects, condition-coded, with dashed edges where only aerial-traced.', 'PROPOSED: draw retained existing lightly, removals hatched, then new work.', 'Run scripts/lib/pencil-render.mjs; write SVG; never invent objects.'];
  pr.gate = [...pr.gate, g('GATE-PNC-3', 'the as-is drawing has one element per as-is object and a provenance legend')];
}
// existing-conditions gates referencing existing-plan in other agents
get('design-reviewer').gate.push(g('GATE-DRV-3', 'no new object overlaps a retained existing object; every removal has a reason'));
get('estimate-agent').gate.push(g('GATE-EST-3', 'alternates are priced separately and are not included in any tier total'));
get('takeoff-agent').gate.push(g('GATE-TKO-2', 'demolition lines exist only for existing objects marked remove or alternate'));

// order: place new squad agents after intake in roster order for readability
export const AGENTS = AG;
