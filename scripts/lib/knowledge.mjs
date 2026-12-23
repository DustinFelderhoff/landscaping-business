// Loads knowledge/*.csv|json from disk into the shape price-plan.mjs expects. The only I/O in the pricing path.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildKB } from './price-plan.mjs';

export function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  const [head, ...body] = rows; return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
export const readJSON = (root, p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
export const readCSV = (root, p) => parseCsv(readFileSync(join(root, p), 'utf8'));

export function loadKB(root) {
  return buildKB({
    materials: readCSV(root, 'knowledge/materials.csv'), plants: readCSV(root, 'knowledge/plants.csv'),
    costs: readJSON(root, 'knowledge/material-costs.json'), waste: readJSON(root, 'knowledge/waste-factors.json'),
    labor: readJSON(root, 'knowledge/labor-rates.json'), production: readJSON(root, 'knowledge/labor-production.json'),
    equipment: readJSON(root, 'knowledge/equipment.json'), basePrep: readJSON(root, 'knowledge/base-prep.json'),
    disposal: readJSON(root, 'knowledge/disposal.json'), mobilization: readJSON(root, 'knowledge/mobilization.json'),
    markup: readJSON(root, 'knowledge/markup.json'), contingency: readJSON(root, 'knowledge/contingency.json'), tax: readJSON(root, 'knowledge/tax.json'),
    capabilities: readJSON(root, 'knowledge/capabilities.json'), demolition: readJSON(root, 'knowledge/demolition.json'),
  });
}
