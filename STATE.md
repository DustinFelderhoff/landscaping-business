---
# Machine-readable. Parsed by scripts/*.ps1 between the --- delimiters.
# Do not reorder or delete keys. Values below are written by the runner and agents.
schema: 1
active_item_id: null
current_stage: idle
current_subtask: null
completed_artifacts: null
last_updated: null
decisions: []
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
