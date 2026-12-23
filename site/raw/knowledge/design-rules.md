# Design Rules (SilverScapes demo)

Produced by `design-rules-agent` (assisted). Status: **proposed**. Rules are commonly published residential-landscape practice plus Casper climate notes. Nothing here is SilverScapes' official standard until the owner approves it (`knowledge/owner-decisions.jsonl`). Items marked **[CONFIRM]** need a local code or owner answer. Each rule has an id so design layers and the design-reviewer can cite it.

## Climate (Casper, WY) — `climate-zone-advisor`
- **DR-CLM-01** Treat the site as USDA hardiness zone ~4b-5a. Plants with `zone_min` above 5 are not eligible. [CONFIRM current USDA map zone for the address]
- **DR-CLM-02** Plan for persistent wind (prevailing west in the demo). Avoid tall, top-heavy plants and unanchored lightweight structures on the west side; use evergreen/shrub massing as a windbreak.
- **DR-CLM-03** Short growing season and cold snaps: favor drought-tolerant natives and adapted cultivars; avoid marginal species.
- **DR-CLM-04** Install window is roughly late spring to early fall; frozen ground blocks planting, sod, and irrigation trenching. Schedule must respect this. [CONFIRM owner's window]

## Site, sun, soil, drainage — `site-analyst`, `sun-microclimate-analyst`, `soil-grading-drainage-agent`
- **DR-SITE-01** Locate utilities before any dig: Wyoming 811 call-before-you-dig is a job precondition. Every design shows a "utilities not yet located" flag until cleared.
- **DR-SUN-01** Sun classes: full sun >= 6 h, part 3-6 h, shade < 3 h of direct summer sun. Match plants to the class of the bed they sit in.
- **DR-SUN-02** South-facing walls and paving add reflected heat; place heat-tolerant plants there and put shade structures where afternoon use happens.
- **DR-SOIL-01** Assume alkaline, low-organic native soil. Amend planting beds (compost) and test before finalizing plant list. [CONFIRM soil test]
- **DR-GRD-01** Surfaces next to the house slope away at >= 2% (about 1/4 in per ft); aim for >= 5% over the first 10 ft where practical. Never direct runoff toward the foundation or a neighbor.
- **DR-GRD-02** Slopes steeper than ~3:1 (33%) need terracing or retaining, not plain lawn or plain beds.

## Circulation and zoning — `circulation-agent`, `spatial-zoning-agent`
- **DR-CIR-01** Primary paths >= 4 ft wide; secondary paths >= 3 ft. Stepping-stone paths: 20-24 in centers.
- **DR-CIR-02** Every door and gate connects to a defined surface; no door lands on lawn or bare soil.
- **DR-CIR-03** Keep a clear 3 ft route around furniture and fire features.
- **DR-ZON-01** Dining zone: 4-person table needs about 10 x 10 ft of paved area; 6-person about 12 x 12 ft; add 3 ft clearance beyond chairs. Lounge/fire zone: circle of 12-14 ft diameter around a fire pit.
- **DR-ZON-02** Put the outdoor-living zone near the house door, the quiet/sit zone farther out, utility zones (trash, hose bib) out of the main sightline.

## Hardscape and walls — `hardscape-designer`, `retaining-wall-terrace-designer`
- **DR-HRD-01** Flagstone patio: base = 4 in compacted crusher run + 1 in bedding; edge restraint or tight soil edge. Joints 0.5-1 in. See `knowledge/base-prep.json`.
- **DR-HRD-02** Patio edge meets lawn or bed at the same height or slightly below to allow mowing and drainage.
- **DR-HRD-03** Use one dominant hard material per area plus at most one accent; the palette agent enforces this.
- **DR-WAL-01** Boulder/dry-stack walls over 3 ft tall, or walls with a surcharge, need engineering review. [CONFIRM threshold with local code]
- **DR-WAL-02** Terraces: tilt boulders back slightly, bury ~1/3 of the base course, use drainage rock and fabric behind.

## Planting — `planting-designer`, `tree-shrub-specialist`, `perennial-color-specialist`, `lawn-turf-specialist`
- **DR-PLN-01** Space plants by **mature spread** (center-to-center = about 1x to 1.25x the spread for shrubs; 0.75x for perennials in drifts).
- **DR-PLN-02** Layer beds: tall at back/center, medium mid, low at front. Group perennials in odd numbers (3, 5, 7) in drifts, not rows.
- **DR-PLN-03** Trees: keep canopy center >= 0.5 x mature spread + 4 ft from structures; do not plant under overhead lines; large trees >= 15 ft from the house. [CONFIRM utility clearances]
- **DR-PLN-04** Seasonal color: at least three bloom seasons across a bed; include evergreen structure for winter.
- **DR-PLN-05** Native/adapted cultivars first; avoid invasive species. [CONFIRM state noxious weed list]
- **DR-TRF-01** Lawn: minimum 8 ft width in any direction (mowable); avoid narrow strips; keep lawn on the flattest, sunniest ground; no lawn on slopes > 4:1.

## Irrigation — `irrigation-designer`
- **DR-IRR-01** Separate zones by water need: lawn (rotor/spray) vs. beds (drip). Never mix turf and drip on one valve.
- **DR-IRR-02** Rotor head-to-head coverage; spacing <= radius. Match precipitation rates within a zone.
- **DR-IRR-03** Backflow prevention required; winterization (blowout) is part of the lifecycle in Wyoming. [CONFIRM Casper backflow code]
- **DR-IRR-04** Trees and shrubs get dedicated drip emitters; count emitters per plant.

## Lighting, features, structures, recreation — `lighting-designer`, `water-feature-fire-pit-designer`, `structures-designer`, `recreation-areas-designer`
- **DR-LGT-01** Low-voltage LED; transformer capacity >= 125% of connected load; place path lights on alternating sides ~8 ft apart; uplight specimen trees; no glare into windows.
- **DR-FIR-01** Wood/gas fire pit: keep clear of structures, overhangs, and combustibles by local code; common guidance is >= 10 ft from structures. [CONFIRM Casper fire code and burn restrictions]
- **DR-FIR-02** Fire pit surface must be non-combustible for at least 3 ft beyond the ring.
- **DR-STR-01** Pergola footings below frost depth; anchor for wind; check snow-load. [CONFIRM frost depth and structural requirements with local building department; permit may be required]
- **DR-STR-02** Pergola orientation: place to shade afternoon seating (west/south-west sun) without shading the house's south windows in winter.
- **DR-REC-01** Sport/play areas need a level base, a perimeter clearance, and drainage; none is in the demo job scope.

## Presentation — `pencil-renderer`, `presentation-agent`
- **DR-PRS-01** Every drawing shows north arrow, scale bar, legend, plant schedule keys, and a flagged note for anything `[CONFIRM]`.
- **DR-PRS-02** Draw only objects present in the master plan; quantities on the drawing must equal the takeoff.

## Existing conditions — `existing-trees-agent`, `existing-hardscape-agent`, `access-context-analyst`, `demolition-decision-agent`
- **DR-EXIST-01** Default disposition for every existing element is **retain**. New work must not overlap a retained slab or sit on a retained tree trunk.
- **DR-EXIST-02** No pipe or cable trench, and no excavation, inside a retained tree's root protection zone (about 1 ft of radius per inch of trunk diameter) unless an arborist approves. [CONFIRM threshold with the owner]
- **DR-EXIST-03** Removal needs a condition grade D, or grade C with a design conflict or client request; evidence (photos or measurements); confirmed ownership (trees); client approval; and a priced alternate showing the cost delta. Cost alone never triggers removal.
- **DR-EXIST-04** Concrete has six options, not two: retain, repair, resurface/overlay, remove and replace, remove and landscape, remove and reuse crushed as base.
- **DR-EXIST-05** Slab thickness and reinforcement are unknown unless a broken edge shows; price removal with an explicit assumption and keep `[CONFIRM: thickness]`.
- **DR-ACC-01** Record the narrowest ingress width (gate, side yard, steps) with a measurement or `[CONFIRM]`; below about 4 ft means hand work unless a fence panel can come out.
- **DR-ACC-02** Every side of the lot is classified (alley, street, neighbor, open view) with fence height and privacy; design uses it for screening and sight lines.
- **DR-PRV-01** Every fact in the as-is plan carries how it was obtained (method) and its tolerance; facts from methods above 0.5 ft tolerance cannot appear in a firm quote.
