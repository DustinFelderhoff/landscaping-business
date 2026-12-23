# Handoff: SilverScapes design-to-price framework

Written 2026-12-23 so a new conversation can restart cleanly. Read this, then `STATE.md`, then `docs/BUILD-LOG.md` (dated entries, newest last). Disk wins over this file if they disagree.

## 1. Goal and rules

Demo an AI agent framework for **SilverScapes Landscaping** (Casper, WY; 308 N McKinley St): a client request becomes a verified as-is drawing, a colored-pencil style plan and a priced good/better/best estimate. It must be portable beyond OpenCode and hosted on GitHub Pages.

Fatal rules (also in `AGENTS.md`):
- Never invent prices, measurements, availability or contract terms. Use sourced values, labeled `assumed` values, or `[CONFIRM: ...]`.
- Agents write words; scripts do math (`scripts/lib/price-plan.mjs`).
- No agent grades its own output. Reviewers never edit.
- Never send or publish client-facing material without owner approval. Never push without the owner's say-so.
- Google Maps and Street View are not pipeline inputs (terms forbid caching, screenshots and tracing). Allowed public sources: Census geocoder, Wyoming State Lands parcels, USGS NAIP/3DEP, NRCS SSURGO, FEMA NFHL, OpenStreetMap. The owner said the supplied Google screenshots were "just a test" and told me to proceed. They were used only as relative layout guidance and are not stored in the repo.
- Material prices are online reference prices, not SilverScapes costs. Labor, markup, tax, contingency and production rates are labeled assumptions.
- Never hand-edit generated output: `site/`, `harness/`, `framework/artifacts.json`, `agents/` (regenerated from generators, see section 6).

## 2. Live site

Base: https://dustinfelderhoff.github.io/landscaping-business/site/
- `index.html` overview; `agents/`, `squads/`, `artifacts/`, `demo/`, `pricing/`, `build/`, `eval/`, `design-system/`
- `status/index.html` what is built and not built (new)
- `process/index.html` every agent with inputs, outputs and gate verdicts (new)
- `walkthrough/index.html` live property test (230 S Beverly St) and 20 output pages, including `sketch-existing`, `option-a`, `option-b`, `option-c`, `options-notes`
- Repo root `index.html` redirects to `site/index.html`. Pages serves the `main` branch root. The Actions workflow is saved as `docs/ci/pages.yml.example` because the gh token lacks `workflow` scope.

## 3. State at handoff

Commits on `main`: `b192c67` Greenline showcase, `6c4169d` redirect, `2c22bbb` v1 (64 agents), `f5dc8b4` v2 existing conditions plus live walkthrough, `c759a42` schematic sketches. The status/process pages and this handoff go in the commit after these.

Numbers (from the last `build-all`): 61 agents, 8 squads, 100 artifacts, 111 automated gates pass / 0 fail / 1 judged, 23 unit tests pass, 200 portal pages, 0 broken links, deterministic rebuild.

Demo job `work/jobs/demo-casper-001/` is **synthetic** (64 x 52 ft lot, 44 stages). Totals: good $26,001.80, better $34,443.12, best $42,389.16; optional alternate "remove old east pad and plant" +$298.12 outside all tiers.

Live job `work/jobs/live-230-s-beverly-st/`: real property 230 S Beverly St, Casper WY 82601 (parcel 33791011500500, 157.4 x 50 ft tax-map, 7,870 sq ft; OSM house about 39 x 30 ft, unverified; FEMA zone AE as returned; SSURGO Urban land-Silhouette complex). Public data only: no client contact, no photos, no site visit, owner personal fields omitted. 6 of 11 stages pass their gates and the as-is gate (`02f-existing-verified`) is **blocked**.

## 4. What is built, partly built, not built

Built: agent specs and instructions (`agents/`), artifact registry, gates (`scripts/lib/gates.mjs`), pricing engine incl. demolition and alternates, synthetic demo job, live public-data fetcher (`scripts/fetch-public-site.mjs`), live walkthrough builder (`scripts/walk-property.mjs`), portal generator, QA (`scripts/web-qa.mjs`), harness bundles for OpenCode, Claude Code and generic JSON.

Partly built: the live walkthrough (stops at the as-is gate); schematic sketches (`scripts/sketch-options.mjs`, outputs in `work/jobs/live-230-s-beverly-st/sketch/`).

Not built: artistic colored-pencil rendering; **agents running live** (all 61 portable agents are script-seeded; only an OpenCode `reviewer` and `designer` subagent ran once each); client photos P01-P08 and site visit; real SilverScapes costs; live sourcing, scheduling and project-management for real jobs; sun/grading/irrigation/lighting design for the real lot; A/B trials.

## 5. Open findings (act on these next)

Reviewer verdict on the live job and sketches: **fail** (`work/jobs/live-230-s-beverly-st/sketch.review.md`; unverified by the router because grader dispatch failed). Designer critique: `.../sketch/design-notes.md` (also unverified).

Key points:
1. The sketches look like a CAD-style plan, not a colored-pencil drawing. Trees are faint discs, plants are tiny star/tuft marks that read like sprinklers. The owner noticed and complained.
2. Garage, driveway, step, door and trees T1-T4 have no auditable source; labeled `photo-relative` but no photos are in the repo. They contradict `02a/02b/02d/02f` (0 trees, 0 hardscape). Relabel as `unsourced-owner-view` and draw all non-surveyed items dashed.
3. The sketch options are design output while `02f` is blocked and no waiver is recorded. Record a test waiver or remove the options.
4. The parcel legal description includes a "17.5 ft strip vac Beverly St" on the east, so the east ~17 ft is probably vacated right-of-way. The sketch draws the driveway, lawn and trees to the edge. Flag in `02-site`, `02d` and sketches.
5. FEMA AE was queried at the geocoded street point, not the parcel. Re-query at the parcel centroid.
6. Patio drawn 22 x 20 ft but labeled 20 x 20. Walk polygon has jitter artifacts. T1/T4 canopies overhang the neighbor. Tree `protect_r_ft` is 0 everywhere (root-zone rule DR-EXIST-02 not applied). Beds hard-coded `sun: part`.
7. Designer: walk within about 5.5 ft of T2; walk 3.2 ft wide (rule 4 ft); lawn slivers under 8 ft; patio has no link to an unknown back door; two sumacs will not fit a 4 ft bed; pergola should move east of T3; path lights too close and on the centerline; transformer needs about 36 W; revise Option A first and hold B/C until back door, tree sizes/species, access width, grade, 811 locates and pergola frost depth/permit are known.

## 6. How to work in the repo

Commands (all must exit 0):
- `node scripts/build-all.mjs` (runs demo, harness, portal, QA, gates, framework validation; 3 passes to converge)
- `node --test "scripts/lib/*.test.mjs"`
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-project.ps1`
- Live job: `node scripts/walk-property.mjs "<address>"` then `node scripts/sketch-options.mjs`. These are not part of `build-all`.
- `node scripts/fetch-public-site.mjs "<address>"` for just the public data.

Portal generator: `scripts/build-portal.mjs` with `portal/src/{components.mjs,styles.css,client.js}`. The walkthrough pages are produced only if `work/jobs/live-230-s-beverly-st/` exists.

**Agent and knowledge generators are archived in `docs/generators-archive/`** (`agents-data.mjs`, `agents-data2.mjs`, `gen-agents.mjs`, `gen-knowledge.mjs`, `gen-knowledge2.mjs`). They were previously only in a temp scratchpad. `agents/` is generated by `gen-agents.mjs`; their import paths were written for the scratchpad, so adjust paths if you re-run them. Prefer editing specs through these generators and regenerating, or edit `agents/<id>/spec.json` and rerun `adapt-harness.mjs` and validation.

Agent consolidation (64 to 61): merged into `commercial-terms-agent`, `site-operations-cost-agent`, `install-methods-agent`, `labor-agent`, `price-book-agent`, `climate-microclimate-analyst`, `cost-build-agent`, `portal-composer-agent`. New `existing` squad: `public-site-data-agent`, `photo-intake-agent`, `existing-trees-agent`, `existing-hardscape-agent`, `access-context-analyst`, `verification-agent`, `client-appetite-agent`, `demolition-decision-agent`.

Existing-conditions rules: the as-is drawing (`02d` -> `02e-existing/as-is.svg` -> `02f`) is the first gate; every existing element defaults to retain; removal needs grade D (or C with design conflict or client request), evidence, ownership (trees) and approval; optional removals are priced as `alt:<object>` lines excluded from tier totals; measurements from methods above 0.5 ft tolerance cannot appear in a firm quote.

## 7. Gotchas

- PowerShell quoting breaks `node -e` with quotes. Write a `.mjs` file and run it.
- Git warns about LF/CRLF; harmless.
- Overpass (OSM buildings) is intermittent; the fetcher tries `overpass-api.de`, `z.overpass-api.de` and `overpass.kumi.systems`.
- **Image generation failed: API key expired.** No artistic renderings exist. Renew the key to rerun the four generations (reference plan PNGs are made with Edge headless from the sketch SVGs; prompts are in this conversation's history, summary: top-down colored-pencil plan, keep layout, no map UI).
- Subagent dispatch is unreliable. The router returned `UNVERIFIABLE` ("grader dispatch failed") for both subagents, and the designer could not write its file (the orchestrator saved its summary). Compaction subagents sometimes error on malformed media strings; ignore them.
- Owner's colored-pencil style reference: https://storage.googleapis.com/msgsndr/CgvOgO3743xCjHf2CC1L/media/65f957524d78695697c2e6ac.jpeg

## 8. Recommended next steps (owner has approved none of these yet)

1. Rebuild the renderer with real mark-making: foliage clusters, cast shadows, trunks, stippled planting drifts, roofline and stone texture; real tree and shrub symbols instead of stars.
2. Apply the reviewer and designer fixes in section 5: relabel unsourced items, vacated-strip flag, root-zone rings, test waiver in `02f`, revise Option A, fix the patio label.
3. Renew the image key, then generate artistic renderings using the plan geometry as a layout guide (presentation only; the plan stays the source of truth for quantities).
4. Actually run the agents live (the `designer`, `estimator`, `reviewer` OpenCode subagents) and record real run logs.
5. Get real inputs: client photos P01-P08, a site visit, the owner's real costs and markup (`knowledge/owner-inbox/`), the back door location and tree data.

## 9. Decision log (owner)

- Build in this repo only; host from git (Pages); do not push without say-so (deploy approval recorded as OD-0005; later pushes were requested per turn).
- No real material costs exist; price from online references.
- Colored-pencil references = the collage above.
- v2: build all existing-conditions gaps, as-is verification first, consolidate agents.
- Default to retaining concrete; remove only with grade, conflict, evidence and approval.
- Pick a residential suburban house near the company address and publish an HTML page per output.
- Proceed as a test with the supplied reference views; produce a pencil sketch of existing plus options.
- Wants an HTML status page (built vs not built) and a process map of agents with inputs and outputs (both now built).
