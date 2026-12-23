# Public-data walkthrough — 230 S Beverly St, Casper, WY 82601 (live-230-s-beverly-st)

**Not a client job.** No client contact, no site visit, no photos, no Google Maps/Street View data. Built from free public sources only; owner personal fields omitted.

## What public data gave us
- Geocode: 230 S BEVERLY ST, CASPER, WY, 82609 (-106.298165, 42.848278); address-range interpolation, NOT a survey point.
- Parcel: 33791011500500 — 230 S BEVERLY ST; BEVERLY BLK 1 LOT 11 N 40' & 12 S 10' & 17.5' STRIP VAC BEVERLY ST ADJ ON E; 0.180785 ac (assessor) / 7870 sq ft by projected tax-map polygon; 157.4 x 50 ft bounding box. Assessed value 12624 (2025).
- House footprint: OSM way 1376911438 (38.8 x 30.3 ft ≈ 1175.6 sq ft) — unverified, OSM tolerance ~2 ft; it touches or crosses the north parcel line, so treat its placement as approximate.
- Terrain: 3DEP 1 m point samples at 5 points; plane fit: falls NE (azimuth 46°) at ~1.3% grade [CONFIRM: not a topo survey].
- Flood: FEMA NFHL zone AE.
- Soil: Urban land-Silhouette complex, 0 to 4 percent slopes (502434), Well drained.
- Aerial: USGS NAIP image saved as `01a-naip.jpg` (public domain; ~1–2 ft pixels — cannot show concrete condition, fences, steps, or species).
- Street side: east (S BEVERLY ST) inferred by comparing geocode point to parcel; [CONFIRM] on site.

## Artifacts built
- `brief` — intake-agent — **pass** (2 pass / 0 fail / 0 not-run)
- `public-site` — public-site-data-agent — **pass** (2 pass / 0 fail / 0 not-run)
- `photos` — photo-intake-agent — **pass** (2 pass / 0 fail / 0 not-run)
- `site` — site-analyst — **fail** (1 pass / 1 fail / 0 not-run)
- `constraints` — constraints-agent — **pass** (2 pass / 0 fail / 0 not-run)
- `existing-trees` — existing-trees-agent — **fail** (1 pass / 1 fail / 0 not-run)
- `existing-hardscape` — existing-hardscape-agent — **fail** (1 pass / 1 fail / 0 not-run)
- `access-context` — access-context-analyst — **pass** (2 pass / 0 fail / 0 not-run)
- `existing-plan` — master-planner — **fail** (0 pass / 1 fail / 3 not-run)
- `existing-render` — pencil-renderer — **pass** (1 pass / 0 fail / 2 not-run)
- `existing-verified` — verification-agent — **fail** (1 pass / 1 fail / 1 not-run)

## How far the pipeline got
6 of 11 stages pass their gates; 5 fail. The pipeline stops at the existing-conditions gate:
- site: GATE-SITE-2 — house and doors present
- existing-trees: GATE-ETR-1 — 0 trees inventoried with grade, ownership, provenance
- existing-hardscape: GATE-EHS-1 — 0 elements graded with provenance and a disposition
- existing-plan: GATE-MST-3 — 0 existing objects with provenance and disposition
- existing-verified: GATE-VER-1 — status blocked; 8 open flags

## What is needed to continue
1. Client photos P01–P08 (shot list in `01b-photos.json`), including tape/ruler references.
2. A site visit to tape the lot, doors, gates, fences, trees, and concrete; check utilities (811).
3. Confirm tree ownership and any shared fences on the parcel / neighbor lines.
4. Client appetite and budget (03a), then removal candidates (03b) and design.
