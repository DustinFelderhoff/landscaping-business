---
name: pricing
description: Load when turning a takeoff into totals or writing 06-quote.md. Explains how scripts/lib/price-quote.mjs computes prices.
---

# Pricing

Prices are computed only by `scripts/lib/price-quote.mjs`. Agents copy its output and never do the arithmetic.

## What the script does
- Materials per line = unit cost × qty × (1 + materials markup %)
- Labor per line = labor hours per unit × qty × crew rate
- Tax = tax % × materials total
- Tiers: each tier includes every line from the tiers below it
- `repriceDelta()` shows how current supplier prices change the total
- An unknown catalog ID throws an error. Fix the takeoff, don't override it.

## Writing the quote
1. Run the script for each tier.
2. In `06-quote.md`, describe the scope in plain language and paste the totals exactly.
3. Carry every open `[CONFIRM]` item into a visible "To confirm" section.
4. Mark the file **DRAFT: owner approval required**.

## Checklist
- [ ] Totals match the script output to the cent
- [ ] Markup and tax come from `data/catalog/markup.json`, never typed in by hand
- [ ] DRAFT marker present
