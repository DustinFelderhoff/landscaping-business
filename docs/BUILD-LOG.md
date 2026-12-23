# Build log

Dated entries, newest last. Write what changed, why, the evidence, and what is still open.
No claims without a file behind them.

---

## 2026-12-22 — SilverScapes design-to-price agent framework and portal

**Why:** The owner asked for an automated design piece for SilverScapes Landscaping that produces colored-pencil style drawings and a price, built from many single-purpose agents that each consume and produce artifacts, shown as a drill-down HTML demo hosted from git, and portable beyond OpenCode.

**Built**

- `docs/specs/silverscapes-demo.md`: master spec (company facts with sources, decisions, roster, fatal rules).
- `agents/` (64 agents: `spec.json` + `instructions.md` each), `framework/` (schema, 81-artifact registry, squads, principles, model classes).
- `knowledge/`: capabilities from the public website, 35-item material catalog, 25-plant Casper palette, 60-row online price book with sources, 12 suppliers, availability evidence, waste/labor/production/equipment/base-prep/disposal/mobilization/markup/contingency/tax books (assumptions labeled), layout patterns, design rules, colored-pencil style spec, website theme audit and design tokens.
- Engine: `scripts/lib/price-plan.mjs` (takeoff + pricing), `pencil-render.mjs` (SVG), `geometry.mjs`, `gates.mjs`, `knowledge.mjs`, `ctx.mjs`; `scripts/run-demo.mjs`, `gate.mjs`, `validate-framework.mjs`, `adapt-harness.mjs`, `build-portal.mjs`, `web-qa.mjs`, `deploy-report.mjs`, `build-all.mjs`.
- Demo job: `work/jobs/demo-casper-001/` (synthetic Casper backyard; 34 stages; good/better/best).
- Portal: `portal/src/` (components, styles, client script) and generated `site/` (160 pages). Root `index.html` redirects to `site/`.
- `harness/` (OpenCode, Claude Code, generic JSON), `docs/ci/pages.yml.example (optional Actions workflow; the pushing token lacked workflow scope, so Pages serves the main branch root via the root index.html redirect)`, `package.json`.

**Fixed**

- The design reviewer failed the first plan: a sprinkler head sat on the patio (`ir-head`) and the bed-id lookup in the plant-in-bed check was wrong. The head was moved and the check corrected; the pipeline now halts on a failed review.
- SVG rendered with a duplicate `stroke` attribute (XML error) and oversized tree symbols; fixed in `pencil-render.mjs` and now guarded by `scripts/web-qa.mjs`.
- Portal showed stale gate counts after the first pass; `build-all.mjs` now runs three passes to converge.

**Evidence**

- `node scripts/build-all.mjs` exit 0: `run-demo` 34 stages, 0 failing; totals good $24,890.84 / better $33,332.18 / best $41,278.21 (all inside the published medium band $10,000-$60,000); `web-qa` 160 pages, 0 broken links, 0 issues, contrast 17/17; `gate.mjs --all` 87 pass, 0 fail, 1 judged; `validate-framework` PASS (64 agents, 81 artifacts, checks A-L).
- `node --test "scripts/lib/*.test.mjs"`: 16 tests, 16 pass, 0 fail (includes tests that prove a design check and a render check can fail).
- Determinism: two consecutive full rebuilds produced identical trees (736 files, same SHA-1).
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-project.ps1`: PASS (6 agents, 5 skills).
- Visual check in a browser of `site/index.html`, `demo`, `pricing`, `design-system`, and an agent page; the tier switch hides better/best objects in the SVG.

**Open**

- Nothing is pushed or deployed. The owner must review, record approval, push, and enable Pages (Source = GitHub Actions). `logs/deploy-report.json` shows `published: false`.
- No real SilverScapes costs, wages, production rates, markup, or tax treatment; all are online references or labeled assumptions. Plants have no published Casper price.
- Agents were not run live; the job is script-seeded. No A/B trial has run (3 planned).
- Logo/brand permission is `[CONFIRM]`; no logo is used.
- The CI step comparing committed generated files to a fresh build is informational until it has run once on Linux.
- Sub-agent models were unavailable in this session (all routes returned "model unavailable"), so every lane was built directly rather than delegated.

---

## 2026-12-22 — v2: existing conditions first, as-is verification gate, agent consolidation

**Why:** The owner approved building the gaps needed for real existing yard conditions: public data intake, client photos, existing tree/concrete inventory, access and context, keep-vs-remove decisions, client appetite, demolition pricing, and an as-is verification drawing as the first gate; consolidate the roster while adding them.

**Built**

- `agents/` 61 agents (down from 64 via 8 merges: `commercial-terms-agent`, `site-operations-cost-agent`, `install-methods-agent`, `labor-agent`, `price-book-agent`, `climate-microclimate-analyst`, `cost-build-agent`, `portal-composer-agent`) across 8 squads (new `existing` squad, order 2: `public-site-data-agent`, `photo-intake-agent`, `existing-trees-agent`, `existing-hardscape-agent`, `access-context-analyst`, `verification-agent`, `client-appetite-agent`, `demolition-decision-agent`); `framework/` regenerated (100 artifacts, 14 external inputs, 111 automated + 1 judged gate).
- `knowledge/`: `demolition.json`, `measurement-accuracy.json`, `concrete-rubric.json`, `tree-rubric.json`, `photo-shot-list.json`, `public-data-sources.json`; `design-rules.md` gains DR-EXIST-01..05, DR-ACC-01/02, DR-PRV-01.
- Engine: `price-plan.mjs` handles existing concrete/tree removal, temp fence panel, net-of-retained-slabs areas, `FEE-CONC-TIPPING`, and `priceAlternates()` (`alt:<object>` lines priced marginally, excluded from tiers); `pencil-render.mjs` gains an `as-is` mode (condition grade A-D fills, dashed approximate edges, retained trees/root zones, context labels) and proposed-mode removal hatching; `layers.mjs` adds synthetic existing fixtures (`ex-slab-1` heaved pad remove-required, `ex-slab-2` retained pad with optional alternate removal, `ex-tree-1` retained tree with root zone, `ex-tree-2` dead tree remove-required, `ex-fence`, `ex-fence-panel`); `gates.mjs` adds CHK-EXIST/ROOTZONE/REMOVE and automated GATE implementations for the new artifacts.
- `scripts/fetch-public-site.mjs`: live fetcher for Census geocode, Wyoming State Lands Parcels2025, USGS 3DEP, NRCS SSURGO, FEMA NFHL, OSM Overpass, and USGS NAIP; host allowlist rejects non-catalog sources (Google never queried). Tested live against 200 N David St, Casper: geocode, parcel, elevation, flood zone, soil map unit, and NAIP returned; Overpass returned HTTP 502 on the last run and is recorded as a per-datum error.
- Demo job `work/jobs/demo-casper-001/`: 44 stages (43 pass, 1 skipped); new `01a-public-site`, `01b-photos` (7/8 photo views; P07 missing), `02a`-`02c` inventory/access, `02d-existing-plan`, `02e-existing/as-is.svg`, `02f-existing-verified` (`verified-with-flags`; method shares tape 27.7% / client-photo 44.2% / NAIP 28.1%), `03a-client-appetite`, `03b-removal-candidates` (everything defaults to retain; 2 required removals, 1 optional alternate). Totals good $26,001.80 / better $34,443.12 / best $42,389.16; optional alternate `ex-slab-2` remove+plant = +$298.12 outside all tiers.
- Portal: updated for v2 (as-is drawing section with inventory, verification gate, method shares, removal table and appetite; alternates table; takeoff alt lines; dynamic counts; 8 squads). `client.js` tier switch and layer toggles now target the proposed plan only.

**Fixed**

- Plant drift for `PLT-PER-004` collided with the newly retained east pad; moved the drift center to (60.5, 44.5) so the bed respects the retained slab.
- `GATE-LEP-1`/`GATE-PRD-1` looked up labor assemblies only in `kb.production.assemblies` and missed merged demolition assemblies; now use `kb.assemblies ?? kb.production.assemblies`.
- Material-costs and labor-equipment job artifacts omitted alternate lines; now include them while tier totals stay alt-free.
- `existing-hardscape` elements included the temporary fence panel (no grade), failing GATE-EHS-1; moved to `temporary_works`.
- As-is SVG inlined on the demo page duplicated SVG ids (`grain`, `legend`, ...); as-is ids are prefixed `asis-` and `web-qa.mjs` now validates both SVGs (role, title, duplicate attributes).
- Float rounding assertion in the pricing test failed on the new total ($34,443.12); tolerance fixed and 7 new tests added (demolition scope, alternates, retained-slab check failure, as-is render, public-data URL/host checks).

**Evidence**

- `node scripts/build-all.mjs` exit 0: `run-demo` 44 stages, 0 failing; totals good $26,001.80 / better $34,443.12 / best $42,389.16; `web-qa` 177 pages, 0 broken links, 0 issues, contrast 17/17; `gate.mjs --all` 111 pass, 0 fail, 1 judged; `validate-framework` PASS (61 agents, 100 artifacts, checks A-L).
- `node --test "scripts/lib/*.test.mjs"`: 23 tests, 23 pass, 0 fail.
- Determinism: two consecutive full rebuilds produced identical trees (872 files, same SHA-1).
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-project.ps1`: PASS (6 agents, 5 skills).
- `node scripts/fetch-public-site.mjs "200 N David St, Casper, WY 82601"`: wrote 7 datasets with provenance; soil map unit `Urban land-Clarkelen, gravelly substratum, complex, 0 to 4 percent slopes`, flood zone X 0.2%, elevation 5112.1 ft; Overpass error recorded (HTTP 502) without inventing a building outline.

**Open**

- v2 is not committed or pushed (v1 commit `2c22bbb` is deployed). Pushing needs owner say-so.
- Photo view P07 (hose bibs, outlets, gas meter, AC pad, existing sprinklers) missing; utilities stay `[CONFIRM]`.
- Slab thickness/reinforcement, west tree species/ownership, and county high-resolution ortho/lidar access are `[CONFIRM]`.
- Client photos in the demo are placeholder records, not real images; NAIP/3DEP/parcel are synthetic fixtures in `run-demo.mjs` (the live fetcher exists and was tested separately).
- Overpass 502 is transient server behavior; per-datum errors are recorded rather than retried indefinitely.

---

## 2026-12-22 — Live public-data walkthrough: 230 S Beverly St, Casper WY 82601

**Why:** The owner asked to pick a suburban residential house near the company address (308 N McKinley St), walk through it from public information, and publish an HTML page for each output.

**Picked:** 230 S Beverly St, Casper, WY 82609 — a detached residential house (OSM `building=house`) about 0.8 mi southeast of the shop, parcel `33791011500500` (Beverly Block 1), 0.1808 ac / 157.4 x 50 ft tax-map polygon (7,870 sq ft projected vs 7,875 sq ft assessor), OSM house footprint 39.2 x 30.3 ft (1,175.6 sq ft, touches the north lot line by 0.2 ft, flagged), 3DEP 5-point plane fit = ~1.3% grade falling NE (noisy 1 m samples), FEMA NFHL zone AE, NRCS SSURGO Urban land-Silhouette complex (298, well drained), USGS NAIP aerial saved. Public sources only; owner name/mailing fields omitted; no Google data.

**Built**

- `scripts/walk-property.mjs`: live fetcher + honest-artifact builder (brief, public-site, photos awaiting, site shell, constraints, blocked trees/hardscape, access/context, preliminary existing-plan, preliminary as-is SVG, blocked existing-verified, run-log, WALKTHROUGH.md). Runs the real gates; 11 stages: 6 pass, 5 fail (SITE-2 doors; ETR-1 trees; EHS-1 hardscape; MST-3 existing objects; VER-1 blocked).
- `scripts/fetch-public-site.mjs`: parcel point-miss fallback to an envelope query matching the house number (with owner/mailing attributes dropped), Overpass endpoint mirror fallback (`overpass-api.de`, `z.overpass-api.de`, `overpass.kumi.systems`) after 502s.
- `scripts/lib/pencil-render.mjs`: as-is mode now adapts sheet size to the real parcel (viewBox width from lot width, legend/north/scale positioned relative to it), draws the full parcel boundary from plan points, and supports plan title/subtitle overrides; demo 64 x 52 sheet unchanged.
- `scripts/lib/gates.mjs`: `makeGates` loads `master-plan` lazily so as-is-stage gates can run before any design exists.
- `knowledge/measurement-accuracy.json`: added `osm-outline` method (edge tolerance 2 ft, unverified) for building footprints.
- Portal: `scripts/build-portal.mjs` generates `site/walkthrough/index.html` plus one page per output (15 pages: brief, public-site, NAIP image, photos, site, constraints, existing-trees, existing-hardscape, access-context, existing-plan, existing-render, render-review, existing-verified, run-log, walkthrough summary) and adds a conditional Walkthrough nav item; raw walkthrough files are published under `site/raw/work/jobs/live-230-s-beverly-st/`. 193 pages total.
- Work outputs: `work/jobs/live-230-s-beverly-st/` (11 stage artifacts + 01a-naip.jpg + WALKTHROUGH.md + render review + run log).

**Evidence**

- `node scripts/walk-property.mjs "230 S Beverly St, Casper, WY 82601"`: wrote job; 6/11 stages pass; blocked at existing-verified (6 blockers, 8 flags); drawing checks 6/6 pass (CHK-IDS 2 drawn ids vs 2 objects; north/scale/legend/style/a11y).
- `node scripts/build-all.mjs` exit 0: run-demo 44 stages 0 failing; web-qa 193 pages, 0 broken links, 0 issues, contrast 17/17; gates 111 pass / 0 fail / 1 judged; framework valid (61 agents, 100 artifacts).
- `node --test "scripts/lib/*.test.mjs"`: 23 pass, 0 fail. `verify-project.ps1`: PASS.
- Determinism: consecutive rebuilds identical (919 files).

**Open**

- Walkthrough is not pushed/deployed yet (v2 + walkthrough pending owner say-so).
- Site visit and client photos P01-P08 are needed to pass the as-is gate; trees, hardscape, doors/access, appetite, removal candidates, design, and pricing remain blocked by design.
- FEMA zone AE on this parcel is as returned by the NFHL query; verify with a flood determination before any design advice.
- OSM house footprint and parcel lines are not surveys; slope from 3DEP 1 m samples is noise-limited.

---

## 2026-12-22 — Schematics for 230 S Beverly St: existing pencil sketch + 3 concept options

**Why:** The owner asked to move forward as a test and provide a pencil sketch of the existing conditions plus some options.

**Built**

- `scripts/sketch-options.mjs`: builds four schematic plans from the live parcel (`02d-existing-plan.json`) + OSM house footprint + approximate relative placements for garage (~20 x 16 ft, south side), driveway (~45 x 14 ft to S Beverly St), front door/step, and four tree canopies (T1-T4):
  - `sketch/existing.svg`: existing conditions schematic (house, garage, driveway, step, trees, front/rear lawn).
  - `sketch/option-a.svg`: Option A front-yard refresh (curved flagstone walk from driveway to front door, low-water foundation beds, mulch rings under front trees).
  - `sketch/option-b.svg`: Option B adds a ~20 x 20 ft shaded flagstone patio behind the house with shade beds on west/south edges.
  - `sketch/option-c.svg`: Option C adds a 12 x 12 cedar pergola over the patio, boulders, larger shade beds, path lights, and tree uplights.
  - `sketch/sketch.json` + `sketch/OPTIONS.md` with assumptions. No quantities or prices.
- `scripts/lib/pencil-render.mjs`: adaptive layout for any plan with `adaptive_layout` (sheet width/viewBox/legend/north/scale from real lot size), full parcel boundary path, garage and concrete-slab sketch types, short tree labels, bed labels, optional plant catalog counts fixed for adaptive legends. Demo 64 x 52 output unchanged.
- Portal: added a "Schematic pencil sketch and concept options" section on the walkthrough index (4 sketch cards + confirm-vs-approximate callout) and output pages for `sketch-existing`, `option-a`, `option-b`, `option-c`, `options-notes`. 198 pages total.

**Evidence**

- `node scripts/sketch-options.mjs`: wrote 4 sketches + sketch.json + OPTIONS.md (existing 10.6 KB, option-a 34.6 KB, option-b 60.2 KB, option-c 75.2 KB SVGs).
- Visually checked rendered PNGs (Edge headless) of all four sketches; fixed plant legend catalog counts, tree labels (T1-T4), and patio/bed label overlap.
- `node scripts/build-all.mjs` exit 0: run-demo 44 stages 0 failing; gates 111 pass / 0 fail / 1 judged; framework valid (61 agents, 100 artifacts); web-qa 198 pages, 0 broken links, 0 issues, contrast 17/17.
- `node --test "scripts/lib/*.test.mjs"`: 23 pass, 0 fail. `verify-project.ps1`: PASS.

**Open**

- These are schematic concepts, not verified as-is: garage, driveway, door/step, and tree positions are approximate; trees are ungraded (`[CONFIRM: species, trunk, grade, ownership]`); back door location unknown.
- No quantities or prices were computed; the walkthrough remains blocked at `02f-existing-verified` until owner/estimator photos and field measurements arrive.
- Reference screenshots are not stored in the repo; sketches contain original geometry only.

---

## 2026-12-23 — Review of the sketches, Status and Process map pages, handoff

**Why:** The owner said the sketches looked like sprinkler drawings, not the advertised artistic pencil sketches, and asked whether the agents were used. Honest answer: no agents ran; every artifact is script-seeded.

**Done**

- Dispatched two OpenCode subagents: `reviewer` (verdict **fail**, `work/jobs/live-230-s-beverly-st/sketch.review.md`) and `designer` (critique; its write was denied, so the orchestrator saved `sketch/design-notes.md`). The router marked both `UNVERIFIABLE` (grader dispatch failed). Findings are listed in `docs/HANDOFF.md` section 5.
- Image-generation of artistic renderings failed on all four jobs: API key expired. Nothing was generated.
- Portal: new `status/index.html` (17 areas as built / partly built / not built) and `process/index.html` (44-stage pipeline strip, one table per squad with every agent's reads and writes and real gate verdicts from the demo and live runs); both linked in the nav; `docs/BUILD-LOG.md` and `docs/ARCHITECTURE.md` published under `site/raw/docs/`.
- Archived the agent and knowledge generators into `docs/generators-archive/` (they only existed in a temp folder). Added `docs/HANDOFF.md` for restarting the conversation.

**Evidence:** `node scripts/build-all.mjs` exit 0; web-qa 200 pages, 0 broken links, 0 issues; `verify-project.ps1` PASS.

**Open:** renderer is still schematic; findings 1-7 in `docs/HANDOFF.md` are unaddressed; agents have never run live; image key must be renewed.
