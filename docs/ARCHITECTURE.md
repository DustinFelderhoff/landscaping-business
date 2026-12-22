# Architecture

Describe the project as built, not as intended. Every claim must be checkable against a file.

Last full revision: 2026-12-22

## 1. What this is

Two layers live in this repo.

1. **SilverScapes design-to-price demo (current focus).** A portable 64-agent framework plus a static HTML portal that shows how a client request becomes a colored-pencil 2D landscape plan and a priced good/better/best estimate for SilverScapes Landscaping (Casper, WY). Master spec: `docs/specs/silverscapes-demo.md`. Hosted from `site/` by `docs/ci/pages.yml.example (optional Actions workflow; the pushing token lacked workflow scope, so Pages serves the main branch root via the root index.html redirect)` (not yet pushed or enabled).
2. **Greenline framework showcase (earlier, untouched).** A synthetic residential-install pipeline: `modules/registry.json`, `.opencode/agents/*`, `scripts/build-showcase.mjs`, `showcase/`. Its tests still run.

The SilverScapes demo job is **synthetic**. Material prices are **online reference prices**. Labor, markup, tax, production rates, and contingency are **labeled assumptions**. Job artifacts are produced by deterministic scripts, not live model calls.

## 2. Inventory

| Area | Count | Notes |
|---|---:|---|
| SilverScapes agents | 64 | `agents/<id>/{spec.json,instructions.md}`, 7 squads |
| Artifacts | 81 | `framework/artifacts.json` (11 external inputs) |
| Demo job stages | 34 | `work/jobs/demo-casper-001/` (33 pass, 1 skipped) |
| Automated gates | 87 | `scripts/lib/gates.mjs`; 1 judged gate has no automation |
| Portal pages | 160 | generated into `site/` |
| Harness targets | 3 | `harness/opencode`, `harness/claude-code`, `harness/generic` |
| Greenline agents | 6 | `.opencode/agents/*.md` |
| Skills | 5 | `.opencode/skills/*/SKILL.md` |

## 3. Agents and permissions

Squads: Intake & Orchestration (4), Knowledge & Pricing Experts (18), Design (20, led by `lead-designer`), Render & Presentation (5), Estimate & Proposal (6), Platform & Learning (4), Web Portal (7). Every agent's write scope equals its own artifacts' paths; `scripts/validate-framework.mjs` check G enforces that no agent can write another agent's artifact. Reviewers (`design-reviewer`, `render-reviewer`, `estimate-reviewer`, `web-qa-agent`) use model class `different-from-writer` and write only review files.

Full roster with model class, autonomy, reads and writes: `site/agents/index.html` (generated) or `framework/roster-ids.json` + each `spec.json`.

The 64 agent definitions are **not** installed into `.opencode/agents/`. Run `node scripts/adapt-harness.mjs --install opencode` to install them; default output is `harness/`.

## 4. Stages and artifacts

| Stage | Canonical artifact | Producer | Gate |
|---|---|---|---|
| Intake | `01-brief.json`, `02-site.json`, `03-constraints.json` | intake-agent, site-analyst, constraints-agent | GATE-BRF/SITE/CON |
| Program + analysis | `04-program.json`, `05-*.json` | lead-designer, climate/sun/soil/zoning/circulation agents | GATE-LD/CLM/SUN/SOIL/ZON/CIR |
| Concept | `06-concept.json` | lead-designer | GATE-LD-2 |
| Design layers | `07-*.json` (12 aspects) | one aspect agent each | per-aspect gates |
| Reconcile + compile | `08-design-decisions.json`, `08-master-plan.json` | lead-designer, master-planner | GATE-LD-3, MST |
| Design review | `08-master-plan.review.json` | design-reviewer (different model class) | halts pipeline on fail |
| Render | `09-render/plan.svg`, `render.review.json` | pencil-renderer, render-reviewer | GATE-PNC, RRV |
| Pricing | `11-takeoff.csv`, `12-material-costs.json`, `13-labor-equipment.json`, `14-estimate.json/.md`, `14-estimate.review.json` | takeoff, pricing, estimate agents + reviewer | GATE-TKO/MPR/LEP/EST/ERV |
| Proposal | `15-proposal.md`, `16-client-sheet.html` | proposal-agent, presentation-agent | draft only; owner approves |

A stage is complete only when its artifact exists and its gate passes. `work/jobs/demo-casper-001/logs/run-log.jsonl` records each stage.

## 5. Data contracts

| File | Shape | Writer | Rule |
|---|---|---|---|
| `agents/<id>/spec.json` | `framework/agent-spec.schema.json` | builder / schema-steward | validated by `validate-framework.mjs` |
| `framework/artifacts.json` | artifact registry | derived from specs | one producer per artifact |
| `knowledge/*.csv|json` | catalog, prices, rates | knowledge agents | each value has source/basis/confidence/status |
| `knowledge/online-prices.csv` | reference prices | online-price-research-agent | never presented as SilverScapes' costs |
| `knowledge/owner-decisions.jsonl` | append-only owner rulings | owner-input-agent | owner input always wins |
| `work/jobs/<job>/08-master-plan.json` | one geometry source | master-planner | drawing, takeoff, and price all read it |
| `logs/verdicts.jsonl`, `logs/evals/report.json` | gate results | `scripts/gate.mjs --all --write` | regenerated deterministically in the demo |

## 6. Scripts

| Script | Does | Model calls |
|---|---|---|
| `scripts/run-demo.mjs` | regenerates the synthetic job end to end | none |
| `scripts/lib/price-plan.mjs` | takeoff from plan geometry; deterministic pricing | none |
| `scripts/lib/pencil-render.mjs` | master plan to colored-pencil SVG | none |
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
- **Pages not deployed.** Nothing has been pushed; Pages must be enabled by the owner.
- **Render is a procedural imitation** of the owner's colored-pencil references, plan view only; no perspective elevation.
- **Outdoor kitchen, water feature, sport court** have no public price (`needs-quote`) and are not in the demo job.
- Logo and brand permission for the portal: `[CONFIRM]` (no logo is used).

## 8. Decisions worth remembering

1. Agents write words and structure; scripts do math: `scripts/lib/price-plan.mjs`.
2. One geometry source (`08-master-plan.json`) drives drawing, takeoff, and price: so they cannot disagree.
3. Reviewers are a different model class and never edit: the design reviewer caught two real defects during the build (a sprinkler on the patio; a bed-id lookup bug) and the pipeline halts on a failed review.
4. Portable definitions (JSON + Markdown + Node) with compiled harness bundles: OpenCode today, others later.
5. Build in this repo, additive to the Greenline showcase, hosted from `site/` via GitHub Pages: `docs/ci/pages.yml.example (optional Actions workflow; the pushing token lacked workflow scope, so Pages serves the main branch root via the root index.html redirect)`.
