# Landscaping Business — Agent Operating Rules

Always-on rules only. Detailed protocols live in `.opencode/skills/` and `docs/` and load
on demand. Replace placeholders in `docs/` as the project takes shape.

## Every agent is built by

Follow the global `engine-principles` skill: progressive disclosure, artifact-gated state
machines, separation of concerns and least privilege, heterogeneous model routing, adaptive
granularity, closed-loop reflexion, and empirical evaluation with A/B telemetry.

## What this project does

- Domain: run the landscaping business on artifacts and agents — operations, client
  communication, estimates and quotes, job scheduling, and seasonal planning.
- Inputs: `data/` (import existing business artifacts here first: service list, pricing,
  client/job records, templates)
- Outputs: `work/` (quotes, job sheets, client communications, reports)
- Fatal rules:
  - Client data is production data. Never copy it into demos, tests, fixtures, or shared
    layers; demos use synthetic data only.
  - Never invent prices, measurements, availability, or contract terms. Use the business's
    own inputs or write `[CONFIRM: ...]`.
  - Never send or publish anything to a client without the owner's explicit approval.

## Pipeline (starter — edit as stages are defined)

| Stage | Writes | Gate |
|---|---|---|
| 01-intake | `work/01-intake.md` | scope, site, and requested service cite a `data/` source |
| 02-plan | `work/02-plan.md` | every line item traces to service/price data |
| 03-output | `work/03-output.md` | owner approval recorded before anything leaves the project |

A stage is done only when its artifact and every detail file exist on disk. Read `STATE.md`
first on every start or resume. Disk wins on conflict.

## Agent roster

| Agent | Role | Write scope | Model class |
|---|---|---|---|
| `.opencode/agents/example-worker.md` | replace with real agents | `work/` | inherits parent |

## Layout

- `.opencode/agents/<id>.md` — agent profiles (frontmatter is config, body is the system prompt)
- `.opencode/skills/<id>/SKILL.md` — project skills, loaded on demand
- `.opencode/commands/<name>.md` — slash-command prompt templates
- `.opencode/plugins/` — project plugins (`.ts`/`.js`, discovered automatically)
- `.opencode/retired/` — retired agents/skills (not loaded)
- `docs/`, `memory/`, `logs/`, `scripts/`, `data/`, `work/` — as described in `docs/ARCHITECTURE.md`

## Checks

- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-project.ps1` must PASS.
- Append failures to `logs/errors.jsonl` with a class; retries stay bounded.
- Generated pages read disk and are never hand-edited; only humans edit generators.
