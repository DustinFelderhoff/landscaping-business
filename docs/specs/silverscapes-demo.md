# SilverScapes Design-to-Price Demo — Master Spec

Single source of truth for every build lane. If a lane brief and this file disagree, this file wins; flag the conflict.

## 1. Goal

A static HTML portal, hosted on GitHub Pages from this repo, that shows how a **multi-agent design-to-price system** would work for **SilverScapes Landscaping** (Casper, WY; https://silverscapeslandscaping.com). It must:

1. Show every agent: what it does, how to build it, what artifacts it consumes, what artifact it produces, with drill-down to the raw spec, instructions, schema, gate, and a sample artifact.
2. Show one end-to-end demo job: brief -> public data + client photos -> existing conditions -> **as-is (existing) drawing verified by the client** -> design layers -> master plan -> **colored-pencil 2D plan** -> takeoff (with demolition) -> priced estimate (good/better/best plus optional alternates) -> review.
3. Be harness-portable. OpenCode Go is today's runner; the source of truth is plain files (JSON, Markdown, Node), and an adapter compiles them for any harness.

This is a **demo of how it would work**, not production. The demo run uses seeded artifacts produced by deterministic scripts, not live LLM calls. The portal must say so plainly.

## 2. Company facts (public, from silverscapeslandscaping.com — cite, never embellish)

- Casper, WY; 308 N McKinley St; M-F 8-5; owner-run; "Service Honorably"; ~10 years in business.
- Landscaping services: Design and Creation (paid service), Irrigation, Soft materials (trees, shrubs, perennials, decorative plants, annuals, sod, mulch), Hard materials (pavers, flagstone, boulders, retaining walls, decorative rock, gravel and base course, edging and borders), Landscape lighting, Water features and fire pits, Pergolas, Outdoor kitchens, Play/sporting areas (basketball, tennis, pickleball, putting greens, kid play pens).
- Maintenance: seasonal clean-up, trimming (trees up to 15 ft), aeration and power raking, mowing, lawn treatments, weed prevention, irrigation maintenance/winterization.
- Published project bands: small $1,500-$10,000; medium $10,000-$60,000; large $60,000+. Factors: design and planning, area, removal/current site/access, materials, usage, night lighting, water features/fire pits, structures. These are **sanity guardrails**, not install costs.
- Published maintenance rates per 1,000 sq ft: mowing $10-$25; aeration $20-$24; power raking $50-$60; fertilization $15-$41.50; disease prevention $33-$40; LawnSafe herbicide $20-$25; clean-up $25-$80; trimming $35-$130.
- Style reference (owner-provided collage): https://storage.googleapis.com/msgsndr/CgvOgO3743xCjHf2CC1L/media/65f957524d78695697c2e6ac.jpeg — graphite + colored-pencil plan views (lawn hatching, flagstone, wood deck, pool, curved planting beds with multi-color stippled perennials, boulders, outdoor kitchen, patio furniture), a colored-pencil perspective elevation with flagstone steps and rounded shrubs, a graphite front elevation with labeled plants, and graphite plan sketches with star/burst plant symbols and numbered tape markers.

## 3. Decisions (from the owner)

1. Build in **this repo** (the only landscaping project). Hosting = GitHub Pages from `site/`. Remote: `origin` = github.com/DustinFelderhoff/landscaping-business. **Never push or change repo settings** without the owner's say-so.
2. The existing synthetic "Greenline" showcase (`showcase/`, `scripts/build-showcase.mjs`, `modules/registry.json`, `.opencode/agents/{intake,estimator,sourcer,project-manager,reviewer,designer}.md`) stays untouched. The SilverScapes work is additive.
3. **No real SilverScapes costs exist.** Agents price from what can be found online now (public retailer/supplier pages, government wage data, extension/industry references). Every number carries `source`, `source_url`, `retrieved` (ISO date), `basis`, `confidence`, `status`. Real owner inputs and APIs come later through `owner-input-agent`.
4. Colored-pencil style references = the collage URL in section 2. `style-reference-agent` derives the style spec from it.

## 4. Fatal rules (inherited from AGENTS.md, restated)

- Never invent prices, measurements, availability, or terms. A value is either sourced, explicitly `assumed` (with rationale, low confidence, flagged), or `[CONFIRM: ...]`.
- **Agents write words and structure; scripts do math.** Areas, quantities, waste, costs, markup, contingency, tax, totals come only from `scripts/lib/price-plan.mjs`.
- No agent grades its own output. Reviewers never edit. Nothing client-facing ships without recorded owner approval.
- Client data is production data: the demo lot, client, and prices are labeled **synthetic / demo**. Never present online reference prices as SilverScapes' real costs.
- Never hand-edit generated output (`site/`, `dist/`). Edit generators and sources.
- No secrets in the repo.

## 5. Layout

```
agents/<agent-id>/spec.json          # portable source of truth (metadata + contract), validated by framework/agent-spec.schema.json
agents/<agent-id>/instructions.md    # role, procedure, rules, escalation, output format — harness-neutral
agents/README.md                     # how to read/build an agent
framework/agent-spec.schema.json     # spec contract
framework/artifacts.json             # artifact registry (id, path, format, schema, description)
framework/squads.json                # squad ids, names, descriptions, order
framework/principles.json            # the 7 principles + where each is enforced
knowledge/                           # long-lived company knowledge artifacts (owned by knowledge agents)
knowledge/web/                       # website theme audit + design tokens
knowledge/style/                     # colored-pencil style spec
work/jobs/demo-casper-001/           # the one synthetic demo job; numbered stage artifacts
scripts/lib/price-plan.mjs           # deterministic takeoff + pricing incl. demolition and alternates (+ tests)
scripts/lib/pencil-render.mjs        # deterministic plan -> colored-pencil SVG (proposed and as-is modes)
scripts/fetch-public-site.mjs        # live public-data fetcher (Census, WY parcels, 3DEP, SSURGO, FEMA, OSM, NAIP); never Google
scripts/validate-framework.mjs       # roster/artifact/graph consistency gate
scripts/run-demo.mjs                 # regenerates the demo job artifacts deterministically
scripts/adapt-harness.mjs            # compile agents/ for opencode | claude-code | generic-json
scripts/build-portal.mjs             # generates site/ from agents/, framework/, knowledge/, work/jobs/
portal/                              # portal SOURCE: tokens, components, templates, client JS
site/                                # GENERATED static site (GitHub Pages root). Never hand-edit.
.github/workflows/pages.yml          # builds/validates, deploys site/ to Pages
dist/                                # gitignored harness output
```

## 6. Agent spec contract (summary; the schema file is authoritative)

`spec.json` fields: `id`, `name`, `squad`, `summary`, `status` (`designed`), `model_class` (`fast|medium|heavy|different-from-writer`), `autonomy` (`owner-led|assisted|autonomous`), `autonomy_notes`, `consumes[]` (artifact ids), `produces[]` (artifact ids), `procedure[]` (2-6 atoms, each independently checkable), `gate[]` (deterministic checks that can fail), `permissions` (`read[]`, `write[]` globs; default deny), `escalation`, `failure_behavior`, `owner_inputs[]` (what the owner can supply and where it lands), `build_recipe[]` (steps to implement this agent in any harness), `principles[]` (which of the 7 it demonstrates), `example_artifact` (path to a real file in repo).

Autonomy modes:
- **owner-led**: owner supplies facts; agent structures/validates; missing = `[CONFIRM]`.
- **assisted**: agent researches/proposes with sources, `status: proposed`; owner approval promotes to `approved`.
- **autonomous**: agent may refresh approved sources; changes append to a change log; price-affecting changes raise a review flag unless pre-authorized.
Owner input always wins; conflicts surface as visible flags, never silent overwrites.

## 7. Roster (61 agents; ids are final)

**Intake & Orchestration (4):** `job-orchestrator`, `owner-input-agent`, `intake-agent`, `constraints-agent`

**Site Discovery & Existing Conditions (8):** `public-site-data-agent` (free public sources only; never Google Maps/Street View), `photo-intake-agent` (shot list and photo records), `existing-trees-agent`, `existing-hardscape-agent`, `access-context-analyst`, `verification-agent` (as-is gate), `client-appetite-agent`, `demolition-decision-agent` (keep by default; removal needs evidence and approval)

**Design squad (19)** — `lead-designer` is the main designer and owns the master plan; every other design agent owns one aspect and hands a layer artifact to it:
`lead-designer`, `site-analyst`, `climate-microclimate-analyst` (Casper: USDA ~4b-5a, wind, snow, short season, sun/microclimate), `soil-grading-drainage-agent`, `circulation-agent`, `spatial-zoning-agent`, `materials-palette-agent`, `hardscape-designer` (pavers, flagstone, patios, edging), `retaining-wall-terrace-designer` (boulders, walls, slope), `planting-designer`, `tree-shrub-specialist`, `perennial-color-specialist`, `lawn-turf-specialist`, `irrigation-designer`, `lighting-designer`, `water-feature-fire-pit-designer`, `structures-designer` (pergolas, outdoor kitchens), `recreation-areas-designer` (play/sport), `design-reviewer`

**Render & Presentation (5):** `style-reference-agent`, `master-planner` (draws the as-is plan, then compiles proposed layers to plan geometry), `pencil-renderer` (as-is and proposed modes), `render-reviewer`, `presentation-agent`

**Knowledge & Pricing Experts (11, consolidated):** `capability-agent`, `material-list-agent`, `supplier-availability-agent`, `plant-catalog-agent`, `price-book-agent` (online research + material cost book), `install-methods-agent` (waste factors + base prep), `labor-agent` (rates + production), `site-operations-cost-agent` (equipment + disposal + mobilization + demolition), `commercial-terms-agent` (markup + contingency + tax), `layout-pattern-agent`, `design-rules-agent`

**Estimate & Proposal (5):** `takeoff-agent`, `cost-build-agent` (material pricing + labor/equipment pricing), `estimate-agent`, `estimate-reviewer`, `proposal-agent`

**Platform & Learning (4):** `schema-steward`, `harness-adapter-agent`, `reflection-agent`, `eval-agent`

**Web Portal (5, consolidated):** `website-theme-agent`, `component-library-agent`, `portal-composer-agent` (IA + page composition + publishing), `web-qa-agent`, `deploy-agent`

A typical job activates ~30-40 of these; conditional agents (irrigation, lighting, water/fire, structures, recreation, retaining wall) skip when out of scope.

**Existing-conditions rules (fatal):** the as-is drawing (`02d` existing plan -> `02e-existing/as-is.svg` -> `02f-existing-verified`) is the first gate; no design stage runs until it is `verified` or `verified-with-flags`. Every existing element defaults to **retain**; removal requires a grade D (or C with design conflict/client request), photo/measurement evidence, confirmed ownership (trees), client approval, and a priced alternate showing the delta. Required removals go in every tier; optional removals are priced as `alt:<object>` lines and excluded from tier totals (marginal pricing: no base mobilization or haul). Facts from methods with > 0.5 ft tolerance cannot be used in a firm quote.

## 8. The seven principles (each must be demonstrably enforced, with a file/command behind it)

1 Progressive disclosure · 2 Artifact-gated state machines · 3 Separation of concerns & least privilege · 4 Heterogeneous model routing · 5 Adaptive granularity · 6 Closed-loop reflexion · 7 Empirical evaluation & A/B telemetry. Details: global skill `engine-principles`.

## 9. Demo job

`work/jobs/demo-casper-001/` — a **synthetic** residential backyard in Casper, WY (64 x 52 ft corner lot: house behind, south-facing slope toward a public alley, existing fence, two trees, two concrete pads, wind from the west). Scope: flagstone patio, curved planting beds with Wyoming-hardy shrubs/perennials, boulder terrace on the slope, lawn (sod), drip irrigation, landscape lighting, a fire pit, and a pergola. Three tiers: good / better / best, plus an optional alternate (remove the old east pad and plant). Stage artifacts `01-brief.json` ... through `16-client-sheet.html`, including `01a-public-site`, `01b-photos`, `02a`-`02f` existing conditions and `02e-existing/as-is.svg`, `03a-client-appetite`, `03b-removal-candidates`, plus `logs/`.

## 10. Quality bar

`node scripts/validate-framework.mjs`, `node --test scripts/lib/`, `node scripts/run-demo.mjs`, `node scripts/build-portal.mjs`, and `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-project.ps1` all exit 0 at the end. The portal works from a plain static file server and from GitHub Pages under a sub-path (use relative URLs). Keyboard-accessible, responsive, readable contrast.
