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
