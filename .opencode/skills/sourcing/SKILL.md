---
name: sourcing
description: Load when matching takeoff items to suppliers, checking current prices and lead times, or proposing substitutes.
---

# Sourcing

1. For each takeoff line, find suppliers in `data/catalog/suppliers.csv` that carry it.
2. Read the newest price sheet for that supplier. Record the unit price, lead days, and the sheet's file and date.
3. Pick the primary supplier by the earliest date that fits the schedule, then by price.
4. If the lead time is long or the item is out of stock, suggest a catalog substitute, labeled as a suggestion.
5. Assign a status:
   - `ok`: matches the catalog price
   - `price-changed`: differs from the catalog, so the quote needs re-pricing
   - `confirm`: no current sheet, or the supplier must verify

## Never
- Invent a price, lead time, or stock level
- Swap a substitute into the quote without owner approval

## Checklist
- [ ] Every line has a status
- [ ] Every price cites a sheet
- [ ] Price changes are flagged for `/quote`
