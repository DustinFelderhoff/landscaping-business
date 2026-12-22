# Owner inbox

Drop real SilverScapes inputs here: supplier invoices, price sheets, crew wage and hour records, past quotes, markup policy, preferred suppliers, layout preferences, new colored-pencil references.

`owner-input-agent` reads this folder, records each item as a line in `knowledge/owner-decisions.jsonl` (id, date, scope, value, source), and every pricing and design agent reads those decisions. **Owner input always overrides an agent's proposal.** A conflict becomes a visible flag, never a silent overwrite.

Client and customer data is production data. Do not put real client records in demos, tests, or fixtures; this folder is for business inputs. Add anything sensitive to `.gitignore` before committing.
