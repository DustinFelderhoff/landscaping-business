---
# Machine-readable. Parsed by scripts/*.ps1 between the --- delimiters.
# Do not reorder or delete keys. Values below are written by the runner and agents.
schema: 1
active_item_id: null
current_stage: idle
current_subtask: null
completed_artifacts:
  - work/jobs/demo-casper-001/ (34 stage artifacts, run-log.jsonl)
  - knowledge/ (capabilities, catalog, online price book, cost books, rules, layouts, style, web theme)
  - agents/ (64 agent specs + instructions), framework/ (schema, 81 artifacts, squads, principles)
  - harness/ (opencode, claude-code, generic)
  - site/ (160 pages, generated), logs/verdicts.jsonl, logs/evals/report.json, logs/evals/web-qa.json, logs/deploy-report.json
last_updated: 2026-12-22T16:00:00Z
decisions:
  - "2026-12-22 owner: build in this repo; host HTML from git (GitHub Pages); do not push without owner say-so"
  - "2026-12-22 owner: no real material costs; price from what is online now; owner inputs and APIs come later"
  - "2026-12-22 owner: colored-pencil references = collage at storage.googleapis.com/msgsndr/CgvOgO3743xCjHf2CC1L/media/65f957524d78695697c2e6ac.jpeg"
  - "2026-12-22 builder: demo job is synthetic and script-seeded; subagent models were unavailable so all lanes were built directly"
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
