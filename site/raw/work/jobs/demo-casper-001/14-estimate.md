# Estimate (REFERENCE, SYNTHETIC JOB demo-casper-001)

> Every number below is copied from `14-estimate.json`, produced by `scripts/lib/price-plan.mjs`. Material prices are **online reference prices**, not SilverScapes' costs. Labor, equipment, markup, contingency, and tax are **labeled assumptions** awaiting owner input. DRAFT: not reviewed or approved by the owner.

| Tier | Materials | Labor | Equipment | Fees + mobilization | Markup | Contingency | Tax | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Good | $9,316.34 | $8,037.91 | $784.84 | $1,112.19 | $4,328.45 | $1,886.38 | $535.69 | **$26,001.80** |
| Better | $13,711.23 | $9,561.03 | $1,068.63 | $1,257.56 | $5,563.33 | $2,492.94 | $788.40 | **$34,443.12** |
| Best | $18,687.10 | $10,450.12 | $1,068.63 | $1,427.56 | $6,620.90 | $3,060.34 | $1,074.51 | **$42,389.16** |

Published SilverScapes bands for comparison (sanity only): small $1,500-$10,000; medium $10,000-$60,000; large $60,000+. Band check: Good: medium; Better: medium; Best: medium.

## Optional alternates (not included in any tier)

- **Remove the old east concrete pad and plant the area** (`ex-slab-2`): **+$298.12** adder on any tier (marginal: no base mobilization or haul). Priced as lines tagged `undefined`, excluded from tier totals.

Existing elements default to KEEP. Required removals (back-door pad replaced by the new patio; dead tree, hazard) are inside every tier. Demolition production rates, concrete bulking, and break-out waste are assumed (knowledge/demolition.json, status assumed). Slab thickness and reinforcement are unknown [CONFIRM: thickness]; removal carries an explicit thickness assumption.

## What is in each tier

- **Good:** Patio, lawn, east and west planting beds, rotor and drip irrigation.
- **Better:** Adds the stepping path, slope planting beds, boulder terrace, and path lighting.
- **Best:** Adds the pergola, fire pit, tree uplighting, and extra color drifts.

## Assumptions to replace with owner inputs

- Markup 15% materials / 35% labor / 15% equipment (assumed).
- Blended labor rate $27.23/h from a public wage anchor plus assumed burden.
- Production rates (crew-hours per unit) are assumed.
- Sales tax 5% on materials (sources disagree: 6% possible). [CONFIRM]
- Contingency 8% (medium risk class).
- Items needing a quote (not priced): none in this scope.
