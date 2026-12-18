---
name: module-authoring
description: Load when adding a new capability (module) to the framework, e.g. maintenance contracts, invoicing, or irrigation design.
---

# Adding a module

A module is a new stage that plugs into the job folder. Existing modules are never rewritten.

## The five steps
1. **Register it.** Add an entry to `modules/registry.json` with `id, name, status, agent, model_class, command, reads, writes, gate, summary`.
2. **Write the agent.** Add `.opencode/agents/<agent>.md`. Permissions deny `edit "*"` first, then allow only its `writes`. Deny `subagent`. Keep the body short: reads, writes, gate, and the DONE/NEED MORE line.
3. **Write the skill.** Add `.opencode/skills/<id>/SKILL.md` with the method and a checklist, under 60 lines.
4. **Add the command.** Add `.opencode/commands/<name>.md` with frontmatter `description` and `agent`, and `$ARGUMENTS` as the job id.
5. **Add the gate.** Add a pure function to `scripts/lib/` with a `node:test` test that passes and one that fails.

## Then
- Rebuild the showcase: `node scripts/build-showcase.mjs`
- Run `scripts/verify-project.ps1`, which must PASS
- Add a row to `docs/ARCHITECTURE.md`

## Checklist
- [ ] Reads only files that earlier stages write (or `data/`)
- [ ] Writes only new files, never another module's
- [ ] Gate can fail deterministically
- [ ] Synthetic demo data only
