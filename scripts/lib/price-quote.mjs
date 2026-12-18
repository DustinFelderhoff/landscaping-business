// Deterministic pricing and gate checks. Agents never compute prices; this module does.
// Pure functions only: no I/O, no randomness, no clock.

const cents = (n) => Math.round(n * 100) / 100;

export function indexCatalog(catalog) {
  return new Map(catalog.items.map((i) => [i.id, i]));
}

/** Gate: every takeoff line references a catalog item and has a positive quantity. */
export function checkTakeoff(catalog, takeoff) {
  const byId = indexCatalog(catalog);
  const failures = [];
  for (const line of takeoff) {
    if (!byId.has(line.item)) failures.push(`${line.item}: not in catalog`);
    if (!(line.qty > 0)) failures.push(`${line.item}: quantity must be positive`);
  }
  return { pass: failures.length === 0, failures };
}

/** Lines whose tier is included by the chosen tier definition. */
export function linesForTier(takeoff, tiers, tierId) {
  const tier = tiers.find((t) => t.id === tierId);
  if (!tier) throw new Error(`unknown tier: ${tierId}`);
  return takeoff.filter((l) => tier.includes.includes(l.tier));
}

/**
 * Price a set of takeoff lines. `priceOverrides` maps item id -> unit cost (e.g. from sourcing).
 * Returns per-line detail and totals rounded to cents.
 */
export function priceLines(catalog, lines, priceOverrides = {}) {
  const check = checkTakeoff(catalog, lines);
  if (!check.pass) throw new Error(`takeoff gate failed: ${check.failures.join('; ')}`);
  const byId = indexCatalog(catalog);
  const { materials_pct, labor_pct, tax_pct } = catalog.markup;
  const rate = catalog.labor_rates[0].rate;

  const detail = lines.map((line) => {
    const item = byId.get(line.item);
    const unitCost = priceOverrides[line.item] ?? item.cost;
    const materials = cents(unitCost * line.qty * (1 + materials_pct / 100));
    const laborHours = cents(item.labor_hr_per_unit * line.qty);
    const labor = cents(laborHours * rate * (1 + labor_pct / 100));
    return {
      id: item.id, name: item.name, unit: item.unit, qty: line.qty, tier: line.tier,
      unitCost, materials, laborHours, labor, total: cents(materials + labor),
    };
  });

  const materials = cents(detail.reduce((s, d) => s + d.materials, 0));
  const labor = cents(detail.reduce((s, d) => s + d.labor, 0));
  const laborHours = cents(detail.reduce((s, d) => s + d.laborHours, 0));
  const tax = cents(materials * (tax_pct / 100));
  return { lines: detail, totals: { materials, labor, laborHours, tax, total: cents(materials + labor + tax) } };
}

export function priceTier(catalog, takeoff, tiers, tierId, priceOverrides = {}) {
  return priceLines(catalog, linesForTier(takeoff, tiers, tierId), priceOverrides);
}

/** Sourcing prices as an override map. */
export function sourcingOverrides(sourcing) {
  return Object.fromEntries(sourcing.map((s) => [s.item, s.price]));
}

/** Quote before and after current supplier prices for one tier. */
export function repriceDelta(catalog, takeoff, tiers, tierId, sourcing) {
  const before = priceTier(catalog, takeoff, tiers, tierId).totals.total;
  const after = priceTier(catalog, takeoff, tiers, tierId, sourcingOverrides(sourcing)).totals.total;
  return { before, after, delta: cents(after - before) };
}

/**
 * Gate: no phase starts before its materials arrive.
 * Materials are ordered on day 1 and arrive on day 1 + lead_days. Items not in sourcing need nothing.
 */
export function checkSchedule(plan, sourcing) {
  const lead = new Map(sourcing.map((s) => [s.item, s.lead_days]));
  const failures = [];
  const arrivals = [];
  for (const phase of plan.phases) {
    for (const item of phase.needs) {
      if (!lead.has(item)) continue;
      const arrives = 1 + lead.get(item);
      arrivals.push({ item, arrives, phase: phase.name });
      if (phase.day_start < arrives) {
        failures.push(`${phase.name} starts day ${phase.day_start} but ${item} arrives day ${arrives}`);
      }
    }
  }
  return { pass: failures.length === 0, failures, arrivals };
}
