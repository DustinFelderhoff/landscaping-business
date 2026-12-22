import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkTakeoff, priceTier, priceLines, repriceDelta, checkSchedule,
} from './price-quote.mjs';

const catalog = {
  markup: { materials_pct: 25, labor_pct: 0, tax_pct: 10 },
  labor_rates: [{ id: 'LAB', rate: 100 }],
  items: [
    { id: 'A', name: 'Item A', unit: 'ea', cost: 10, labor_hr_per_unit: 1 },
    { id: 'B', name: 'Item B', unit: 'ea', cost: 4, labor_hr_per_unit: 0.5 },
  ],
};
const takeoff = [
  { item: 'A', qty: 2, tier: 'good' },
  { item: 'B', qty: 4, tier: 'better' },
];
const tiers = [
  { id: 'good', includes: ['good'] },
  { id: 'better', includes: ['good', 'better'] },
];

test('prices a tier with markup, labor, and tax on materials', () => {
  const { totals } = priceTier(catalog, takeoff, tiers, 'good');
  // materials 2*10*1.25 = 25; labor 2h*100 = 200; tax 2.5
  assert.deepEqual(totals, { materials: 25, labor: 200, laborHours: 2, tax: 2.5, total: 227.5 });
});

test('higher tiers include lower-tier lines', () => {
  const { lines, totals } = priceTier(catalog, takeoff, tiers, 'better');
  assert.equal(lines.length, 2);
  // materials 25 + 4*4*1.25=20 -> 45; labor 200 + 2h*100=200 -> 400; tax 4.5
  assert.equal(totals.total, 449.5);
});

test('unknown catalog id fails the takeoff gate and refuses to price', () => {
  const bad = [{ item: 'ZZZ', qty: 1, tier: 'good' }];
  assert.equal(checkTakeoff(catalog, bad).pass, false);
  assert.throws(() => priceLines(catalog, bad), /not in catalog/);
});

test('sourcing price change re-prices the quote', () => {
  const sourcing = [{ item: 'A', price: 12, lead_days: 1 }];
  const r = repriceDelta(catalog, takeoff, tiers, 'good', sourcing);
  // materials 2*12*1.25 = 30 (+5), tax +0.5
  assert.deepEqual(r, { before: 227.5, after: 233, delta: 5.5 });
});

test('schedule gate passes when materials arrive in time', () => {
  const plan = { phases: [{ name: 'Install', day_start: 4, needs: ['A', 'SVC'] }] };
  assert.equal(checkSchedule(plan, [{ item: 'A', lead_days: 3 }]).pass, true);
});

test('schedule gate fails when a phase starts before delivery', () => {
  const plan = { phases: [{ name: 'Install', day_start: 3, needs: ['A'] }] };
  const r = checkSchedule(plan, [{ item: 'A', lead_days: 3 }]);
  assert.equal(r.pass, false);
  assert.match(r.failures[0], /arrives day 4/);
});
