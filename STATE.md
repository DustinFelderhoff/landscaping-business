---
# Machine-readable. Parsed by scripts/*.ps1 between the --- delimiters.
# Do not reorder or delete keys. Values below are written by the runner and agents.
schema: 1
active_item_id: null
current_stage: idle
current_subtask: null
completed_artifacts:
  - work/jobs/demo-casper-001/ (44 stages: 43 pass, 1 skipped; run-log.jsonl; includes 01a-public-site, 01b-photos, 02a-02f existing conditions + 02e-existing/as-is.svg, 03a appetite, 03b removal candidates)
  - knowledge/ (capabilities, catalog, online price book, cost books, demolition + measurement accuracy + concrete/tree rubrics + photo shot list + public data sources, rules, layouts, style, web theme)
  - agents/ (61 agent specs + instructions, 8 squads), framework/ (schema, 100 artifacts, squads, principles)
  - scripts/fetch-public-site.mjs (live public-data fetcher; 7 datasets, Overpass mirror fallback, Google hosts rejected)
  - work/jobs/live-230-s-beverly-st/ (LIVE public-data walkthrough of 230 S Beverly St, Casper WY 82601: 11 stages, 6 gate-pass / 5 blocked at as-is gate; preliminary as-is SVG + NAIP image + WALKTHROUGH.md; owner personal fields omitted)
  - work/jobs/live-230-s-beverly-st/sketch/ (schematic existing pencil sketch + Option A front refresh, Option B back patio, Option C shade retreat with pergola; sketch.json + OPTIONS.md; approximate relative layout, not a survey, not priced)
  - scripts/walk-property.mjs (fetches live public data for one address, builds only the artifacts public data supports, runs gates, writes run log)
  - scripts/sketch-options.mjs (concept sketch generator for the live job; adaptive pencil-render mode + garage/concrete-slab sketch types)
  - harness/ (opencode, claude-code, generic)
  - site/ (198 pages, generated, including 21 walkthrough pages under site/walkthrough/), logs/verdicts.jsonl, logs/evals/report.json, logs/evals/web-qa.json, logs/deploy-report.json
last_updated: 2026-12-22T18:00:00Z
decisions:
  - "2026-12-22 owner: build in this repo; host HTML from git (GitHub Pages); do not push without owner say-so"
  - "2026-12-22 owner: no real material costs; price from what is online now; owner inputs and APIs come later"
  - "2026-12-22 owner: colored-pencil references = collage at storage.googleapis.com/msgsndr/CgvOgO3743xCjHf2CC1L/media/65f957524d78695697c2e6ac.jpeg"
  - "2026-12-22 builder: demo job is synthetic and script-seeded; subagent models were unavailable so all lanes were built directly"
  - "2026-12-22 owner (v2): build all existing-conditions gaps — public data intake, client photos, existing trees/concrete inventory, access/context, keep-vs-remove decisions, client appetite, demolition pricing, as-is verification drawing as the first gate — and consolidate agents (64 -> 61)"
  - "2026-12-22 builder (v2): existing elements default to retain; removals need grade/evidence/approval; optional removals priced as alternates outside tiers; Google Maps/Street View excluded as pipeline inputs; v2 not pushed pending owner say-so"
  - "2026-12-22 owner: pick a residential suburban house near the company address for a live public-data walkthrough and publish an HTML page for each output"
  - "2026-12-22 builder: live walkthrough property = 230 S Beverly St, Casper WY 82601 (residential, ~0.8 mi SE of 308 N McKinley; parcel 33791011500500; 157.4 x 50 ft, 7,870 sq ft; OSM house 1,175.6 sq ft); 6/11 stages gate-pass, blocked at existing-verified; no owner personal fields, no Google data"
  - "2026-12-22 owner: move forward as a test; provide a pencil sketch of the existing and some options (reference views not stored in the repo)"
  - "2026-12-23 owner: wanted status and process-map pages and md files to restart; built site/status, site/process, docs/HANDOFF.md (read it first); reviewer failed the sketches; image key expired; agents have not run live"
  - "2026-12-22 builder: schematic sketches built (existing + Option A/B/C) with garage, driveway, step, door, and T1-T4 tree positions labeled approximate; lot = tax-map parcel, house = OSM footprint; concepts not priced; as-is gate remains blocked"
---

# Pipeline State

Single source of truth for where work stands. Read this **first** on every start, resume,
or restart. Never start a stage whose artifact already exists and passed its gate.

## Resume procedure

1. Read this file. If `active_item_id` is `null`, pick the next item from your queue.
2. Scan the item folder for existing stage artifacts. What exists is done; what does not
   exist is the work.
3. If `current_subtask` is non-null, that atom is where you resume — not the stage before
   it, not the stage after it.
4. Do not re-run a finished artifact. `completed_artifacts` is the receipt list; a file
   listed and unchanged on disk is done even when its score was low.

## Field reference

| Field | Meaning |
|---|---|
| `active_item_id` | The work item currently in flight, or `null` |
| `current_stage` | Stage name, or `idle` |
| `current_subtask` | Active atom when running fine-grained, else `null` |
| `completed_artifacts` | Paths written and accepted this item |
| `decisions` | Append-only verdicts and human rulings, newest last |

## Writing rules

- Append to lists; never truncate them mid-run.
- Timestamps are ISO 8601 UTC.
- After writing any artifact, update `completed_artifacts` and `last_updated` in the same
  step.

## SilverScapes demo: how to regenerate

`node scripts/build-all.mjs` rebuilds the demo job, harness bundles, portal, QA, and gates. The output is deterministic (two consecutive runs produce an identical tree).
