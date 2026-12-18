---
name: scheduling
description: Load when building or updating 08-project-plan.md, daily logs, or closeout for an approved job.
---

# Scheduling

## Preconditions
- `job.json` has `approvals.quote` (who and when). Without it, stop.
- `05-sourcing.md` exists, so lead times are known.

## Method
1. Split the approved scope into phases in install order: locate and prep → removal → excavation and base → hardscape → planting → mulch, cleanup, walkthrough.
2. For each phase, list the catalog IDs it needs.
3. Arrival day = 1 + lead days. A phase can't start before its latest material arrives.
4. Assign crews (hardscape vs. planting) and avoid double-booking a crew on the same day.
5. Run `checkSchedule()` and paste the pass/fail result into the plan.

## During the job
- One `09-log/<date>.md` per day: done, blocked, tomorrow, weather.
- New client requests become change orders that are quoted separately, never silent scope growth.

## Closeout
- Walkthrough, photos, care sheet, and actual vs. quoted labor hours (this feeds future estimates).
