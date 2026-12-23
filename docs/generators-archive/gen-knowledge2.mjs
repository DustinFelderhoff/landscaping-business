// Adds existing-conditions knowledge: demolition, measurement accuracy, rubrics, shot list, tested public data sources.
import { mkdirSync, writeFileSync } from 'node:fs';
const R = 'C:/Users/dusti/dev/landscaping-business/';
const W = (p, o) => { mkdirSync(R + p.split('/').slice(0, -1).join('/'), { recursive: true }); writeFileSync(R + p, JSON.stringify(o, null, 2) + '\n'); };

const A = (unit, h, why) => ({ unit, crew_hr_per_unit: h, basis: 'assumed', rationale: why });
W('knowledge/demolition.json', {
  $comment: 'site-operations-cost-agent. Removal and demolition production and disposal. ALL ASSUMED planning values (no SilverScapes history, no published Casper tipping fees); owner-led. Never used to price anything unless an existing element is marked for removal.',
  schema: 1, status: 'assumed', confidence: 'low',
  assemblies: {
    'ASM-CONC-DEMO': A('sqft', 0.05, 'break out, load: 4 in unreinforced slab with skid steer and breaker'),
    'ASM-TREE-REMOVE-S': A('each', 3, 'tree up to 8 in trunk: fell, limb, chip/haul'),
    'ASM-TREE-REMOVE-M': A('each', 8, 'tree 8-16 in trunk: crew, rigging, chipper'),
    'ASM-TREE-REMOVE-L': A('each', 20, 'tree over 16 in trunk: likely arborist subcontract [CONFIRM]'),
    'ASM-STUMP': A('each', 1.5, 'stump grinder setup and grind (per stump, mid size)'),
    'ASM-FENCE-PANEL': A('each', 0.75, 'temporary removal and re-hang of one fence panel for machine access'),
  },
  assembly_equipment: { 'ASM-CONC-DEMO': { equipment: 'EQP-SKID', hr_per_unit: 0.02 }, 'ASM-TREE-REMOVE-S': { equipment: 'EQP-DUMP', hr_per_unit: 1 }, 'ASM-TREE-REMOVE-M': { equipment: 'EQP-DUMP', hr_per_unit: 3 }, 'ASM-TREE-REMOVE-L': { equipment: 'EQP-DUMP', hr_per_unit: 8 }, 'ASM-STUMP': { equipment: 'EQP-DUMP', hr_per_unit: 0.5 } },
  disposal: { concrete_bulking_factor: 1.5, concrete_tipping_usd_per_cuyd: 25, brush_cuyd_per_tree: { S: 3, M: 8, L: 20 }, note: 'Concrete bulks about 1.5x when broken. Tipping fees are placeholders. Crushed concrete may be reused as base if the owner approves.' },
  tree_size_class: { S: { trunk_in_max: 8 }, M: { trunk_in_max: 16 }, L: { trunk_in_max: 999 } },
  owner_inputs: ['Actual concrete demo and tree removal crew-hours', 'Landfill/concrete recycler fees', 'Which tree work is subcontracted to an arborist'],
});

W('knowledge/measurement-accuracy.json', {
  $comment: 'verification-agent. How far each measurement method can be trusted. Tolerances drive the price tolerance band and which facts need field verification. NAIP values derive from its published pixel size; every other value is ASSUMED and UNCALIBRATED until a pilot compares public/photo measurements to tape measurements on real lots (principle 6/7).',
  schema: 1, status: 'uncalibrated',
  methods: {
    'parcel-line': { edge_tolerance_ft: null, basis: 'tax-map parcel layer; not a survey. Tolerance unknown until calibrated', usable_for: ['lot shape', 'approximate frontage'], not_usable_for: ['final quantities', 'fence or setback decisions'] },
    'naip-trace': { edge_tolerance_ft: 2, basis: 'derived: NAIP pixel about 0.3-0.6 m (1-2 ft); one pixel per edge', usable_for: ['house footprint', 'large canopy', 'large flatwork outline'], not_usable_for: ['condition', 'fences', 'steps', 'small features'] },
    'county-ortho-3in': { edge_tolerance_ft: 0.5, basis: 'assumed from 3-6 in county/city ortho; access and license not yet confirmed', usable_for: ['flatwork outline', 'tree canopy', 'fence lines'], not_usable_for: ['condition'] },
    'client-photo-scaled': { edge_tolerance_ft: 1, basis: 'assumed: scaled from a known reference object', usable_for: ['condition grading', 'presence of features'], not_usable_for: ['final quantities'] },
    'tape-measure': { edge_tolerance_ft: 0.1, basis: 'assumed', usable_for: ['all quantities'], not_usable_for: [] },
    'laser-or-wheel': { edge_tolerance_ft: 0.1, basis: 'assumed', usable_for: ['all quantities'], not_usable_for: [] },
  },
  rules: ['A quantity from a method with edge tolerance above 0.5 ft cannot appear in a firm quote.', 'Price tolerance = recomputed price with each edge moved by the method tolerance (script), never an invented percentage.'],
  calibration: { status: 'not started', plan: 'Measure 3 pilot lots with tape and compare to naip-trace and photo-scaled; write observed error here.' },
});

W('knowledge/concrete-rubric.json', {
  $comment: 'existing-hardscape-agent (rubric stage). Condition grades for existing concrete. Thresholds are common published guidance treated as ASSUMED until the owner sets SilverScapes standards.',
  schema: 1, status: 'assumed',
  grades: { A: 'sound: hairline cracks only, drains away from house, no trip hazard', B: 'fair: minor cracking or scaling, cosmetic only', C: 'poor: cracks wider than 1/4 in or offset, localized settlement, ponding', D: 'failed: heaved, broken, or settled more than 1/2 in, active trip hazard' },
  criteria: ['crack width', 'vertical offset between slabs (trip hazard)', 'settlement or heave', 'spalling/scaling', 'drainage direction and ponding', 'thickness (unknown unless a broken edge is visible)'],
  default_disposition: 'retain',
  removal_requires: ['grade D, or grade C with a design conflict or client request', 'evidence: photos or measurements stored in photos artifact', 'client approval', 'priced delta shown as an alternate'],
  options: ['retain', 'repair (patch, slab jack)', 'resurface or overlay', 'remove and replace', 'remove and landscape', 'remove and reuse crushed as base'],
  owner_inputs: ['SilverScapes standard for when concrete is replaced vs overlaid', 'Whether crushed concrete is reused as base'],
});
W('knowledge/tree-rubric.json', {
  $comment: 'existing-trees-agent (rubric stage). Tree condition and protection rules; thresholds ASSUMED until an arborist or the owner sets them.',
  schema: 1, status: 'assumed',
  grades: { A: 'healthy, good structure', B: 'fair: minor deadwood or lean', C: 'declining: dieback, decay, or poor structure', D: 'dead or hazardous' },
  default_disposition: 'retain',
  removal_requires: ['grade D, or grade C with a design conflict or client request', 'ownership confirmed (not a neighbor or public tree)', 'local tree-removal rules checked [CONFIRM]', 'client approval'],
  protection: { root_zone_radius_ft_per_trunk_in: 1, note: 'common guidance: about 1 ft of radius per inch of trunk diameter; no cut, fill, or trenching inside it' },
  owner_inputs: ['Arborist partner and the point where work goes to an arborist (website says trees up to 15 ft are serviced in-house)'],
});

W('knowledge/photo-shot-list.json', {
  $comment: 'photo-intake-agent (protocol stage). Photos the client or estimator provides. Their own photos only: Google Maps and Street View screenshots are NOT accepted as pipeline inputs (see knowledge/public-data-sources.json).',
  schema: 1, status: 'proposed',
  required: [
    { id: 'P01', view: 'whole back yard from the back door, panning left to right (4-6 photos)', why: 'layout, slope, existing features' },
    { id: 'P02', view: 'each existing concrete area, close-up with a tape or 12-inch ruler laid beside it', why: 'condition grade and a scale reference' },
    { id: 'P03', view: 'each tree: whole tree, trunk, and any damage', why: 'species, size, health, removal decision' },
    { id: 'P04', view: 'every gate and the narrowest path from the street or alley to the yard, with a tape across it', why: 'machine and material access' },
    { id: 'P05', view: 'the alley or the view beyond the back fence', why: 'exposure, privacy, view' },
    { id: 'P06', view: 'each side fence and the neighboring yards', why: 'privacy and ownership' },
    { id: 'P07', view: 'hose bibs, electric outlets, gas meter, AC pad, existing sprinklers', why: 'utilities and existing systems' },
    { id: 'P08', view: 'the house wall and the back door steps', why: 'door positions and grade at the house' },
  ],
  optional: [{ id: 'O01', view: 'a 60-second video walk of the yard', why: 'catches what stills miss' }, { id: 'O02', view: 'photos of inspiration images the client likes', why: 'style' }],
  rules: ['Each photo records capture date, who took it, and what reference scale (if any) appears.', 'No measurement is taken from a photo without a reference object.'],
});

W('knowledge/public-data-sources.json', {
  $comment: 'public-site-data-agent (catalog stage). Sources tested live on 2026-12-22 against a neutral public address (Casper city offices), not a client or project address. Run scripts/fetch-public-site.mjs to use them.',
  schema: 1, tested: '2026-12-22', test_address: '200 N David St, Casper, WY (public building)',
  sources: [
    { id: 'geocode', name: 'US Census Geocoder', url: 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress', gives: 'lat/lon from an address', cost: 'free, no key', test: 'ok', accuracy: 'address range interpolation' },
    { id: 'parcel', name: 'Wyoming State Lands statewide parcels (Parcels2025)', url: 'https://gis2.statelands.wyo.gov/arcgis/rest/services/oslisde/Parcels2025/MapServer/0', gives: 'parcel polygon, parcel number, owner, site address, legal description, assessed value, land area', cost: 'free, no key', test: 'ok (metadata fast; point query slow, up to about 90 s)', accuracy: 'tax-map, not a survey; no building data in this layer' },
    { id: 'naip', name: 'USGS/USDA NAIP aerial imagery', url: 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer', gives: 'aerial photo, about 0.3-0.6 m pixels, 2-3 years old', cost: 'free, public domain', test: 'ok (returned a JPEG)', accuracy: 'shows buildings, parking, tree canopy blobs; cannot show concrete condition, fences, steps, small plantings' },
    { id: 'elevation', name: 'USGS 3DEP elevation point service', url: 'https://epqs.nationalmap.gov/v1/json', gives: 'ground elevation at a point (1 m resolution)', cost: 'free, no key', test: 'ok (5125 ft at the test point)', accuracy: 'good for slope direction and rough grade; not a topo survey' },
    { id: 'soil', name: 'NRCS SSURGO via Soil Data Access', url: 'https://sdmdataaccess.nrcs.usda.gov/Tabular/post.rest', gives: 'soil map unit, drainage class', cost: 'free, no key', test: 'ok (urban land complex at the test point)', accuracy: 'general; urban land is often disturbed; needs a soil test' },
    { id: 'flood', name: 'FEMA National Flood Hazard Layer', url: 'https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28', gives: 'flood zone', cost: 'free, no key', test: 'ok (zone X)', accuracy: 'regulatory flood zone only' },
    { id: 'footprints', name: 'OpenStreetMap buildings (Overpass)', url: 'https://overpass-api.de/api/interpreter', gives: 'building outlines', cost: 'free (ODbL attribution)', test: 'ok', accuracy: 'varies; verify against NAIP' },
    { id: 'casper-gis', name: 'City of Casper GIS REST (maps.casperwy.gov)', url: 'https://maps.casperwy.gov/arcgis/rest/services', gives: 'city layers (zoning, utilities)', cost: 'public', test: 'FAILED (server error on the service root; use the GeoSMART viewer or ask the GIS office)', accuracy: 'unknown' },
    { id: 'county-ortho', name: 'Casper/Natrona 3-6 in orthoimagery, lidar, 1 ft contours (EagleView contract)', url: 'https://oilcity.news/community/city/2025/04/01/city-contracts-with-eagleview-for-geographic-imaging-tech-services/', gives: 'much higher-resolution aerial and contours', cost: 'unknown', test: 'not tested; access and license for contractors unknown', accuracy: 'best public-sector option if SilverScapes can use it [CONFIRM with the county/city GIS office]' },
  ],
  not_allowed_as_pipeline_inputs: [
    { source: 'Google Street View and Google aerial/satellite', why: 'Google Maps Platform terms (as read 2026-12-22): no caching or storing Maps content, no screenshots of Street View, no tracing or digitizing from imagery, no 3D/terrain models, no use to train or test AI. Staff may look at it live as a human reference only. Have this reviewed before relying on it.' },
  ],
  alternatives: [
    { id: 'client-photos', note: 'Client-owned photos and a video walk: best source for the backyard and free of third-party terms.' },
    { id: 'site-visit', note: 'Estimator visit with tape, laser, or wheel; optional drone flight (FAA Part 107) or phone scan.' },
    { id: 'mapillary', note: 'Open street-level imagery (CC BY-SA); coverage follows contributors and may not exist for a given street; share-alike needs review.' },
    { id: 'nearmap-eagleview', note: 'Paid high-resolution aerial with APIs and measurement tools; confirm Casper coverage and license before relying on it.' },
  ],
});
console.log('knowledge2 written');
