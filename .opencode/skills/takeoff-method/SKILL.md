---
name: takeoff-method
description: Load when building a quantity takeoff (04-takeoff.csv) from intake notes or design schedules.
---

# Takeoff method

1. List every scope item from `01-intake.md` (or `03-design/*.csv` when present).
2. Map each one to a catalog ID in `data/catalog/`. If there's no match, write `[CONFIRM: add to catalog]` and stop pricing that line.
3. Quantities come from measurements in the job files only. With no measurement, write `[CONFIRM: measure <area>]`.
4. Units must match the catalog unit (sq ft, ton, ft, cu yd, ea).
5. Assign a tier to each line:
   - `good`: what the client asked for, done properly
   - `better`: the most valuable upgrade
   - `best`: finishing touches
6. Write `04-takeoff.csv` with the columns `item,qty,tier,note`.

## Common conversions (method, not prices)
- Area × depth ÷ 324 = cubic yards (depth in inches, area in sq ft)
- Base and aggregate volume → tons uses the supplier's stated density. If it's unknown, write `[CONFIRM]`.

## Checklist
- [ ] Every line has a catalog ID or a CONFIRM
- [ ] Every quantity cites a measurement
- [ ] No prices anywhere in the file
