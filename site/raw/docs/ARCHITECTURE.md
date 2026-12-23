# Architecture

Describe the project as built, not as intended. Every claim must be checkable against a file.

Last full revision: 2026-12-22

## 1. What this is

Two layers live in this repo.

1. **SilverScapes design-to-price demo (current focus).** A portable 61-agent framework plus a static HTML portal that shows how a client request becomes an existing-conditions (as-is) drawing verified first, then a colored-pencil 2D landscape plan and a priced good/better/best estimate for SilverScapes Landscaping (Casper, WY). Master spec: `docs/specs/silverscapes-demo.md`. Hosted from `site/` by `docs/ci/pages.yml.example (optional Actions workflow; the pushing token lacked workflow scope, so Pages serves the main branch root via the root index.html redirect)` (deployed once at commit `2c22bbb`; v2 not yet pushed).
2. **Greenline framework showcase (earlier, untouched).** A synthetic residential-install pipeline: `modules/registry.json`, `.opencode/agents/*`, `scripts/build-showcase.mjs`, `showcase/`. Its tests still run.

The SilverScapes demo job is **synthetic**. Material prices are **online reference prices**. Labor, markup, tax, production rates, and contingency are **labeled assumptions**. Job artifacts are produced by deterministic scripts, not live model calls.

## 2. Inventory

| Area | Count | Notes |
|---|---:|---|
| SilverScapes agents | 61 | `agents/<id>/{spec.json,instructions.md}`, 8 squads |
| Artifacts | 100 | `framework/artifacts.json` (14 external inputs) |
| Demo job stages | 44 | `work/jobs/demo-casper-001/` (43 pass, 1 skipped) |
| Automated gates | 111 | `scripts/lib/gates.mjs`; 1 judged gate has no automation |
| Portal pages | 198 | generated into `site/` (includes 21 live-walkthrough pages under `walkthrough/`, incl. 4 sketch pages) |
| Harness targets | 3 | `harness/opencode`, `harness/claude-code`, `harness/generic` |
| Greenline agents | 6 | `.opencode/agents/*.md` |
| Skills | 5 | `.opencode/skills/*/SKILL.md` |

## 3. Agents and permissions

Squads: Intake & Orchestration (4), Site Discovery & Existing Conditions (8), Knowledge & Pricing Experts (11), Design (19, led by `lead-designer`), Render & Presentation (5), Estimate & Proposal (5), Platform & Learning (4), Web Portal (5). Every agent's write scope equals its own artifacts' paths; `scripts/validate-framework.mjs` check G enforces that no agent can write another agent's artifact. Reviewers (`design-reviewer`, `render-reviewer`, `estimate-reviewer`, `web-qa-agent`) and the as-is gate (`verification-agent`) use model class `different-from-writer` or a separate stage and write only their own review/verification files.

Full roster with model class, autonomy, reads and writes: `site/agents/index.html` (generated) or `framework/roster-ids.json` + each `spec.json`.

The 61 agent definitions are **not** installed into `.opencode/agents/`. Run `node scripts/adapt-harness.mjs --install opencode` to install them; default output is `harness/`.

## 4. Stages and artifacts

| Stage | Canonical artifact | Producer | Gate |
|---|---|---|---|
| Intake | `01-brief.json`, `01a-public-site.json`, `01b-photos.json`, `02-site.json`, `03-constraints.json` | intake-agent, public-site-data-agent, photo-intake-agent, site-analyst, constraints-agent | GATE-BRF/PSD/PHO/SITE/CON |
| Existing conditions (first gate) | `02a-existing-trees.json`, `02b-existing-hardscape.json`, `02c-access-context.json`, `02d-existing-plan.json`, `02e-existing/as-is.svg`, `02f-existing-verified.json` | existing-trees-agent, existing-hardscape-agent, access-context-analyst, master-planner (existing), pencil-renderer (as-is), verification-agent | GATE-ETR/EHS/ACC/MST/PNC/VER |
| Client appetite + removal options | `03a-client-appetite.json`, `03b-removal-candidates.json` | client-appetite-agent, demolition-decision-agent | GATE-APP/DEM |
| Program + analysis | `04-program.json`, `05-*.json` | lead-designer, climate-microclimate-analyst, soil/zoning/circulation agents | GATE-LD/CLM/SUN/SOIL/ZON/CIR |
| Concept | `06-concept.json` | lead-designer | GATE-LD-2 |
| Design layers | `07-*.json` (12 aspects) | one aspect agent each | per-aspect gates |
| Reconcile + compile | `08-design-decisions.json`, `08-master-plan.json` | lead-designer, master-planner | GATE-LD-3, MST |
| Design review | `08-master-plan.review.json` | design-reviewer (different model class) | halts pipeline on fail |
| Render | `09-render/plan.svg`, `render.review.json` | pencil-renderer, render-reviewer | GATE-PNC, RRV |
| Pricing | `11-takeoff.csv`, `12-material-costs.json`, `13-labor-equipment.json`, `14-estimate.json/.md`, `14-estimate.review.json` | takeoff-agent, cost-build-agent, estimate-agent + reviewer | GATE-TKO/MPR/LEP/EST/ERV |
| Proposal | `15-proposal.md`, `16-client-sheet.html` | proposal-agent, presentation-agent | draft only; owner approves |

A stage is complete only when its artifact exists and its gate passes. `work/jobs/demo-casper-001/logs/run-log.jsonl` records each stage.

## 5. Data contracts

| File | Shape | Writer | Rule |
|---|---|---|---|
| `agents/<id>/spec.json` | `framework/agent-spec.schema.json` | builder / schema-steward | validated by `validate-framework.mjs` |
| `framework/artifacts.json` | artifact registry | derived from specs | one producer per artifact |
| `knowledge/*.csv|json` | catalog, prices, rates | knowledge agents | each value has source/basis/confidence/status |
| `knowledge/online-prices.csv` | reference prices | price-book-agent | never presented as SilverScapes' costs |
| `knowledge/owner-decisions.jsonl` | append-only owner rulings | owner-input-agent | owner input always wins |
| `knowledge/demolition.json`, `concrete-rubric.json`, `tree-rubric.json`, `measurement-accuracy.json`, `photo-shot-list.json`, `public-data-sources.json` | existing-conditions facts and rubrics | existing squad agents | demolition rates assumed and labeled; sources tested live 2026-12-22 |
| `work/jobs/<job>/02d-existing-plan.json`, `02e-existing/as-is.svg`, `02f-existing-verified.json` | as-is drawing and its gate | master-planner, pencil-renderer, verification-agent | no design stage runs before verified / verified-with-flags |
| `work/jobs/<job>/08-master-plan.json` | one geometry source | master-planner | drawing, takeoff, and price all read it; existing objects stay in the object list |
| `logs/verdicts.jsonl`, `logs/evals/report.json` | gate results | `scripts/gate.mjs --all --write` | regenerated deterministically in the demo |

## 6. Scripts

| Script | Does | Model calls |
|---|---|---|
| `scripts/run-demo.mjs` | regenerates the synthetic job end to end (44 stages) | none |
| `scripts/fetch-public-site.mjs` | live public-data fetch (Census, WY parcels, 3DEP, SSURGO, FEMA, OSM with mirror fallback, NAIP); rejects non-catalog hosts | none (HTTP only when run) |
| `scripts/walk-property.mjs` | live public-data walkthrough for one address: builds only what public data supports, renders preliminary as-is SVG, runs gates, writes run log (not part of build-all) | none (HTTP only when run) |
| `scripts/sketch-options.mjs` | schematic existing sketch + concept options for the live walkthrough property; adaptive pencil-render mode, garage/concrete-slab sketch types (not part of build-all) | none |
| `scripts/lib/price-plan.mjs` | takeoff from plan geometry; deterministic pricing incl. demolition and alternates | none |
| `scripts/lib/pencil-render.mjs` | plan to colored-pencil SVG (proposed and as-is modes) | none |
| `scripts/lib/gates.mjs`, `scripts/gate.mjs` | per-gate checks, per-agent or `--all` | none |
| `scripts/validate-framework.mjs` | roster, schema, graph, permissions, examples | none |
| `scripts/adapt-harness.mjs` | compiles agents for OpenCode, Claude Code, generic | none |
| `scripts/build-portal.mjs`, `scripts/web-qa.mjs`, `scripts/deploy-report.mjs` | site, QA, deploy readiness | none |
| `scripts/build-all.mjs` | all of the above in order (3 passes to converge) | none |
| `scripts/build-showcase.mjs`, `scripts/lib/price-quote.mjs` | Greenline showcase (earlier) | none |

## 7. Known gaps

- **No real SilverScapes costs.** Prices are online references (retail shelf, cost-guide ranges, assumed placeholders, needs-quote). Plants have no published Casper price; placeholders are labeled `assumed`. Owner: supply invoices via `knowledge/owner-inbox/`.
- **Labor rates, production rates, equipment, markup, contingency, tax** are assumptions (`status: assumed`). Casper sales tax sources disagree (5% vs 6%).
- **Agents have not been run live.** The demo job is script-seeded; `GATE-OWN-2` (append-only) is judged, not automated.
- **No A/B trial has run.** Three are planned in `logs/evals/report.json`.
- **v2 not yet pushed.** Commit `2c22bbb` is deployed on GitHub Pages (v1); the existing-conditions v2 changes plus the live walkthrough are committed only after owner say-so. `logs/deploy-report.json` shows `published: false` for the current build.
- **Live walkthrough job is public-data only** (`work/jobs/live-230-s-beverly-st/`): real property (230 S Beverly St, Casper WY 82601), owner personal fields omitted. It is blocked at the as-is gate (no client contact, no photos, no site visit); trees, hardscape, doors/access widths, appetite, demolition decisions, design, and pricing are not built yet.
- **Concept sketches are schematic, not verified or priced** (`work/jobs/live-230-s-beverly-st/sketch/`): lot = tax-map parcel, house = OSM footprint; garage, driveway, front door/step, and T1-T4 tree positions are approximate relative placements from the test reference views. Reference screenshots are not stored in the repo. Every dimension and tree fact remains `[CONFIRM]`.
- **Public data fetcher depends on public servers.** `scripts/fetch-public-site.mjs` was tested live on 2026-12-22 (geocode, parcel, elevation, flood zone, soil map unit, NAIP image OK; Overpass returned HTTP 502 on the last test and is recorded as an error, never invented). County 3-6 in orthoimagery/lidar access and license are unconfirmed `[CONFIRM]`.
- **Client photos are synthetic placeholders in the demo**; photo view P07 (utilities/hose bibs) is missing and stays an open `[CONFIRM]`. Existing-object edges sourced from photos or NAIP are dashed and above the 0.5 ft firm-quote tolerance.
- **Demolition rates, concrete thickness, and reinforcement are assumptions** (`knowledge/demolition.json` status `assumed`); every removal carries `[CONFIRM: thickness]` until the edge is inspected.
- **Render is a procedural imitation** of the owner's colored-pencil references, plan view only; no perspective elevation.
- **Outdoor kitchen, water feature, sport court** have no public price (`needs-quote`) and are not in the demo job.
- Logo and brand permission for the portal: `[CONFIRM]` (no logo is used).

## 8. Decisions worth remembering

1. Agents write words and structure; scripts do math: `scripts/lib/price-plan.mjs`.
2. One geometry source (`08-master-plan.json`) drives drawing, takeoff, and price: so they cannot disagree.
3. Reviewers are a different model class and never edit: the design reviewer caught two real defects during the build (a sprinkler on the patio; a bed-id lookup bug) and the pipeline halts on a failed review.
4. Portable definitions (JSON + Markdown + Node) with compiled harness bundles: OpenCode today, others later.
5. Build in this repo, additive to the Greenline showcase, hosted from `site/` via GitHub Pages: `docs/ci/pages.yml.example (optional Actions workflow; the pushing token lacked workflow scope, so Pages serves the main branch root via the root index.html redirect)`.
6. Existing conditions come first: the as-is drawing (`02d` -> `02e-existing/as-is.svg` -> `02f-existing-verified`) is verified before any design stage. Everything existing defaults to **retain**; removal needs a grade D (or C with design conflict/client request), evidence, ownership where relevant, and client approval. Required removals are in every tier; optional removals are priced as `alt:<object>` lines with marginal pricing and never enter a tier total.
7. Google Maps / Street View are not pipeline inputs (terms forbid caching, screenshots, and tracing). Public data comes from Census, Wyoming State Lands parcels, USGS NAIP/3DEP, NRCS SSURGO, FEMA NFHL, and OpenStreetMap; client and estimator photos fill what aerials cannot show.
