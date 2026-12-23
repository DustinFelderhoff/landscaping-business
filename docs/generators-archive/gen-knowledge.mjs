// One-time scaffold: writes knowledge/*.csv|json from compact data. Run from repo root.
import { mkdirSync, writeFileSync } from 'node:fs';
const R = 'C:/Users/dusti/dev/landscaping-business/';
const W = (p, s) => { mkdirSync(R + p.split('/').slice(0, -1).join('/'), { recursive: true }); writeFileSync(R + p, s); };
const csv = (rows, cols) => [cols.join(','), ...rows.map(r => cols.map(c => { const v = r[c] ?? ''; return /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v; }).join(','))].join('\n') + '\n';
const D = '2026-12-22';

// ---- suppliers (real businesses surfaced by public search; no private data) ----
const suppliers = [
  ['SUP-HD-CSP', 'The Home Depot (Casper garden center)', 'retailer', 'Casper, WY', 'https://homedepot.com/l/Casper/WY/Casper/82609/6001/garden-center', 'pavers; wall block; irrigation; lighting; edging; fire pit rings; pergola kits', 'Address on store page: 4900 E 2nd St. Online prices vary by store.', 'https://homedepot.com/l/Casper/WY/Casper/82609/6001/garden-center'],
  ['SUP-LOWES', "Lowe's", 'retailer', 'national (Casper store not verified)', 'https://www.lowes.com', 'edging; kits; fabric', 'Casper store availability not verified.', 'https://www.lowes.com/pl/landscaping/edging/landscape-edging/easyflex/4294612583-1993523422'],
  ['SUP-RAINBIRD', 'Rain Bird online store', 'manufacturer-direct', 'online', 'https://store.rainbird.com', 'irrigation valves; drip tubing; rotors', 'Ships to Wyoming; shipping not priced.', 'https://store.rainbird.com/valves.html?cat=16&p=2'],
  ['SUP-ACE', 'Ace Hardware (online)', 'retailer', 'online', 'https://www.acehardware.com', 'irrigation', 'Listing seen for Rain Bird 5004.', 'https://www.acehardware.com/p/7539471'],
  ['SUP-EARTHSTONE', 'Earthstone Rock', 'quarry-direct', 'Arizona (online)', 'https://earthstonerock.com', 'flagstone (Arizona buff)', 'Regional proxy; not a Casper supplier.', 'https://earthstonerock.com/Arizona-Buff-Flagstone-Prices-p/fgst106.htm'],
  ['SUP-AGGSUP', 'Aggregate Supply Co.', 'aggregate-yard', 'Casper, WY', 'https://hellogravel.com/locations/wyoming/casper-82601/', 'gravel; sand; rock', 'Named as a Casper supplier on Hello Gravel; prices not published.', 'https://hellogravel.com/locations/wyoming/casper-82601/'],
  ['SUP-CSG', 'Casper Sand & Gravel', 'aggregate-yard', 'Casper, WY', 'https://hellogravel.com/locations/wyoming/casper-82601/', 'gravel; sand', 'Named as a Casper supplier on Hello Gravel; prices not published.', 'https://hellogravel.com/locations/wyoming/casper-82601/'],
  ['SUP-BIGHORN', 'Big Horn Materials', 'aggregate-yard', 'Casper, WY', 'https://hellogravel.com/locations/wyoming/casper-82601/', 'gravel; sand', 'Named as a Casper supplier on Hello Gravel; prices not published.', 'https://hellogravel.com/locations/wyoming/casper-82601/'],
  ['SUP-WYPLANT', 'Wyoming Plant Company', 'nursery', 'Casper, WY', 'https://wyoextension.org/specialty-crop/directory/wyoming-plant-company/', 'trees; shrubs; perennials', 'Listed in UW Extension directory; phone 307-262-2963 per that listing. No prices published.', 'https://wyoextension.org/specialty-crop/directory/wyoming-plant-company/'],
  ['SUP-PLATTE', 'Platte Valley Nursery', 'nursery', 'Casper area, WY', 'https://startpage.mapquest.com/us/wyoming/platte-valley-nursery-360370142', 'trees; shrubs; perennials; annuals', 'Phone 307-277-6307 per directory listing. No prices published.', 'https://startpage.mapquest.com/us/wyoming/platte-valley-nursery-360370142'],
  ['SUP-JOHNNY', 'Johnny Appleseed', 'nursery', 'Casper, WY', 'https://caspercowboy.com/local-experts/johnny-appleseed/', 'bedding plants; perennials', 'Local grower profile. No prices published.', 'https://caspercowboy.com/local-experts/johnny-appleseed/'],
  ['SUP-SOD', 'Regional turf growers (to be identified)', 'sod-farm', 'WY/CO', '', 'sod', '[CONFIRM: owner to name preferred sod farm]. Colorado retailer listing used as a proxy.', 'https://rivendelldistribution.com/blogs/news/cost-of-sod-guide'],
];
W('knowledge/suppliers.csv', csv(suppliers.map(s => ({ supplier_id: s[0], name: s[1], type: s[2], city_state: s[3], url: s[4], categories: s[5], notes: s[6], source_url: s[7] })), ['supplier_id', 'name', 'type', 'city_state', 'url', 'categories', 'notes', 'source_url']));

// ---- materials + online prices ----
// [id, category, name, spec, unit, price(null=needs-quote), supplier, basis, conf, source_url, note, tag, labor_assembly, waste_class, conversion]
const M = [
  ['MAT-FLG-001', 'hardscape', 'Flagstone, irregular patio (buff sandstone)', '1.25-1.75 in thick, irregular', 'ton', 420, 'SUP-EARTHSTONE', 'cost-guide-average', 'low', 'https://earthstonerock.com/Arizona-Buff-Flagstone-Prices-p/fgst106.htm', 'Arizona buff list $449/ton ($379.99 sale); 2026 guide average ~$420 delivered. Regional proxy, not a Casper quote.', 'hardscape', 'ASM-FLG-SET', 'flagstone', '1 ton ~ 65 sq ft (Colorado red distributor figure)'],
  ['MAT-PAV-001', 'hardscape', 'Concrete Holland paver 8x4x2.25 in', 'Oldcastle/Pavestone Holland, charcoal', 'sqft', 5.72, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://homedepot.com/p/Oldcastle-8-in-L-x-4-in-W-x-2-25-in-H-60-mm-Charcoal-Antiqued-Concrete-Holland-Pavers-Pallet-540-Piece-120-sq-ft-Pallet-10101328/314130671', 'Per sq ft; pallet price $679 for 120 sq ft shown in search summary (not re-verified on live page).', 'hardscape', 'ASM-PAV-SET', 'pavers', ''],
  ['MAT-BLD-001', 'hardscape', 'Boulders, landscape (assorted 2-4 ft)', 'natural rock, delivered', 'ton', 350, 'SUP-AGGSUP', 'cost-guide-midpoint', 'low', 'https://www.homeadvisor.com/cost/landscape/river-rock-stone-prices', 'National range $100-$600/ton; midpoint used. Casper quote needed.', 'hardscape', 'ASM-BLD-SET', 'boulders', '1 boulder 2-3 ft ~ 0.4-0.8 ton'],
  ['MAT-RWB-001', 'hardscape', 'Retaining wall block, small (4x11.75x6.75 in)', 'Pavestone RockWall small', 'each', 2.05, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/p/Pavestone-RockWall-Small-4-in-x-11-75-in-x-6-75-in-Yukon-Concrete-Retaining-Wall-Block-87550/204643744', '$2.28 single; $2.05 at 144+. Pallet of 144 ~ 46.5 sq ft face.', 'hardscape', 'ASM-WALL-SET', 'blocks', ''],
  ['MAT-BASE-001', 'hardscape', 'Compacted base, 3/4 in minus crusher run', 'delivered bulk', 'ton', 35, 'SUP-AGGSUP', 'assumed', 'low', 'https://m.homeyou.com/wy/pea-gravel-casper-costs', 'No published Casper price found. Anchored on Casper pea gravel est. $40-45/ton; crusher run typically lower. OWNER TO REPLACE.', 'hardscape', 'ASM-BASE-PREP', 'gravel', '1 cu yd ~ 1.4 ton compacted ~ 1.2'],
  ['MAT-SND-001', 'hardscape', 'Bedding sand, coarse', 'delivered bulk', 'ton', 40, 'SUP-AGGSUP', 'assumed', 'low', 'https://m.homeyou.com/wy/pea-gravel-casper-costs', 'Assumed near Casper pea gravel $40-45/ton. OWNER TO REPLACE.', 'hardscape', 'ASM-BASE-PREP', 'gravel', ''],
  ['MAT-GRV-001', 'hardscape', 'Pea gravel', 'delivered bulk', 'cuyd', 32.5, 'SUP-AGGSUP', 'estimator-range', 'medium', 'https://m.homeyou.com/wy/pea-gravel-casper-costs', 'Casper estimate $30-$35/cu yd (HomeYou). Aggregator estimate, not a supplier quote.', 'hardscape', 'ASM-ROCK-SPREAD', 'gravel', ''],
  ['MAT-RCK-001', 'hardscape', 'Decorative rock (crushed/river), 1-3 in', 'delivered bulk', 'ton', 90, 'SUP-AGGSUP', 'cost-guide-midpoint', 'low', 'https://www.homeadvisor.com/tloc/Mills-WY/Landscape-Soil-Sand-and-Rock-Delivery', 'National range $70-$110/ton; midpoint used.', 'hardscape', 'ASM-ROCK-SPREAD', 'gravel', '1 ton ~ 80-100 sq ft at 2 in'],
  ['MAT-DG-001', 'hardscape', 'Decomposed granite', 'delivered bulk', 'ton', 60, 'SUP-AGGSUP', 'cost-guide-midpoint', 'low', 'https://www.homeadvisor.com/tloc/Mills-WY/Landscape-Soil-Sand-and-Rock-Delivery', 'National range $40-$80/ton.', 'hardscape', 'ASM-ROCK-SPREAD', 'gravel', ''],
  ['MAT-FAB-001', 'site', 'Woven landscape fabric', '4 ft x 100 ft roll', 'sqft', 0.1, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found in search. OWNER TO REPLACE.', 'site', 'ASM-FABRIC', 'fabric', ''],
  ['MAT-EDG-001', 'hardscape', 'Steel landscape edging, 14 ga black, 8 ft', 'Vigoro/Colmet', 'lf', 3.25, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/b/Outdoors-Garden-Center-Landscaping-Supplies-Landscape-Edging-Metal-Edging/Black/Edging/N-5yc1vZciasZ1z0vm5iZ1z0w0l1', '$25.97 per 8 ft section = $3.25/lf.', 'hardscape', 'ASM-EDGE-SET', 'edging', ''],
  ['MAT-EDG-002', 'hardscape', 'Pound-in plastic edging, 20 ft roll', 'EasyFlex-style, 4.5 in', 'lf', 1.7, 'SUP-LOWES', 'retail-shelf', 'medium', 'https://www.lowes.com/pl/landscaping/edging/landscape-edging/easyflex/4294612583-1993523422', '$33.98 per 20 ft roll = $1.70/lf.', 'hardscape', 'ASM-EDGE-SET', 'edging', ''],
  ['MAT-MLC-001', 'softscape', 'Bark mulch, dark brown fines', 'delivered bulk', 'cuyd', 35, 'SUP-AGGSUP', 'estimator-range', 'medium', 'https://www.homeyou.com/wy/mulch-casper-costs', 'Casper range $15-$65/cu yd; dark brown fines ~$35.', 'softscape', 'ASM-MULCH', 'mulch', '1 cu yd covers ~ 108 sq ft at 3 in'],
  ['MAT-SOL-001', 'softscape', 'Topsoil, screened', 'delivered bulk', 'cuyd', 54, 'SUP-AGGSUP', 'estimator-range', 'medium', 'https://m.homeyou.com/wy/topsoil-sand-and-fill-dirt-delivery-casper-costs', 'Casper average ~$54/cu yd; delivery $150-$600 per 10-15 yd load.', 'softscape', 'ASM-SOIL-AMEND', 'soil', ''],
  ['MAT-CMP-001', 'softscape', 'Compost', 'delivered bulk', 'ton', 16, 'SUP-AGGSUP', 'estimator-range', 'low', 'https://hellogravel.com/locations/wyoming/cheyenne-82001/topsoil/', 'Cheyenne figure $16/ton, not Casper, not confirmed current.', 'softscape', 'ASM-SOIL-AMEND', 'soil', ''],
  ['MAT-SOD-001', 'softscape', 'Sod, Kentucky bluegrass blend', 'pallet ~450 sq ft', 'sqft', 0.65, 'SUP-SOD', 'cost-guide-range', 'low', 'https://www.lawnstarter.com/blog/cost/sod-price', '2026 guide: $0.45-$0.90/sq ft for bluegrass; Colorado retail $1.25/sq ft; USDA wholesale West ~$0.32/sq ft. No Wyoming price found.', 'softscape', 'ASM-SOD-LAY', 'sod', ''],
  ['MAT-IRR-001', 'irrigation', 'Rotor head, Rain Bird 5004', '4 in pop-up, adjustable arc', 'each', 12.44, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/p/Rain-Bird-5000-Series-4-in-Pop-Up-Gear-Drive-Rotor-Sprinklers-with-Nozzle-Trees-12-Pack-Pro-Pack-5004-12-pack/303677982', '12-pack $149.23; single $21.07.', 'irrigation', 'ASM-IRR-HEAD', 'irrigation', ''],
  ['MAT-IRR-002', 'irrigation', 'PVC pipe, 1 in SCH 40, 10 ft', 'JM Eagle', 'lf', 1.35, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/p/JM-EAGLE-1-in-x-10-ft-PVC-Schedule-40-Plain-End-Pipe-531194/202280936', '$13.50 per 10 ft.', 'irrigation', 'ASM-IRR-PIPE', 'irrigation', ''],
  ['MAT-IRR-003', 'irrigation', 'Poly drip distribution tubing, 1/2 in, 500 ft', 'Rain Bird T63-500 class', 'lf', 0.118, 'SUP-RAINBIRD', 'retail-shelf', 'medium', 'https://store.rainbird.com/valves.html?cat=16&p=2', '$58.99/500 ft special. A Home Depot snippet showed $17.97 (garbled, unverified).', 'irrigation', 'ASM-IRR-DRIP', 'irrigation', ''],
  ['MAT-IRR-004', 'irrigation', 'Zone valve, 1 in', 'Rain Bird CP100 class', 'each', 41.57, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/p/Rain-Bird-1-in-FPT-Inline-Irrigation-Valve', 'Snippet partly garbled; verify on live page.', 'irrigation', 'ASM-IRR-VALVE', 'irrigation', ''],
  ['MAT-IRR-005', 'irrigation', 'Irrigation controller, 4-6 zone', 'smart/Wi-Fi', 'each', 120, 'SUP-HD-CSP', 'assumed', 'low', '', 'No Rain Bird 4-station price found; DIG solar unit $92.99 was the only controller seen. OWNER TO REPLACE.', 'irrigation', 'ASM-IRR-VALVE', 'irrigation', ''],
  ['MAT-IRR-006', 'irrigation', 'Drip emitter/fittings kit (per plant)', 'emitter, barb, stake', 'each', 2.5, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found. OWNER TO REPLACE.', 'irrigation', 'ASM-IRR-DRIP', 'irrigation', ''],
  ['MAT-IRR-007', 'irrigation', 'Backflow preventer, 1 in', 'PVB or RPZ per local code', 'each', 95, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found; [CONFIRM: Casper backflow requirement and device type].', 'irrigation', 'ASM-IRR-VALVE', 'irrigation', ''],
  ['MAT-IRR-008', 'irrigation', 'Valve box, 10 in round', 'plastic', 'each', 18, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found. OWNER TO REPLACE.', 'irrigation', 'ASM-IRR-VALVE', 'irrigation', ''],
  ['MAT-LGT-001', 'lighting', 'LED path light, low voltage', 'Hampton Bay Jemison class', 'each', 31.5, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://homedepot.com/p/Hampton-Bay-Jemison-85-Lumen-Low-Voltage-Black-Integrated-LED-Outdoor-Landscape-Path-Lights-6-pack-JAO1501L-2-6PK/309685279', '6-pack $189 = $31.50/fixture. Contractor-grade fixtures cost more; owner buys through pro lighting suppliers.', 'lighting', 'ASM-LGT-FIX', 'lighting', ''],
  ['MAT-LGT-002', 'lighting', 'LED spot/uplight, low voltage', 'aluminum spot', 'each', 31.67, 'SUP-HD-CSP', 'retail-shelf', 'low', 'https://www.homedepot.com/p/Adrinfly-12-Pack-Aluminum-LED-Landscape-Spotlights-with-300-Watt-Transformer-Waterproof-3000K-for-House-Yard-Garden-27HSA05295/335637548', '12-pack incl. transformer $379.99 = $31.67 per fixture (transformer bundled, so slight overcount).', 'lighting', 'ASM-LGT-FIX', 'lighting', ''],
  ['MAT-LGT-003', 'lighting', 'Transformer 300 W, timer + photocell', 'low voltage', 'each', 99.99, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/p/SenQWFa-300-Watt-Low-Voltage-Landscape-Transformer-with-2-Independent-Control-Output-Landscape-Lighting-Transformer-with-Timer-03728FPH007/335590881', 'Model HOSL05A $99.99 in search summary.', 'lighting', 'ASM-LGT-XFMR', 'lighting', ''],
  ['MAT-LGT-004', 'lighting', 'Low-voltage cable, 12 AWG', 'per ft', 'lf', 0.55, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found. OWNER TO REPLACE.', 'lighting', 'ASM-LGT-CABLE', 'lighting', ''],
  ['MAT-LGT-005', 'lighting', 'Cable connectors / waterproof splices', 'each', 'each', 1.5, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found.', 'lighting', 'ASM-LGT-CABLE', 'lighting', ''],
  ['MAT-FIR-001', 'feature', 'Fire pit steel ring insert, 36 in OD', '1.5 mm steel', 'each', 90.28, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://www.homedepot.com/p/VEVOR-Fire-Pit-Ring-36-in-Outer-or-30-in-Inner-Diameter-Fire-Pit-Insert-1-5-mm-Thickness-Fire-Ring-TGFXHKHC30X5DQCH1V0/330407699', 'Range seen $67-$199.', 'feature', 'ASM-FIRE-SET', 'blocks', ''],
  ['MAT-PRG-001', 'structure', 'Pergola kit, cedar 12x12 ft', 'Quality Built cedar', 'each', 3995, 'SUP-HD-CSP', 'retail-shelf', 'medium', 'https://homedepot.com/p/307781507', 'Other 12x12 cedar kits seen at $3,564 and $1,399. Installed typical guide $4,500-$8,000.', 'structure', 'ASM-PRG-ERECT', 'kits', ''],
  ['MAT-CON-001', 'structure', 'Concrete mix, 80 lb bag', 'for footings', 'each', 6.25, 'SUP-HD-CSP', 'assumed', 'low', '', 'No price found.', 'structure', 'ASM-PRG-ERECT', 'kits', ''],
  ['MAT-KIT-001', 'structure', 'Outdoor kitchen island (module kit)', 'custom', 'each', null, 'SUP-HD-CSP', 'needs-quote', 'none', '', 'Custom scope; no public price. Needs owner quote. Not in demo job.', 'structure', '', 'kits', ''],
  ['MAT-WTR-001', 'feature', 'Water feature kit (basin, pump, liner)', 'custom', 'each', null, 'SUP-HD-CSP', 'needs-quote', 'none', '', 'Custom scope; no public price. Needs owner quote. Not in demo job.', 'feature', '', 'kits', ''],
  ['MAT-SPT-001', 'recreation', 'Sport court / putting green surface', 'per sq ft', 'sqft', null, 'SUP-HD-CSP', 'needs-quote', 'none', '', 'Custom scope; no public price. Needs owner quote. Not in demo job.', 'recreation', '', 'kits', ''],
];
const matRows = M.map(m => ({ item_id: m[0], category: m[1], name: m[2], spec: m[3], unit: m[4], coverage_or_conversion: m[14], install_squad_tag: m[11], labor_assembly: m[12], waste_class: m[13], preferred_supplier_id: m[6], price_ref: m[0] }));
W('knowledge/materials.csv', csv(matRows, ['item_id', 'category', 'name', 'spec', 'unit', 'coverage_or_conversion', 'install_squad_tag', 'labor_assembly', 'waste_class', 'preferred_supplier_id', 'price_ref']));

// ---- plants ----
// [id, common, botanical, type, zone, h, w, sun, water, bloom_color, bloom_season, symbol, pencil_color, container, ref_price]
const P = [
  ['PLT-TRE-001', 'Colorado blue spruce', 'Picea pungens', 'tree', 2, 50, 20, 'sun', 'low-mod', '', '', 'conifer', '#4a7a86', '15 gal', 180],
  ['PLT-TRE-002', "Prairifire crabapple", 'Malus x Prairifire', 'tree', 3, 20, 20, 'sun', 'mod', 'magenta-pink', 'May', 'tree-canopy', '#a64b75', '15 gal', 165],
  ['PLT-TRE-003', 'Common hackberry', 'Celtis occidentalis', 'tree', 3, 45, 35, 'sun', 'low', '', '', 'tree-canopy', '#6f8f3a', '15 gal', 175],
  ['PLT-TRE-004', 'Shubert chokecherry', 'Prunus virginiana Shubert', 'tree', 2, 25, 18, 'sun-part', 'low-mod', 'white', 'May', 'tree-canopy', '#7b3f5a', '15 gal', 150],
  ['PLT-SHR-001', 'Potentilla', 'Dasiphora fruticosa', 'shrub', 2, 3, 4, 'sun', 'low', 'yellow', 'Jun-Sep', 'round', '#e6c42e', '5 gal', 42],
  ['PLT-SHR-002', 'Miss Kim lilac', 'Syringa pubescens subsp. patula Miss Kim', 'shrub', 3, 6, 5, 'sun', 'low-mod', 'lavender', 'Jun', 'round', '#9b86c9', '5 gal', 58],
  ['PLT-SHR-003', 'Gro-Low fragrant sumac', 'Rhus aromatica Gro-Low', 'shrub', 3, 2, 6, 'sun-part', 'low', '', '', 'mat', '#8a5a2b', '5 gal', 45],
  ['PLT-SHR-004', 'Slowmound mugo pine', 'Pinus mugo Slowmound', 'shrub', 2, 3, 5, 'sun', 'low', '', '', 'round', '#356b4a', '5 gal', 62],
  ['PLT-SHR-005', 'Sea Green juniper', 'Juniperus chinensis Sea Green', 'shrub', 4, 5, 6, 'sun', 'low', '', '', 'round', '#3f7f5e', '5 gal', 48],
  ['PLT-SHR-006', 'Diabolo ninebark', 'Physocarpus opulifolius Diabolo', 'shrub', 2, 8, 6, 'sun', 'low-mod', 'pink-white', 'Jun', 'round', '#6a2c4f', '5 gal', 55],
  ['PLT-SHR-007', 'Hansa rose', 'Rosa rugosa Hansa', 'shrub', 2, 4, 4, 'sun', 'mod', 'magenta', 'Jun-Aug', 'round', '#c23a72', '5 gal', 40],
  ['PLT-PER-001', 'Rocky Mountain penstemon', 'Penstemon strictus', 'perennial', 3, 2, 1.5, 'sun', 'low', 'blue-purple', 'Jun', 'spike', '#4f5fc4', '1 gal', 14],
  ['PLT-PER-002', 'Blanket flower', 'Gaillardia aristata', 'perennial', 3, 2, 2, 'sun', 'low', 'red-yellow', 'Jun-Sep', 'daisy', '#d6542b', '1 gal', 14],
  ['PLT-PER-003', 'Purple coneflower', 'Echinacea purpurea', 'perennial', 3, 3, 2, 'sun', 'low-mod', 'pink-purple', 'Jul-Sep', 'daisy', '#b04a8f', '1 gal', 15],
  ['PLT-PER-004', 'Russian sage', 'Perovskia atriplicifolia', 'perennial', 4, 4, 3, 'sun', 'low', 'blue-violet', 'Jul-Sep', 'spike', '#7a79c4', '2 gal', 24],
  ['PLT-PER-005', 'Moonshine yarrow', 'Achillea Moonshine', 'perennial', 3, 2, 2, 'sun', 'low', 'yellow', 'Jun-Aug', 'daisy', '#e8d34a', '1 gal', 14],
  ['PLT-PER-006', "Walker's Low catmint", 'Nepeta x faassenii Walkers Low', 'perennial', 3, 2, 3, 'sun', 'low', 'blue-lavender', 'Jun-Sep', 'mat', '#8a8fd6', '1 gal', 15],
  ['PLT-PER-007', 'May Night salvia', 'Salvia nemorosa May Night', 'perennial', 4, 2, 2, 'sun', 'low-mod', 'violet', 'Jun-Jul', 'spike', '#5a46b0', '1 gal', 14],
  ['PLT-PER-008', 'Autumn Joy sedum', 'Hylotelephium Herbstfreude', 'perennial', 3, 2, 2, 'sun', 'low', 'pink to rust', 'Aug-Oct', 'tuft', '#c4607a', '1 gal', 14],
  ['PLT-PER-009', 'Stella de Oro daylily', 'Hemerocallis Stella de Oro', 'perennial', 3, 1.5, 1.5, 'sun-part', 'mod', 'gold', 'Jun-Sep', 'tuft', '#f0b81c', '1 gal', 13],
  ['PLT-PER-010', 'Rocky Mountain columbine', 'Aquilegia caerulea', 'perennial', 3, 2, 1.5, 'part', 'mod', 'blue-white', 'May-Jun', 'tuft', '#6b8de3', '1 gal', 14],
  ['PLT-GRS-001', 'Blue avena grass', 'Helictotrichon sempervirens', 'grass', 4, 3, 3, 'sun', 'low', '', '', 'burst', '#7fa6b5', '1 gal', 16],
  ['PLT-GRS-002', 'Karl Foerster feather reed grass', 'Calamagrostis x acutiflora Karl Foerster', 'grass', 4, 5, 2, 'sun', 'mod', '', 'Jun-Oct', 'burst', '#b9a24a', '2 gal', 22],
  ['PLT-GRS-003', 'Blonde Ambition blue grama', 'Bouteloua gracilis Blonde Ambition', 'grass', 3, 2.5, 2, 'sun', 'low', '', 'Jul-Oct', 'burst', '#c9b25f', '1 gal', 16],
  ['PLT-GRS-004', 'Blaze little bluestem', 'Schizachyrium scoparium Blaze', 'grass', 3, 3, 2, 'sun', 'low', '', '', 'burst', '#a35a3a', '1 gal', 16],
];
const plantCols = ['plant_id', 'common_name', 'botanical_name', 'type', 'zone_min', 'mature_height_ft', 'mature_spread_ft', 'sun', 'water', 'soil_notes', 'bloom_color', 'bloom_season', 'pencil_symbol', 'pencil_color', 'container', 'source_url', 'retrieved', 'confidence', 'status'];
W('knowledge/plants.csv', csv(P.map(p => ({ plant_id: p[0], common_name: p[1], botanical_name: p[2], type: p[3], zone_min: p[4], mature_height_ft: p[5], mature_spread_ft: p[6], sun: p[7], water: p[8], soil_notes: 'tolerates alkaline, well-drained soil (verify per cultivar)', bloom_color: p[9], bloom_season: p[10], pencil_symbol: p[11], pencil_color: p[12], container: p[13], source_url: 'https://www.uwyo.edu/barnbackyard/resources/native-plants.html', retrieved: D, confidence: 'low', status: 'proposed' })), plantCols));

// ---- online-prices.csv (materials + plants) ----
const priceRows = [
  ...M.map(m => ({ item_id: m[0], name: m[2], unit: m[4], unit_price_usd: m[5] ?? '', supplier: m[6], source_url: m[9], retrieved: D, basis: m[7], region: /Casper|Cheyenne/.test(m[10]) ? 'wyoming' : 'national', confidence: m[8], status: m[5] == null ? 'needs-quote' : 'proposed', notes: m[10] })),
  ...P.map(p => ({ item_id: p[0], name: `${p[1]} (${p[13]})`, unit: 'each', unit_price_usd: p[14], supplier: 'SUP-WYPLANT', source_url: 'https://wyoextension.org/specialty-crop/directory/wyoming-plant-company/', retrieved: D, basis: 'assumed', region: 'wyoming', confidence: 'low', status: 'proposed', notes: 'No published Casper plant price found. Placeholder from typical retail nursery container ranges (agent knowledge, unverified). Call Wyoming Plant Co. 307-262-2963 / Platte Valley Nursery 307-277-6307 to replace.' })),
];
W('knowledge/online-prices.csv', csv(priceRows, ['item_id', 'name', 'unit', 'unit_price_usd', 'supplier', 'source_url', 'retrieved', 'basis', 'region', 'confidence', 'status', 'notes']));

const sources = [
  ['https://www.homeyou.com/wy/mulch-casper-costs', 'HomeYou', 'Mulch costs in Casper', 'mulch', 'Aggregator estimate; not a supplier quote.'],
  ['https://m.homeyou.com/wy/pea-gravel-casper-costs', 'HomeYou', 'Pea gravel costs in Casper', 'pea gravel; base anchors', 'Aggregator estimate.'],
  ['https://m.homeyou.com/wy/topsoil-sand-and-fill-dirt-delivery-casper-costs', 'HomeYou', 'Topsoil/sand delivery in Casper', 'topsoil', 'Aggregator estimate; delivery $150-$600/load.'],
  ['https://hellogravel.com/locations/wyoming/casper-82601/', 'Hello Gravel', 'Casper bulk supply', 'supplier names', 'Names Casper suppliers; no prices.'],
  ['https://www.homeadvisor.com/tloc/Mills-WY/Landscape-Soil-Sand-and-Rock-Delivery', 'HomeAdvisor', 'Landscape rock cost ranges', 'rock; boulders; DG', 'National ranges.'],
  ['https://earthstonerock.com/Arizona-Buff-Flagstone-Prices-p/fgst106.htm', 'Earthstone Rock', 'Arizona buff flagstone', 'flagstone', 'AZ quarry list $449/ton; not Casper.'],
  ['https://www.lawnstarter.com/blog/cost/sod-price', 'LawnStarter', 'Sod cost 2026', 'sod', 'National ranges; Colorado retailer $1.25/sq ft; USDA wholesale West ~$0.32/sq ft.'],
  ['https://www.homedepot.com/p/Rain-Bird-5000-Series-4-in-Pop-Up-Gear-Drive-Rotor-Sprinklers-with-Nozzle-Trees-12-Pack-Pro-Pack-5004-12-pack/303677982', 'The Home Depot', 'Rain Bird 5004 12-pack', 'rotors', 'Search-summary figure; verify live.'],
  ['https://www.homedepot.com/p/JM-EAGLE-1-in-x-10-ft-PVC-Schedule-40-Plain-End-Pipe-531194/202280936', 'The Home Depot', '1 in PVC SCH 40', 'pipe', 'Search-summary figure; verify live.'],
  ['https://store.rainbird.com/valves.html?cat=16&p=2', 'Rain Bird store', 'Drip tubing / valves', 'drip; valves', 'Special pricing at retrieval.'],
  ['https://homedepot.com/p/Hampton-Bay-Jemison-85-Lumen-Low-Voltage-Black-Integrated-LED-Outdoor-Landscape-Path-Lights-6-pack-JAO1501L-2-6PK/309685279', 'The Home Depot', 'LED path lights', 'lighting', 'Search-summary figure.'],
  ['https://www.homedepot.com/p/VEVOR-Fire-Pit-Ring-36-in-Outer-or-30-in-Inner-Diameter-Fire-Pit-Insert-1-5-mm-Thickness-Fire-Ring-TGFXHKHC30X5DQCH1V0/330407699', 'The Home Depot', 'Fire pit ring 36 in', 'fire pit', 'Search-summary figure.'],
  ['https://homedepot.com/p/307781507', 'The Home Depot', '12x12 cedar pergola', 'pergola', 'Search-summary figure.'],
  ['https://www.homedepot.com/p/Pavestone-RockWall-Small-4-in-x-11-75-in-x-6-75-in-Yukon-Concrete-Retaining-Wall-Block-87550/204643744', 'The Home Depot', 'Retaining wall block', 'wall block', 'Search-summary figure.'],
  ['https://wyoextension.org/specialty-crop/directory/wyoming-plant-company/', 'UW Extension directory', 'Wyoming Plant Company', 'plants', 'Directory listing; no prices.'],
  ['https://www.bls.gov/oes/current/oes373011.htm', 'U.S. BLS (OEWS)', 'Landscaping and groundskeeping workers', 'labor rate', 'Official Wyoming row not retrieved; third-party site cites $18.42/hr mean (May 2024).'],
  ['https://zamp.com/sales-tax-calculator/casper-wyoming', 'Zamp', 'Casper sales tax', 'tax', 'Third-party; Casper 5% vs 6% disagrees across sources.'],
].map(s => ({ url: s[0], publisher: s[1], title: s[2], retrieved: D, items_covered: s[3], reliability_notes: s[4], blocked: false }));
W('knowledge/online-prices.sources.json', JSON.stringify({ retrieved: D, method: 'websearch result summaries; individual product pages not all re-fetched', sources }, null, 2) + '\n');

// ---- availability ----
const avail = {
  $comment: 'availability-agent output. unknown:true means no evidence found; never guessed.',
  retrieved: D,
  entries: [
    { category: 'pavers, wall block, edging, irrigation parts, lighting, fire rings, pergola kits', supplier_id: 'SUP-HD-CSP', evidence: 'Home Depot product pages show store/ship availability that varies by store; some pages showed 0 in stock at the selected store (PVC 1 in x 10 ft, 1 in road base).', lead_days: null, unknown: true, source_url: 'https://homedepot.com/p/202280936' },
    { category: 'bulk gravel, sand, rock, topsoil, mulch', supplier_id: 'SUP-AGGSUP', evidence: 'Casper bulk suppliers named by Hello Gravel; delivery commonly available but no lead time published.', lead_days: null, unknown: true, source_url: 'https://hellogravel.com/locations/wyoming/casper-82601/' },
    { category: 'flagstone', supplier_id: 'SUP-EARTHSTONE', evidence: 'Arizona quarry-direct; freight to Wyoming not priced.', lead_days: null, unknown: true, source_url: 'https://earthstonerock.com/Arizona-Buff-Flagstone-Prices-p/fgst106.htm' },
    { category: 'trees, shrubs, perennials', supplier_id: 'SUP-WYPLANT', evidence: 'Local nursery; stock is seasonal. In Wyoming winter (Nov-Mar) plant stock and planting are limited by frozen ground.', lead_days: null, unknown: true, source_url: 'https://wyoextension.org/specialty-crop/directory/wyoming-plant-company/' },
    { category: 'sod', supplier_id: 'SUP-SOD', evidence: 'Sod is typically unavailable/uninstallable when ground is frozen; exact Wyoming farm schedule unknown.', lead_days: null, unknown: true, source_url: 'https://www.lawnstarter.com/blog/cost/sod-price' },
  ],
  seasonal_notes: ['Install window in Casper is roughly late spring to early fall; confirm with owner [CONFIRM]. Demo schedule assumes a spring start.', 'Plant and sod orders should be placed against the install window, not the quote date.'],
};
W('knowledge/availability.json', JSON.stringify(avail, null, 2) + '\n');

// ---- material-costs.json (normalized, by material-cost-agent) ----
const mc = { $comment: 'Normalized from knowledge/online-prices.csv by material-cost-agent. REFERENCE prices found online, not SilverScapes costs. Owner-supplied invoices (owner-decisions.jsonl) override rows.', schema: 1, produced_by: 'material-cost-agent', retrieved: D, status: 'proposed', items: {} };
for (const r of priceRows) mc.items[r.item_id] = { unit: r.unit, unit_cost: r.unit_price_usd === '' ? null : Number(r.unit_price_usd), basis: r.basis, confidence: r.confidence, status: r.status, supplier: r.supplier, source_url: r.source_url, retrieved: D };
W('knowledge/material-costs.json', JSON.stringify(mc, null, 2) + '\n');

// ---- waste factors ----
W('knowledge/waste-factors.json', JSON.stringify({ $comment: 'waste-factor-agent. Percent added to net quantity before ordering. ALL values are planning assumptions (industry-typical ranges), not SilverScapes history. Owner-led.', schema: 1, status: 'assumed', confidence: 'low', classes: {
  flagstone: { pct: 12, rationale: 'irregular stone cut/trim loss; typical guidance 10-15%' }, pavers: { pct: 7, rationale: 'cuts and breakage; typical 5-10%' }, boulders: { pct: 0, rationale: 'counted individually' }, blocks: { pct: 5, rationale: 'breakage/caps' },
  gravel: { pct: 8, rationale: 'compaction and spillage; base typically ordered 5-10% over' }, edging: { pct: 5, rationale: 'overlap/cuts' }, mulch: { pct: 5, rationale: 'settling and spread loss' }, soil: { pct: 5, rationale: 'settling' }, sod: { pct: 5, rationale: 'trimming; typical 5-10%' },
  fabric: { pct: 10, rationale: 'overlap' }, irrigation: { pct: 5, rationale: 'fittings and cuts' }, lighting: { pct: 5, rationale: 'cable slack and spares' }, kits: { pct: 0, rationale: 'single units' }, plants: { pct: 2, rationale: 'transplant loss allowance (warranty not modeled)' } },
  owner_inputs: ['Actual waste from past jobs by material class'] }, null, 2) + '\n');

// ---- labor ----
W('knowledge/labor-rates.json', JSON.stringify({ $comment: 'labor-rate-agent. Base wages are ASSUMED placeholders anchored on public wage data; SilverScapes payroll is unknown. Owner-led.', schema: 1, status: 'assumed', confidence: 'low', retrieved: D,
  anchor: { occupation: 'Landscaping and groundskeeping workers (SOC 37-3011)', wage_usd_hr_mean: 18.42, region: 'Wyoming', basis: 'Third-party site citing BLS OEWS May 2024; official Wyoming row not retrieved', source_url: 'https://www.bls.gov/oes/current/oes373011.htm' },
  roles: { laborer: { base_usd_hr: 18.42, basis: 'BLS anchor (third-party cite)' }, lead: { base_usd_hr: 26, basis: 'assumed premium over laborer' }, operator: { base_usd_hr: 28, basis: 'assumed; equipment operator' } },
  burden_pct: { value: 30, basis: 'assumed (payroll taxes, workers comp, insurance)' },
  crew: { name: 'standard install crew', composition: { lead: 1, laborer: 2, operator: 0 }, blended_billable_usd_hr: 'computed by scripts/lib/price-plan.mjs from roles x burden' },
  owner_inputs: ['Actual crew wages', 'Burden rate', 'Crew composition per task'] }, null, 2) + '\n');

const A = (u, h, rat) => ({ unit: u, crew_hr_per_unit: h, basis: 'assumed', rationale: rat });
W('knowledge/labor-production.json', JSON.stringify({ $comment: 'labor-production-agent. Crew-hours per unit of installed net quantity. ALL ASSUMED planning values (no SilverScapes job history available); confidence low; owner/past-job data replaces. Crew-hours = person-hours across the standard crew.', schema: 1, status: 'assumed', confidence: 'low', assemblies: {
  'ASM-FLG-SET': A('sqft', 0.38, 'dry-set irregular flagstone on compacted base incl. fitting; slower than pavers'),
  'ASM-PAV-SET': A('sqft', 0.16, 'paver laying incl. cuts, edge restraint excluded'),
  'ASM-BLD-SET': A('ton', 1.4, 'boulder placement with skid steer plus hand finishing'),
  'ASM-WALL-SET': A('each', 0.07, 'dry-stack small block with base and backfill'),
  'ASM-BASE-PREP': A('ton', 0.22, 'spread, screed, compact base/sand (plate compactor)'),
  'ASM-ROCK-SPREAD': A('ton', 0.6, 'spread and rake decorative rock'),
  'ASM-FABRIC': A('sqft', 0.004, 'roll out and pin'),
  'ASM-EDGE-SET': A('lf', 0.045, 'trench and set steel edging'),
  'ASM-MULCH': A('cuyd', 0.9, 'barrow and spread mulch'),
  'ASM-SOIL-AMEND': A('cuyd', 0.8, 'spread and till amendments'),
  'ASM-SOD-LAY': A('sqft', 0.011, 'grade finish, lay and roll sod'),
  'ASM-PLANT-1GAL': A('each', 0.12, 'dig and plant 1-2 gal'),
  'ASM-PLANT-5GAL': A('each', 0.35, 'dig and plant 5 gal shrub'),
  'ASM-PLANT-TREE': A('each', 1.5, 'dig, set, stake 15 gal tree'),
  'ASM-IRR-HEAD': A('each', 0.45, 'trench, install and adjust rotor'),
  'ASM-IRR-PIPE': A('lf', 0.03, 'trench and lay 1 in PVC with vibratory plow'),
  'ASM-IRR-DRIP': A('lf', 0.012, 'lay and pin drip tubing, add emitters'),
  'ASM-IRR-VALVE': A('each', 1.4, 'valve, box, wiring, controller, backflow share'),
  'ASM-LGT-FIX': A('each', 0.4, 'place, wire and aim fixture'),
  'ASM-LGT-XFMR': A('each', 1.0, 'mount and wire transformer'),
  'ASM-LGT-CABLE': A('lf', 0.01, 'trench and lay low-voltage cable'),
  'ASM-FIRE-SET': A('each', 5, 'ring, base, surround courses'),
  'ASM-PRG-ERECT': A('each', 24, '12x12 pergola: footings, posts, beams, rafters (3-person crew)'),
  'ASM-EXCAVATE': A('sqft', 0.012, 'strip and excavate to subgrade depth (see base-prep.json)'),
  'ASM-HAULOFF': A('cuyd', 0.35, 'load and haul spoils'),
}, owner_inputs: ['Crew-hours from past jobs per assembly', 'Crew size per task'] }, null, 2) + '\n');

W('knowledge/equipment.json', JSON.stringify({ $comment: 'equipment-agent. Rates ASSUMED/unsourced; owner-led. If the business owns equipment, enter internal cost rate rather than rental.', schema: 1, status: 'assumed', confidence: 'low', items: {
  'EQP-SKID': { name: 'Skid steer with operator-hour', usd_per_hr: 95, basis: 'assumed' },
  'EQP-PLATE': { name: 'Plate compactor', usd_per_hr: 18, basis: 'assumed' },
  'EQP-PLOW': { name: 'Vibratory pipe plow / trencher', usd_per_hr: 40, basis: 'assumed' },
  'EQP-DUMP': { name: 'Dump trailer + truck', usd_per_hr: 45, basis: 'assumed' } },
  assembly_equipment: { 'ASM-EXCAVATE': { equipment: 'EQP-SKID', hr_per_unit: 0.004 }, 'ASM-BLD-SET': { equipment: 'EQP-SKID', hr_per_unit: 0.35 }, 'ASM-BASE-PREP': { equipment: 'EQP-PLATE', hr_per_unit: 0.1 }, 'ASM-IRR-PIPE': { equipment: 'EQP-PLOW', hr_per_unit: 0.01 }, 'ASM-HAULOFF': { equipment: 'EQP-DUMP', hr_per_unit: 0.2 }, 'ASM-ROCK-SPREAD': { equipment: 'EQP-SKID', hr_per_unit: 0.15 } },
  owner_inputs: ['Owned vs rented', 'Hourly internal rates'] }, null, 2) + '\n');

W('knowledge/base-prep.json', JSON.stringify({ $comment: 'base-prep-agent. Construction-detail defaults used to derive base materials and excavation. Values are common published residential guidance (ICPI-style: ~4 in compacted base + 1 in bedding for pedestrian paving) treated as ASSUMED until the owner confirms SilverScapes details.', schema: 1, status: 'assumed', confidence: 'low', details: {
  flagstone_patio: { excavate_in: 7, base_in: 4, sand_in: 1, material_ids: ['MAT-BASE-001', 'MAT-SND-001'], fabric: true },
  paver_area: { excavate_in: 8, base_in: 6, sand_in: 1, material_ids: ['MAT-BASE-001', 'MAT-SND-001'], fabric: true },
  stepping_path: { excavate_in: 5, base_in: 3, sand_in: 1, material_ids: ['MAT-BASE-001', 'MAT-SND-001'], fabric: true },
  planting_bed: { excavate_in: 0, amend_in: 2, mulch_in: 3, material_ids: ['MAT-CMP-001', 'MAT-MLC-001'], fabric: false },
  sod_area: { excavate_in: 0, topsoil_in: 3, material_ids: ['MAT-SOL-001'] },
  boulder_terrace: { excavate_in: 12, base_in: 6, material_ids: ['MAT-BASE-001'], fabric: true },
  fire_pit_pad: { excavate_in: 8, base_in: 6, material_ids: ['MAT-BASE-001'] } },
  conversions: { base_ton_per_cuyd: 1.4, sand_ton_per_cuyd: 1.3, rock_sqft_per_ton_at_2in: 90, compost_ton_per_cuyd: 0.5, basis: 'assumed bulk densities' },
  owner_inputs: ['SilverScapes standard cross-sections per surface type', 'Frost-depth / expansive-soil practice for Casper'] }, null, 2) + '\n');

W('knowledge/disposal.json', JSON.stringify({ $comment: 'disposal-agent. Haul-off cost and tipping are ASSUMED; Casper landfill/transfer fees not retrieved. [CONFIRM] with owner.', schema: 1, status: 'assumed', confidence: 'low', rules: { spoils_cuyd_factor_vs_excavation: 1.25, tipping_usd_per_cuyd: 12, haul_trip_usd: 0, note: 'Hauling labor/equipment priced via ASM-HAULOFF; tipping fee here.' }, owner_inputs: ['Landfill tipping fees', 'Reuse of spoils on site'] }, null, 2) + '\n');
W('knowledge/mobilization.json', JSON.stringify({ $comment: 'mobilization-agent. ASSUMED. Service area from owner site: central Wyoming / Casper.', schema: 1, status: 'assumed', confidence: 'low', service_area: ['Casper, WY and surrounding central Wyoming (per website)'], rules: { base_usd: 350, per_phase_trip_usd: 85, equipment_haul_usd: 150, minimum_job_usd: 1500 }, note: 'Website small-project band starts at $1,500; used only as a minimum-job sanity floor.', owner_inputs: ['Trip charge', 'Minimum job size', 'Service radius'] }, null, 2) + '\n');
W('knowledge/markup.json', JSON.stringify({ $comment: 'markup-agent. ASSUMED placeholders: SilverScapes margin policy is unknown. Owner-led.', schema: 1, status: 'assumed', confidence: 'low', materials_pct: 15, labor_pct: 35, equipment_pct: 15, overhead_in_markup: true, rounding: 'nearest dollar on proposal totals; cents in detail', owner_inputs: ['Target gross margin', 'Overhead recovery', 'Markup by category'] }, null, 2) + '\n');
W('knowledge/contingency.json', JSON.stringify({ $comment: 'contingency-agent. ASSUMED. Pct of direct cost by site risk class.', schema: 1, status: 'assumed', confidence: 'low', classes: { low: 5, medium: 8, high: 12 }, drivers: ['slope/access', 'unknown utilities (811 not yet marked)', 'existing irrigation status', 'frozen ground / season'], owner_inputs: ['Historical overrun rates'] }, null, 2) + '\n');
W('knowledge/tax.json', JSON.stringify({ $comment: 'tax-agent. Sources disagree on Casper: 5% (4% state + 1% Natrona County) vs 6% (adds 1% city). Demo uses 5% on materials as a MODELING ASSUMPTION. [CONFIRM: rate and taxability of contractor materials with Wyoming Department of Revenue / owner CPA].', schema: 1, status: 'assumed', confidence: 'low', rate_pct: 5, alt_rate_pct: 6, applies_to: 'materials', sources: ['https://zamp.com/sales-tax-calculator/casper-wyoming', 'https://www.avalara.com/us/en/taxrates/state-rates/wyoming/counties/natrona-county.html', 'https://www.salestaxhandbook.com/wyoming/rates/casper', 'https://stripe.com/us/resources/more/wyoming-sales-tax-rate'], retrieved: D, owner_inputs: ['Tax treatment of materials vs services', 'Applicable local rate'] }, null, 2) + '\n');

// ---- capabilities ----
const cap = (id, name, cat, desc, scope) => ({ id, name, category: cat, description: desc, in_demo_scope: scope, source_url: 'https://silverscapeslandscaping.com/services' });
W('knowledge/capabilities.json', JSON.stringify({ $comment: 'capability-agent. Derived from the public website only (retrieved 2026-12-22). Not an owner-approved scope statement. [CONFIRM] with owner.', schema: 1, business: { name: 'SilverScapes Landscaping', location: 'Casper, WY', address: '308 N McKinley St, Casper, WY 82601', hours: 'Mon-Fri 8-5 (site); Google lists Sat too', phone_public: '307-315-3463', website: 'https://silverscapeslandscaping.com', started: 'about 10 years per website' }, status: 'proposed', retrieved: D,
  services: [
    cap('SVC-DESIGN', 'Design and Creation', 'design', 'Paid planning service producing landscape plans.', true),
    cap('SVC-IRR', 'Irrigation', 'install', 'New systems and upgrades; maintenance and winterization.', true),
    cap('SVC-SOFT', 'Landscape soft materials', 'install', 'Trees, shrubs, perennials, decorative plants, annuals, sod, mulch.', true),
    cap('SVC-HARD', 'Landscape hard materials', 'install', 'Pavers, flagstone, boulders, retaining walls, decorative rock, gravel and base course, edging and borders.', true),
    cap('SVC-LIGHT', 'Landscape lighting', 'install', 'Professional lighting manufacturers; low-voltage lighting.', true),
    cap('SVC-WATER-FIRE', 'Water features and fire pits', 'install', 'Naturally fitting water features and fire pits.', true),
    cap('SVC-PERGOLA', 'Pergolas', 'install', 'Multiple sizes and styles that match the design.', true),
    cap('SVC-KITCHEN', 'Outdoor kitchens', 'install', 'Designed for function, beauty and budget.', false),
    cap('SVC-PLAY', 'Play/sporting areas', 'install', 'Basketball, tennis, pickleball, putting greens, kid play areas.', false),
    cap('SVC-MAINT', 'Seasonal maintenance', 'maintenance', 'Clean-ups, trimming (trees to 15 ft), aeration/power raking, mowing, lawn treatments, weed prevention, irrigation maintenance.', false),
  ],
  published_price_bands: [ { id: 'small', usd_min: 1500, usd_max: 10000 }, { id: 'medium', usd_min: 10000, usd_max: 60000 }, { id: 'large', usd_min: 60000, usd_max: null } ],
  published_maintenance_rates_per_1000_sqft: { mowing: [10, 25], aeration: [20, 24], power_raking: [50, 60], fertilization: [15, 41.5], disease_prevention: [33, 40], herbicide: [20, 25], cleanup: [25, 80], trimming: [35, 130] },
  price_band_use: 'sanity guardrail only; never used to compute a price' }, null, 2) + '\n');

// ---- style ----
W('knowledge/style/style-references.json', JSON.stringify({ schema: 1, produced_by: 'style-reference-agent', retrieved: D, references: [ { id: 'REF-COLLAGE-1', url: 'https://storage.googleapis.com/msgsndr/CgvOgO3743xCjHf2CC1L/media/65f957524d78695697c2e6ac.jpeg', owner_provided: true, panels: [
  { id: 'plan-color-center', kind: 'plan view, colored pencil', observed: ['lawn rendered as light-green diagonal hatching on cream paper', 'curved planting bed with stippled multicolor perennials (red, orange, yellow, magenta, purple) over green', 'round clipped shrubs as dark circles with white highlights', 'wood deck as warm tan with long parallel plank lines', 'irregular flagstone as gray polygons with heavy dark joints', 'river-rock bed as overlapping dark ovals', 'pool as blue grid-lined rectangle', 'patio furniture as simple outlined shapes', 'outdoor kitchen as gray block with burner circles'] },
  { id: 'plan-color-top-left', kind: 'plan view, colored pencil (in progress)', observed: ['bold saturated greens and blues', 'tan patio', 'visible pencil strokes'] },
  { id: 'elevation-color-top-right', kind: 'perspective elevation, colored pencil', observed: ['pale yellow wash for house', 'rounded shrubs with yellow-green stroke texture', 'flagstone steps and path in orange-brown outlines'] },
  { id: 'elevation-graphite-left', kind: 'front elevation, graphite', observed: ['labeled plants (Aspen, Linden, Reed Grass)', 'hand lettering', 'crosshatched shading'] },
  { id: 'plan-graphite-bottom', kind: 'plan sketches, graphite', observed: ['star/burst plant symbols', 'numbered tape markers in blue, pink, yellow', 'sinuous bed edges', 'house labeled in hand lettering'] } ] } ] }, null, 2) + '\n');
W('knowledge/style/colored-pencil-style.json', JSON.stringify({ $comment: 'style-reference-agent output derived from the owner collage. Tokens are the contract pencil-render.mjs implements deterministically.', schema: 1, status: 'proposed', source_ref: 'REF-COLLAGE-1',
  paper: { fill: '#fbf5e6', grain: { type: 'feTurbulence', baseFrequency: 0.8, opacity: 0.08 } },
  line: { graphite: '#3b3b3b', widthFt: 0.12, jitterFt: 0.08, passes: 2, note: 'two slightly offset strokes imitate hand drawing' },
  hatch: { lawn: { angleDeg: 55, spacingFt: 0.55, color: '#8fbf4d', width: 0.07, base: '#e7f1c9' }, bed: { base: '#d9e6b8', stipple: true }, patio: { base: '#c9c3b4', joint: '#4a4540', jointWidth: 0.1 }, gravel: { base: '#d8cfba', speck: '#8d8573' }, mulch: { base: '#c9a679', speck: '#7a5a34' } },
  symbols: { 'tree-canopy': 'cloud of 7 overlapping circles + trunk dot', conifer: 'radial spiked star', round: 'scalloped circle with highlight', mat: 'wide soft ellipse with hatch', spike: 'short vertical strokes in cluster', daisy: 'dot with 5 short petals', tuft: 'small fan of strokes', burst: 'star-burst of long thin strokes' },
  furniture: { table: 'outlined rectangle', chair: 'small rounded squares' },
  annotations: { font: "'Segoe Print','Bradley Hand','Comic Sans MS',cursive", sizeFt: 1.5, color: '#2b2b2b', northArrow: true, scaleBar: true, legend: true, numberedMarkers: { palette: ['#2f74c0', '#d6478f', '#f2c230'] } },
  layers: ['site', 'hardscape', 'lawn', 'beds', 'plants', 'irrigation', 'lighting', 'structures', 'dimensions', 'labels'],
  limits: ['Procedural approximation of colored pencil; not a hand drawing', 'No perspective elevation in v1 (render is plan view)'] }, null, 2) + '\n');

console.log('knowledge written:', { materials: M.length, plants: P.length, prices: priceRows.length, suppliers: suppliers.length });
