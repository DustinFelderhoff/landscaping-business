# Architecture

Describe the project as built, not as intended. Every claim must be checkable against a file.

Last full revision: <YYYY-MM-DD>

## 1. What this is

<One paragraph: the single job this project does, inputs, outputs.>

## 2. Inventory

| Area | Count | Notes |
|---|---:|---|
| Agents | | `.opencode/agents/*.md` |
| Skills | | `.opencode/skills/*/SKILL.md` |
| Scripts | | `scripts/` |
| Stages | | pipeline artifacts in `work/` |

## 3. Agents and permissions

| Agent | Model class | Write scope | Role |
|---|---|---|---|

## 4. Stages and artifacts

| Stage | Canonical artifact | Details | Gate |
|---|---|---|---|

A stage is complete only when its canonical artifact and every detail file exist on disk.

## 5. Data contracts

| File | Shape | Writer | Rule |
|---|---|---|---|

## 6. Scripts

| Script | Does | Model calls |
|---|---|---|

## 7. Known gaps

<What is unverified or missing, with an owner.>

## 8. Decisions worth remembering

1. <Decision — reason — file that shows it>
