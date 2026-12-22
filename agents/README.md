# Agents (portable definitions)

Each folder here is one agent. The files are plain JSON and Markdown so any runner can load them. OpenCode is today's runner; `scripts/adapt-harness.mjs` compiles these folders into OpenCode, Claude Code, and generic files under `harness/`.

```
agents/<agent-id>/
  spec.json         contract: who it is, what it reads and writes, how it is gated
  instructions.md   the agent prompt: role, procedure, rules, output format
```

Do not hand-edit `harness/`, `site/`, or `framework/artifacts.json` (generated or derived). Edit the agent folder, then run `node scripts/build-all.mjs`.

## Reading a `spec.json`

| Field | Meaning |
|---|---|
| `id`, `name`, `squad`, `summary` | Identity. Seven squads: intake, knowledge, design, render, estimate, platform, web. |
| `model_class` | `fast`, `medium`, `heavy`, or `different-from-writer` (reviewers). Never a vendor model name; each harness maps classes to models (`harness/model-map.example.json`). |
| `autonomy` | `owner-led` (owner supplies facts), `assisted` (agent proposes with sources, owner approves), `autonomous` (runs alone when its gate passes). Owner input always wins. |
| `consumes[]`, `produces[]` | Artifact ids from `framework/artifacts.json`. Every artifact has exactly one producer or is an external input. |
| `stages[]` | Only for agents that run several times in the pipeline (the lead designer). Keeps the artifact graph acyclic. |
| `procedure[]` | 2 to 6 atoms. Each should be independently checkable. |
| `gate[]` | Checks that decide whether the stage is done. `automated: true` means it is implemented in `scripts/lib/gates.mjs`. |
| `permissions` | `read` and `write` globs. Write scope covers only the agent's own artifacts. Deny everything else. |
| `owner_inputs[]` | What the owner can supply, and where it lands. |
| `build_recipe[]` | Steps to implement the agent in any harness. |
| `principles[]` | Which of the seven engine principles it demonstrates. |
| `example_artifact` | A real file in this repo that shows its output. |
| `conditional` | Present when the agent runs only if the job scope needs it. |

## How a gate works

`node scripts/gate.mjs <agent-id> --job demo-casper-001` runs the agent's automated checks against the files on disk and exits non-zero if any fail. `node scripts/gate.mjs --all --write` runs every agent and writes `logs/verdicts.jsonl` and `logs/evals/report.json`. A stage is done only when its artifact exists and its gate passes.

## Add an agent

1. Add any new artifact to `framework/artifacts.json` (id, path, format, scope, description). Leave `producer` and `consumers` to the generator or fill them to match the specs.
2. Create `agents/<id>/spec.json` and `instructions.md`; add the id and squad to `framework/roster-ids.json` and update the squad count in `framework/squads.json`.
3. Implement any new automated gate ids in `scripts/lib/gates.mjs`.
4. Run `node scripts/validate-framework.mjs`, then `node scripts/build-all.mjs`.

## Honest limits

The demo job is produced by `scripts/run-demo.mjs`, not by live model runs. The agent folders define how each stage would run; the demo shows the artifacts and gates that result.
