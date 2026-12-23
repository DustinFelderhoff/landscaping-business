# Review: live-230-s-beverly-st — as-is chain + sketch/

verdict: fail

Reviewer scope: `01a-public-site.json`, `02-site.json`, `02d-existing-plan.json`, `02f-existing-verified.json`, `sketch/{existing,option-a,option-b,option-c}.{json,svg}`, `sketch/sketch.json`, `sketch/OPTIONS.md`, `01a-naip.jpg`, `02e-existing/render.review.json`. I read `existing`, `option-a` (grep) and `option-c` in full. I did not open `option-b` directly. I did not render any SVG, so the style verdict comes from the SVG source and the NAIP image.

No `STATE.md` exists in the job folder. I read the repo-root `STATE.md`. Its decisions are the owner's "move forward as a test" (line 29) and the builder's note that the as-is gate stays blocked (line 30).

## Bottom line

The public-data layers (01a, 02, 02d) are honest and well labeled. The sketch layer is not. Its garage, driveway, step, door and four trees come from "owner-supplied reference views" that are not in the repo, so nobody can audit them. They contradict the job's own as-is chain, which says 0 trees, 0 hardscape and 0 photos. The drawings look like a CAD plan with paper grain, not a colored-pencil sketch. The option sketches are design-stage output produced while the design gate is blocked.

## Gates

Gate sources: `modules/registry.json` has no stage for "as-is" or "sketch". The relevant gates are in `framework/artifacts.json`: `existing-plan` (l.1386), `existing-render` (l.1407), `existing-verified` (l.1421, "Nothing downstream runs until this passes"). The registry's Design gate is "every plant/material in catalog and suits the site". `sketch/*` is not registered as an artifact in `framework/artifacts.json` (grep finds nothing), so it has no formal gate.

| Gate / criterion | Result | Evidence |
|---|---|---|
| 01a public-site: every datum has source, URL, date, method, tolerance | met | `01a-public-site.json` — all 7 datasets carry source/url/retrieved/method/note. `tolerance_ft` is null on parcel, geocode, 3DEP and FEMA, so these are honestly uncalibrated. |
| 01a: Google data excluded | met | `source_check.not_allowed_used: []` (l.281). |
| 01a: parcel match is trustworthy | partly met | Parcel note (l.109) says the geocode point fell outside the parcel and was matched by envelope. The same point (in the street) was used for FEMA, 3DEP and NAIP, so the FEMA "AE" result is a street point, not the lot. |
| 02-site: provenance on every dimension; unknowns flagged | met | `02-site.json` l.122-154. Doors, gates, fences, surface and irrigation are all `[CONFIRM]`. Status is `partial`. |
| 02-site: house placement | minor issue | House `y1 = -0.2` (l.67) sits outside the parcel. `02d` keeps `-0.2`, but every sketch silently clamps it to `0` (`existing.json` l.72). The flag at l.18 covers the overlap, but the clamp is undocumented. |
| 02d existing-plan: "every existing object with provenance and tolerance" | met, but only for 2 objects | Lot and house only (`summary.existing_objects: 0`, l.128). Both have provenance. |
| 02d: no invented content | met | Trees, hardscape and doors are all absent and flagged. |
| 02e render check (`render.review.json`) | not independent | It says `reviewer_model_class: different-from-writer` (l.13). `STATE.md` l.24 says all lanes were built directly by the builder. CHK-STYLE passes on "lawn hatch and paper grain" tokens, which says nothing about artistic quality. Treat the "pass" as a script check, not a review. |
| 02f existing-verified: status and blockers honest | met | `status: blocked`, 0/8 photos, 0 trees, 0 hardscape, no confirmation. This is correct and the most honest file in the job. |
| Downstream rule: nothing runs until 02f passes | **not met** | 02f is `blocked`, yet `sketch/option-a/b/c` are design proposals. The owner approved a "test" (`STATE.md` l.29), but no waiver is recorded in 02f or `sketch.json`. The status string "concept-sketch-only" is a label, not a waiver. |
| sketch ↔ as-is consistency | **not met** | `sketch/existing.json` has garage, driveway, step, door and T1-T4. `02a`, `02b`, `02d` and `02f` say none of these were inventoried. `02-site.json` l.149 says "not inventoried yet". The sketch objects were never fed back, so the repo has two contradictory "existing" pictures. |
| Design gate: every plant/material in catalog | partly met | Plants PLT-PER-009, PLT-PER-010 and PLT-SHR-003 exist in `knowledge/material-costs.json` and `online-prices.csv`. I did not verify flagstone, cedar pergola, boulders, path lights or uplights. Their prices are tagged "assumed / low confidence" in the catalog. |
| Design gate: "suits the site" | **not met** | Every bed is hard-coded `sun: "part"` with `water_zone` drip or none (`option-c.json` l.585 etc.). Sun was never analyzed; no photos, no shade study. Soil is "Urban land – disturbed" with a soil test needed (01a l.156). FEMA AE flood is not mentioned anywhere in the sketches or OPTIONS.md. |
| Sketch carries no prices or quantities | met | `OPTIONS.md` l.22. Quantities are still implied by `stone_coverage`, `tons` and `watts` fields. These are cosmetic but are invented numbers. |

## Invented measurements and mislabeled provenance

The sketch is mostly honest about being approximate. The labels are inconsistent, though, and several numbers are invented.

1. **Garage, driveway, step, door and T1-T4 have no auditable source.** `existing.json` tags the trees `method: "photo-relative"`, `tolerance_ft: null`. The photos are not in the repo (`STATE.md` l.29: "reference views not stored in the repo"). `01b-photos.json` shows 0 of 8 views received. Method "photo-relative" therefore points at nothing. It should read `unsourced / owner-verbal`, not a measurement method.
2. **Garage 20×16 at (92–112, 32–48) and driveway 45×14 at (112–156.9, 33–47).** These are round numbers. The garage is drawn as a detached box 2 ft south of the house. That placement is odd and is not supported by the NAIP image or OSM. OSM has no garage footprint.
   - Possible consistency: a white vehicle in the NAIP image falls near sketch coordinates (≈121, 41), inside the drawn driveway. That is a weak hint, not verification.
3. **Door at (112.9, 19–22) and step 4.3×5 ft at (113.2–117.5, 18–23).** The front door and step are invented point placements. The drawing labels the door `[CONFIRM]` but the step is drawn as a solid "concrete-slab" with no confirm tag, only `approximate: true`.
4. **Trees T1-T4.** The positions, canopy radii of 17, 12, 13 and 17 ft, and the count of four are all unsourced. Grade is "?", `protect_r_ft: 0`, disposition "retain".
   - The legend promises "inner ring = root protection", but protection radius is 0, so no ring is drawn.
   - T1 (r 17 at y 9) and T4 (r 17 at y 12) reach y = -8 and y = -5, outside the parcel and over the north neighbor. This is not flagged.
5. **Street side and vacated strip (needs a human look).** Parcel legal (`01a` l.51) includes "17.5' STRIP VAC BEVERLY ST ADJ ON E". The polygon has vertices at x = 140 on the north and south edges. So the east 17.4 ft (x 140–157.4) is probably vacated right-of-way, not normal lot.
   - The sketch labels the east side as "S BEVERLY ST" and draws a driveway, front lawn and tree canopies right to x ≈ 157.
   - Ownership, easements and utilities in that strip are unknown, and the 7,870 sq ft area includes it. This is the single biggest unflagged risk in the job.
6. **Patio size.** `sketch.json` and `OPTIONS.md` say "20 × 20 ft patio". `option-c.json` l.1013-1027 draws x 50–72 by y 12–32, which is 22 × 20 ft. The pergola 12×12 is correct. Check `option-b` too; I did not open it.
7. **Patio against trees.** The patio, beds and boulders sit under or against T3 (42, 36, r13) and T4 (35, 12, r17). Bed-077 is 10.5 ft from the T4 trunk. T3's canopy covers part of the patio. Protection radius is 0, so none of this is checked against the tree rubric.
8. **Walk (`flagstone-area-060/009`).** The polygon contains near-duplicate vertices that backtrack (e.g. (118.18,19.16) → (118.31,19.24) → (118.27,19.20) → (118.09,19.07)), so the shape has jitter artifacts. It also passes about 5.4 ft from the T2 trunk. It starts inside the driveway rectangle (y 34.2 > 33).
9. **Back door.** `OPTIONS.md` admits the back door location is unknown. Options B and C still put a patio and pergola "behind the house" with no door access.
10. **Lawn rectangles.** The front and rear lawns are plain rectangles drawn under everything. The area south of the house, between the garage and the rear lawn, is left blank. The rear lawn extends under the beds, patio and trees.
11. **Inconsistent edge language.** The legend defines solid = tape-measured and dashed = approximate. The house (OSM, unverified) and garage (invented) are drawn with solid double outlines, as if measured. Only the lot, driveway and step are dashed.
12. **Tolerances.** OSM house tolerance 2 ft is repeated, but the NAIP-vs-OSM check was never done. The 02f flag is still open.

Things that are fine: the lot and house numbers match 01a and 02 (checked the lon/lat to feet conversion: 157 × 50 ft, house about 74–113 × 0–30). The disclaimers "SCHEMATIC ONLY", "NOT A SURVEY" and "positions approximate" are on every sheet. Owner personal fields are omitted. No Google content appears.

## Colored-pencil sketch or schematic?

**Schematic.** Judged from the SVG source, with no render available.

- Flat fills: house `#efe3c6`, lawn `#e7f1c9`, beds `#d9e6b8`, over a cream `#fbf5e6` paper rectangle with a faint noise grain.
- "Pencil" effect is two things only. One is a double outline jittered by ±0.1 ft. The other is a global `feDisplacementMap` of scale 0.22 on a 205-unit-wide viewBox, which is sub-pixel at normal sizes and reads as slightly soft CAD lines. There is no hand-drawn stroke variety, no layered shading, no hatching depth, no tonal build-up.
- **Trees, the main subject, are the weakest element.** Each tree is a 26%-opacity green disc with a dashed outline and a 0.5 ft dot. There is no foliage mark-making, no shadow, no trunk, and no visual difference between a 17 ft shade tree and a 12 ft one beyond radius. The "shade retreat" in Option C has no visible shade.
- Plants are 7 short 0.1 ft strokes per plant (`tuft`) or an ellipse with three lines (`mat`). These are essentially invisible at full-sheet scale.
- The house is a beige rectangle labeled "HOUSE". The garage and driveway are plain boxes. There is no roofline, no porch or step shading, no concrete texture beyond a flat fill.
- Text is 1.05 units high and the legend and north arrow sit far to the right (x ≥ 161) in a 205-wide sheet. At typical sheet width these labels are about 5-6 px. The sheet also has a wide empty band because the lot is 157 × 50 ft and the sketch canvas is 205 × 70 ft.
- Legend items "A sound / B fair / C poor / D failed" are carried over from the as-is template but nothing in the sketch is graded. The footer "Every item defaults to KEEP" sits on option sheets that add things.
- Reference look: the owner's colored-pencil collage (URL in `STATE.md` l.23) is not in the repo, so I could not compare. Nothing in the SVGs suggests it was matched.

Verdict on style: a clean plan diagram with a pencil-ish skin. Do not present it as a colored-pencil sketch. It would fail any "artistic rendering" test.

## Open `[CONFIRM]` items for the owner

1. Provide, or confirm, the reference views behind the garage, driveway, step, door and T1-T4 positions. Store them (or a description) in `01b-photos.json`, or relabel these objects `unsourced`.
2. Decide whether the sketch is a recorded waiver of the 02f as-is gate. If yes, write it into `02f` / `sketch.json`. If no, remove the options until 02f passes.
3. Vacated-strip question: does the 17.5 ft strip along the east edge (x 140–157.4) belong to the owner, and is any of it easement or utility corridor? Confirm where the real curb and ROW line are.
4. Was the 157.4 ft width meant to include the strip? The assessor area (7,875 sq ft) does.
5. FEMA zone AE was queried at the geocoded street point, not the parcel. Re-query at the parcel centroid before showing a patio or pergola.
6. Confirm the patio size (20×20 vs the drawn 22×20) and the back-door location before B and C go to a client.
7. Field-verify the OSM house footprint, which touches the north line, and the T1/T4 overhang onto the neighbor.
8. Sun and water zone for every bed are currently assumed ("part").

## Recommended fixes for the writing agent (not applied)

- Relabel garage, driveway, step, door and T1-T4 as `unsourced-owner-view`, and make the solid/dashed edge rule match (all non-surveyed items dashed).
- Add the vacated-strip flag to `02-site`, `02d` and every sketch.
- Reconcile `02a`, `02b` and `02d` with the sketch objects, or drop the objects.
- Fix the patio dimension text or the geometry.
- Set `protect_r_ft` from the tree rubric, and re-check the beds and patio against it.
- If an artistic look is wanted, replace the disc-and-rectangle symbols with real mark-making (foliage clusters, cast shadow, roof and walk texture).

DONE: work/jobs/live-230-s-beverly-st/sketch.review.md
