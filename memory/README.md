# Memory

Durable memory and telemetry for this project. Append-only: never edit or truncate a prior
line; re-scored work is a new line. Every JSONL file documents its schema here and names
its writer.

## Files

| File | Shape | Writer | Rule |
|---|---|---|---|
| `MEMORY.md` | sections of learned patterns | reflector / agents | append `Learned Patterns`, never rewrite rules |
| `*.jsonl` | one JSON object per line | named script/agent | append-only |
| `*.json` | derived config or scores | named generator | regenerated, never hand-edited |

## MEMORY.md sections

- `Helpful Patterns` — measured win, with run count and delta.
- `Hurtful Anti-Patterns` — with the named failure, not just the label.
- `Learned Patterns (YYYY-MM)` — append-only bullets; human resolves conflicts with rules.
