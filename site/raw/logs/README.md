# Logs

Append-only telemetry; written by the runner and agents, never hand-edited.

- `ledger.jsonl` — one JSON object per completed step:
  `{"item":"...","stage":"...","agent":"...","model":"...","artifact":"...","at":"<ISO-8601 UTC>"}`
- `errors.jsonl` — one JSON object per failure, classified:
  `{"agent":"...","model":"...","class":"compliance|process|capability|tool","detail":"...","at":"<ISO-8601 UTC>"}`

A failure is data, not a reason to restart from zero. Retries stay bounded.
