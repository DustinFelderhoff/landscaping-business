// Builds the static showcase site from disk. Output is generated; never hand-edit showcase/site/.
// Usage: node scripts/build-showcase.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkTakeoff, priceTier, repriceDelta, checkSchedule, indexCatalog,
} from './lib/price-quote.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const registry = JSON.parse(readFileSync(join(root, 'modules/registry.json'), 'utf8'));
const demo = JSON.parse(readFileSync(join(root, 'showcase/demo/demo-job.json'), 'utf8'));
const outDir = join(root, 'showcase/site');

// ---------- helpers ----------
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const list = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const code = (s) => `<code>${esc(s)}</code>`;
const mod = (id) => registry.modules.find((m) => m.id === id);
const catalogById = indexCatalog(demo.catalog);
const itemName = (id) => catalogById.get(id)?.name ?? id;

const NAV = [
  ['index.html', 'Overview'],
  ['quoting.html', 'Quoting'],
  ['sourcing.html', 'Sourcing'],
  ['project-management.html', 'Project Mgmt'],
  ['design.html', 'Design'],
  ['framework.html', 'How it’s built'],
];

const CSS = `
:root{--forest:#1f3d2b;--green:#2f5d3a;--sage:#8fae8b;--sage-l:#e6eee3;--stone:#6b6a63;--sand:#f6f1e7;--sand-d:#eadfc8;--clay:#b5653b;--ink:#1d221e;--ok:#2f7d4a;--warn:#b7791f;--bad:#b23b3b;--card:#fff;--r:14px;--sh:0 1px 2px rgba(0,0,0,.05),0 6px 20px rgba(31,61,43,.08)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:var(--sand)}
a{color:var(--green)}
header.top{background:var(--forest);color:#fff;position:sticky;top:0;z-index:10}
header.top .in{max-width:1120px;margin:0 auto;padding:.7rem 1.25rem;display:flex;gap:1rem;align-items:center;flex-wrap:wrap}
.brand{font-weight:700;letter-spacing:.2px;display:flex;align-items:center;gap:.5rem;color:#fff;text-decoration:none}
.brand .leaf{width:26px;height:26px;border-radius:50% 0 50% 0;background:linear-gradient(135deg,var(--sage),#cfe0c6);display:inline-block}
nav{display:flex;gap:.25rem;flex-wrap:wrap;margin-left:auto}
nav a{color:#dfe9dc;text-decoration:none;padding:.35rem .7rem;border-radius:999px;font-size:.92rem}
nav a:hover{background:rgba(255,255,255,.1)}nav a.on{background:var(--sand);color:var(--forest);font-weight:600}
main{max-width:1120px;margin:0 auto;padding:2rem 1.25rem 3rem}
.hero{background:linear-gradient(135deg,var(--forest),var(--green) 60%,#4f7d4f);color:#fff;border-radius:22px;padding:2.6rem 2.2rem;box-shadow:var(--sh);position:relative;overflow:hidden}
.hero:after{content:"";position:absolute;right:-60px;top:-60px;width:260px;height:260px;border-radius:50% 0 50% 0;background:rgba(255,255,255,.07)}
.hero h1{margin:.2rem 0 .6rem;font-size:clamp(1.7rem,3.6vw,2.6rem);line-height:1.15}
.hero p{max-width:720px;color:#e3ecdf;margin:0;font-size:1.08rem}
.eyebrow{text-transform:uppercase;letter-spacing:.12em;font-size:.75rem;font-weight:700;color:var(--sage)}
.hero .eyebrow{color:#cfe0c6}
h2{font-size:1.45rem;margin:2.6rem 0 .4rem;color:var(--forest)}
h2+p.lead{margin-top:0;color:var(--stone);max-width:760px}
h3{margin:.2rem 0 .4rem;color:var(--forest);font-size:1.08rem}
.grid{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.grid.two{grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}
.card{background:var(--card);border-radius:var(--r);padding:1.2rem 1.3rem;box-shadow:var(--sh);border:1px solid rgba(31,61,43,.06)}
.card p{margin:.3rem 0;color:#3a403b}.card ul{margin:.4rem 0 0;padding-left:1.1rem}
a.card{text-decoration:none;color:inherit;transition:transform .15s,box-shadow .15s;display:block}
a.card:hover{transform:translateY(-2px);box-shadow:0 10px 28px rgba(31,61,43,.14)}
.path{font:600 .8rem ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--clay)}
code{font:.86em ui-monospace,SFMono-Regular,Consolas,monospace;background:var(--sage-l);padding:.1em .35em;border-radius:6px;color:var(--forest)}
.badge{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:.2rem .55rem;border-radius:999px;vertical-align:middle}
.b-focus{background:#dcebd6;color:var(--forest)}.b-core{background:#e5e4df;color:#4a4943}.b-track{background:#f4e3d4;color:#8a4a26}
.b-ok{background:#dff0e4;color:var(--ok)}.b-warn{background:#fbecd2;color:#8a5a12}.b-confirm{background:#f1e2f3;color:#7a3c84}.b-bad{background:#f6dcdc;color:var(--bad)}
.pipe{display:flex;align-items:stretch;gap:0;overflow-x:auto;padding:1.2rem .2rem 1.4rem}
.stage{flex:1 0 150px;display:flex;flex-direction:column;align-items:center;text-align:center;position:relative}
.stage .node{background:var(--card);border:2px solid var(--green);border-radius:16px;padding:.9rem .7rem;width:100%;max-width:170px;box-shadow:var(--sh);min-height:112px}
.stage .node .n{font-size:.7rem;color:var(--stone);font-weight:700;letter-spacing:.1em}
.stage .node strong{display:block;color:var(--forest);font-size:1rem;margin:.15rem 0}
.stage .node small{color:var(--stone);display:block;line-height:1.3}
.stage.track .node{border-style:dashed;border-color:var(--clay);background:#fffaf4}
.stage.focus .node{background:linear-gradient(180deg,#fff,#f1f7ee)}
.stage .gate{margin-top:.6rem;font-size:.72rem;font-weight:700;color:var(--green);background:var(--sage-l);border-radius:999px;padding:.15rem .6rem}
.arrow{flex:0 0 34px;display:flex;align-items:center;justify-content:center;color:var(--sage);font-size:1.6rem;padding-bottom:34px}
table{width:100%;border-collapse:collapse;background:var(--card);border-radius:var(--r);overflow:hidden;box-shadow:var(--sh);font-size:.93rem}
th,td{padding:.6rem .8rem;text-align:left;border-bottom:1px solid #eee8db;vertical-align:top}
th{background:var(--sage-l);color:var(--forest);font-size:.78rem;text-transform:uppercase;letter-spacing:.06em}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
tr:last-child td{border-bottom:0}tfoot td{font-weight:700;background:#fbf8f1}
.tablewrap{overflow-x:auto;border-radius:var(--r)}
.callout{display:flex;gap:1rem;align-items:flex-start;background:#fff;border-left:5px solid var(--clay);border-radius:12px;padding:1rem 1.2rem;box-shadow:var(--sh);margin:1.2rem 0}
.callout .ic{font-size:1.5rem;line-height:1}
.callout.green{border-left-color:var(--green)}
.tier{position:relative}.tier .price{font-size:2rem;font-weight:800;color:var(--forest);font-variant-numeric:tabular-nums;margin:.3rem 0}
.tier.pick{border:2px solid var(--green)}.tier.pick:before{content:"Client chose";position:absolute;top:-11px;right:14px;background:var(--green);color:#fff;font-size:.7rem;font-weight:700;padding:.15rem .6rem;border-radius:999px;text-transform:uppercase;letter-spacing:.05em}
.tier .meta{font-size:.85rem;color:var(--stone)}
.check{list-style:none;padding:0;margin:.4rem 0}.check li{padding:.35rem 0 .35rem 1.8rem;position:relative}
.check li:before{content:"✓";position:absolute;left:0;top:.3rem;width:1.3rem;height:1.3rem;border-radius:50%;background:var(--ok);color:#fff;font-size:.8rem;display:flex;align-items:center;justify-content:center;font-weight:700}
.check li.no:before{content:"!";background:var(--bad)}.check li.flag:before{content:"?";background:var(--warn)}
.doc{background:#fffdf8;border:1px solid var(--sand-d);border-radius:12px;padding:1.4rem 1.6rem;box-shadow:var(--sh);font-size:.95rem}
.doc h4{margin:0 0 .3rem;color:var(--forest)}.doc .confirm{background:#f1e2f3;color:#7a3c84;padding:.05rem .35rem;border-radius:5px;font-weight:600}
.split{display:grid;gap:1rem;grid-template-columns:1fr 1fr}@media(max-width:760px){.split{grid-template-columns:1fr}}
.who h3{display:flex;align-items:center;gap:.5rem}
.gantt{background:var(--card);border-radius:var(--r);box-shadow:var(--sh);padding:1rem;overflow-x:auto}
.g{display:grid;gap:4px 0;align-items:center;min-width:760px}
.g .lab{font-size:.85rem;padding-right:.8rem;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g .day{font-size:.7rem;color:var(--stone);text-align:center;border-left:1px dashed #e6dfcf}
.g .bar{height:30px;border-radius:8px;color:#fff;font-size:.75rem;font-weight:600;display:flex;align-items:center;padding:0 .5rem;white-space:nowrap;overflow:hidden}
.g .bar.A{background:linear-gradient(90deg,var(--green),#467a4f)}.g .bar.B{background:linear-gradient(90deg,var(--clay),#c98257)}
.g .mk{justify-self:center;font-size:.7rem;background:var(--sand-d);color:#5b4b2c;border-radius:6px;padding:.1rem .35rem;white-space:nowrap}
.legend{display:flex;gap:1rem;flex-wrap:wrap;font-size:.82rem;color:var(--stone);margin-top:.6rem}
.legend span:before{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:.35rem;vertical-align:-1px;background:var(--c)}
.banner{background:#fbecd2;color:#6e4a10;border-radius:12px;padding:.8rem 1.1rem;font-weight:600;margin:1rem 0;border:1px solid #f0d49c}
.tree{background:#13261b;color:#d8e6d3;border-radius:var(--r);padding:1.2rem 1.4rem;font:.86rem/1.7 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-x:auto;box-shadow:var(--sh);white-space:pre}
.tree .c{color:#8fae8b}.tree .d{color:#f0c987}
.steps{counter-reset:s;list-style:none;padding:0;display:grid;gap:.8rem}
.steps li{counter-increment:s;background:var(--card);border-radius:12px;padding:.9rem 1rem .9rem 3.4rem;position:relative;box-shadow:var(--sh)}
.steps li:before{content:counter(s);position:absolute;left:1rem;top:.85rem;width:1.8rem;height:1.8rem;border-radius:50%;background:var(--forest);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center}
.kv{display:grid;grid-template-columns:auto 1fr;gap:.25rem 1rem;font-size:.93rem}.kv dt{color:var(--stone)}.kv dd{margin:0}
.delta{font-size:1.6rem;font-weight:800;font-variant-numeric:tabular-nums}
footer{max-width:1120px;margin:0 auto;padding:1.5rem 1.25rem 2.5rem;color:var(--stone);font-size:.85rem;border-top:1px solid var(--sand-d)}
@media print{header.top{position:static}nav{display:none}body{background:#fff}.card,.doc,table,.gantt{box-shadow:none;border:1px solid #ddd}a.card:hover{transform:none}}
`;

function page(file, title, body) {
  const nav = NAV.map(([href, label]) => `<a href="${href}"${href === file ? ' class="on"' : ''}>${esc(label)}</a>`).join('');
  return `<!doctype html>
<!-- GENERATED by scripts/build-showcase.mjs — do not hand-edit -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${esc(registry.business.name)}</title>
<style>${CSS}</style>
</head>
<body>
<header class="top"><div class="in"><a class="brand" href="index.html"><span class="leaf"></span>${esc(registry.business.name)}</a><nav>${nav}</nav></div></header>
<main>
${body}
</main>
<footer>Synthetic demo data — fictional business, clients, suppliers, and prices. Generated from <code>modules/registry.json</code> and <code>showcase/demo/demo-job.json</code>.</footer>
</body>
</html>
`;
}

const badgeFor = (status) => ({
  focus: '<span class="badge b-focus">Focus module</span>',
  core: '<span class="badge b-core">Core</span>',
  'separate-track': '<span class="badge b-track">Separate track</span>',
}[status] ?? '');

const statusBadge = (s) => ({
  ok: '<span class="badge b-ok">OK</span>',
  'price-changed': '<span class="badge b-warn">Price changed</span>',
  confirm: '<span class="badge b-confirm">Confirm</span>',
}[s] ?? esc(s));

const moduleHref = { quoting: 'quoting.html', sourcing: 'sourcing.html', 'project-management': 'project-management.html', design: 'design.html' };

// ---------- computed demo facts ----------
const { catalog, takeoff, tiers, sourcing, plan, job } = demo;
const takeoffGate = checkTakeoff(catalog, takeoff);
const priced = Object.fromEntries(tiers.map((t) => [t.id, priceTier(catalog, takeoff, tiers, t.id)]));
const chosen = plan.approved_tier;
const reprice = repriceDelta(catalog, takeoff, tiers, chosen, sourcing);
const schedule = checkSchedule(plan, sourcing);
const chosenName = tiers.find((t) => t.id === chosen).name;

// ---------- pages ----------
function indexPage() {
  const flow = ['intake', 'design', 'quoting', 'sourcing', 'project-management'].map(mod);
  const pipe = flow.map((m, i) => {
    const cls = m.status === 'separate-track' ? 'track' : m.status === 'focus' ? 'focus' : '';
    return `${i ? '<div class="arrow">→</div>' : ''}<div class="stage ${cls}"><div class="node"><span class="n">STEP ${i + 1}</span><strong>${esc(m.name)}</strong><small>${esc(m.writes[m.writes.length - 1].split('/').pop())}</small></div><span class="gate">✓ Review gate</span></div>`;
  }).join('');

  const layers = registry.layers.map((l, i) => `<div class="card"><span class="eyebrow">Layer ${i + 1}</span><h3>${esc(l.name)}</h3><div class="path">${esc(l.path)}</div><p>${esc(l.holds)}</p><p><strong>Owned by:</strong> ${esc(l.owner)}</p></div>`).join('');
  const principles = registry.principles.map((p) => `<div class="card"><h3>${esc(p.title)}</h3><p>${esc(p.body)}</p></div>`).join('');
  const mods = registry.modules.filter((m) => moduleHref[m.id]).map((m) => `<a class="card" href="${moduleHref[m.id]}">${badgeFor(m.status)}<h3 style="margin-top:.5rem">${esc(m.name)}</h3><p>${esc(m.summary)}</p><p class="path">${esc(m.command)} → ${esc(m.agent)} agent</p></a>`).join('');

  return page('index.html', 'Overview', `
<section class="hero"><span class="eyebrow">AI operations framework · ${esc(registry.business.segment)}</span>
<h1>How an AI-run landscaping business is wired</h1>
<p>Each job is one folder. Specialist AI agents fill it in step by step: intake, quote, sourcing, schedule. Checks between steps catch mistakes before a client sees anything. The owner approves every client-facing document.</p></section>

<h2>The pipeline</h2>
<p class="lead">Every job moves left to right. Each step leaves a file in the job folder. An independent reviewer checks that file before the next step starts.</p>
<div class="card"><div class="pipe">${pipe}</div>
<div class="legend"><span style="--c:var(--green)">Focus module</span><span style="--c:var(--clay)">Separate track (dashed)</span><span style="--c:var(--sage)">Review gate between every step</span></div></div>

<h2>Three layers</h2>
<p class="lead">The business owns its data. The AI works on job files. The engine (agents, checks, math) is versioned and improved over time.</p>
<div class="grid">${layers}</div>

<h2>Principles that keep it trustworthy</h2>
<div class="grid">${principles}</div>

<h2>Explore the modules</h2>
<p class="lead">Follow one synthetic job, <strong>${esc(job.type)}</strong>, through each tool.</p>
<div class="grid">${mods}</div>`);
}

function quotingPage() {
  const m = mod('quoting');
  const rows = priced.best.lines.map((l) => `<tr><td>${code(l.id)}</td><td>${esc(l.name)}</td><td><span class="badge b-core">${esc(l.tier)}</span></td><td class="num">${esc(l.qty)} ${esc(l.unit)}</td><td class="num">${money(l.materials)}</td><td class="num">${esc(l.laborHours)} h</td><td class="num">${money(l.labor)}</td><td class="num">${money(l.total)}</td></tr>`).join('');
  const t = priced.best.totals;
  const tierCards = tiers.map((tier) => {
    const p = priced[tier.id].totals;
    return `<div class="card tier${tier.id === chosen ? ' pick' : ''}"><span class="eyebrow">${esc(tier.name)}</span><div class="price">${money(p.total)}</div><p>${esc(tier.pitch)}</p><p class="meta">Materials ${money(p.materials)} · Labor ${money(p.labor)} (${esc(p.laborHours)} h) · Tax ${money(p.tax)}</p></div>`;
  }).join('');
  const c = priced[chosen];
  const gateItems = [
    [takeoffGate.pass, `Every takeoff line references a catalog ID (${takeoff.length}/${takeoff.length} found)`],
    [true, 'All totals produced by scripts/lib/price-quote.mjs, not by the AI'],
    [true, `Markup (${catalog.markup.materials_pct}% materials) and tax (${catalog.markup.tax_pct}% on materials) come from the catalog`],
    ['flag', `${job.confirm.length} open [CONFIRM] items carried into the quote for the owner`],
    ['flag', 'Owner approval required before the quote is sent'],
  ].map(([ok, txt]) => `<li class="${ok === 'flag' ? 'flag' : ok ? '' : 'no'}">${esc(txt)}</li>`).join('');

  return page('quoting.html', 'Quoting', `
<section class="hero"><span class="eyebrow">Focus module · ${esc(m.command)} · ${esc(m.agent)} agent</span>
<h1>Quoting: from phone call to priced options</h1>
<p>${esc(m.summary)} The AI does the reading and writing. A script does every calculation.</p></section>

<h2>1 · Intake becomes a job record</h2>
<p class="lead">The intake agent turns call notes into a structured file. Anything it can’t verify is flagged, not guessed.</p>
<div class="split">
<div class="card"><h3>${esc(job.id)} · ${esc(job.type)}</h3><dl class="kv"><dt>Client</dt><dd>${esc(job.client)}</dd><dt>Site</dt><dd>${esc(job.site)}</dd><dt>Source</dt><dd>${esc(job.source)}</dd></dl></div>
<div class="card"><h3>Requested</h3>${list(job.requested)}<h3 style="margin-top:.8rem">Flagged to confirm</h3><ul>${job.confirm.map((x) => `<li><span class="badge b-confirm">Confirm</span> ${esc(x)}</li>`).join('')}</ul></div>
</div>

<h2>2 · The estimator writes a takeoff</h2>
<p class="lead">Quantities only, each tied to a catalog ID. The estimator agent never types a price. <span class="path">work/jobs/${esc(job.id)}/04-takeoff.csv</span></p>
<div class="tablewrap"><table><thead><tr><th>Catalog ID</th><th>Item</th><th>Tier</th><th class="num">Qty</th><th class="num">Materials</th><th class="num">Labor hrs</th><th class="num">Labor</th><th class="num">Line total</th></tr></thead>
<tbody>${rows}</tbody><tfoot><tr><td colspan="4">All tiers (before tax)</td><td class="num">${money(t.materials)}</td><td class="num">${esc(t.laborHours)} h</td><td class="num">${money(t.labor)}</td><td class="num">${money(t.materials + t.labor)}</td></tr></tfoot></table></div>

<div class="callout"><div class="ic">🧮</div><div><strong>The script does the math.</strong> <code>scripts/lib/price-quote.mjs</code> applies the catalog’s unit costs, the ${money(catalog.labor_rates[0].rate)}/hr crew rate, ${catalog.markup.materials_pct}% materials markup and ${catalog.markup.tax_pct}% tax. Same inputs, same quote, every time. If an item isn’t in the catalog, the script won’t price it.</div></div>

<h2>3 · Good / Better / Best</h2>
<p class="lead">Each tier adds to the one below it. The client picks a tier. Nobody rebuilds the quote by hand.</p>
<div class="grid">${tierCards}</div>

<h2>4 · The client-facing quote</h2>
<p class="lead">The quote writer turns the priced lines into plain language. Open questions stay visible until the owner resolves them.</p>
<div class="doc"><h4>Proposal: ${esc(job.type)} · ${esc(chosenName)} option</h4>
<p>Prepared for ${esc(job.client)}, ${esc(job.site)}</p>
<p>We’ll remove the existing worn shrubs and lay a new tumbled-paver walkway on a compacted gravel base, finished with steel edging. Along the foundation we’ll plant an evergreen boxwood hedge and top-dress all beds with hardwood mulch.</p>
<p><strong>Investment:</strong> ${money(c.totals.total)} (materials ${money(c.totals.materials)}, labor ${money(c.totals.labor)}, tax ${money(c.totals.tax)}).</p>
<p><strong>Site access:</strong> <span class="confirm">[CONFIRM: gate width for skid steer access]</span></p>
<p style="color:var(--stone);font-size:.85rem;margin-bottom:0">Draft. Owner approval is required before this is sent.</p></div>

<h2>5 · The gate before it moves on</h2>
<div class="card"><ul class="check">${gateItems}</ul></div>`);
}

function sourcingPage() {
  const m = mod('sourcing');
  const rows = sourcing.map((s) => {
    const base = catalogById.get(s.item).cost;
    const changed = s.price !== base;
    return `<tr><td>${code(s.item)}</td><td>${esc(itemName(s.item))}</td><td>${esc(s.supplier)}</td><td class="num">${money(s.price)}${changed ? `<br><small style="color:var(--stone)">was ${money(base)}</small>` : ''}</td><td class="num">${esc(s.lead_days)} days</td><td>${esc(s.substitute ?? '—')}</td><td>${statusBadge(s.status)}</td></tr>`;
  }).join('');
  const sign = reprice.delta >= 0 ? '+' : '−';
  const counts = sourcing.reduce((a, s) => ((a[s.status] = (a[s.status] || 0) + 1), a), {});

  return page('sourcing.html', 'Sourcing', `
<section class="hero"><span class="eyebrow">Focus module · ${esc(m.command)} · ${esc(m.agent)} agent</span>
<h1>Sourcing: where it comes from, what it costs today</h1>
<p>${esc(m.summary)}</p></section>

<h2>Supplier sheet for ${esc(job.id)}</h2>
<p class="lead">The sourcing agent checks each takeoff item against the business’s supplier list and current price sheets. <span class="path">work/jobs/${esc(job.id)}/05-sourcing.md</span></p>
<div class="grid" style="margin-bottom:1rem">
<div class="card"><span class="eyebrow">Ready</span><div class="delta" style="color:var(--ok)">${counts.ok || 0}</div><p>items sourced at catalog price</p></div>
<div class="card"><span class="eyebrow">Price changed</span><div class="delta" style="color:var(--warn)">${counts['price-changed'] || 0}</div><p>items re-price the quote</p></div>
<div class="card"><span class="eyebrow">Needs confirmation</span><div class="delta" style="color:#7a3c84">${counts.confirm || 0}</div><p>items the owner verifies with the supplier</p></div>
</div>
<div class="tablewrap"><table><thead><tr><th>ID</th><th>Item</th><th>Supplier</th><th class="num">Unit price</th><th class="num">Lead time</th><th>Substitute</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>

<h2>Price changes flow back into the quote</h2>
<p class="lead">When a supplier price moves, the pricing script re-runs. No one edits numbers by hand.</p>
<div class="grid">
<div class="card"><span class="eyebrow">${esc(chosenName)} quote · catalog prices</span><div class="delta">${money(reprice.before)}</div></div>
<div class="card"><span class="eyebrow">${esc(chosenName)} quote · today’s supplier prices</span><div class="delta">${money(reprice.after)}</div></div>
<div class="card"><span class="eyebrow">Difference</span><div class="delta" style="color:var(--warn)">${sign}${money(Math.abs(reprice.delta))}</div><p>Shown to the owner to decide: absorb it or update the quote.</p></div>
</div>

<h2>Who does what</h2>
<div class="split who">
<div class="card"><h3>🤖 The agent</h3><ul><li>Matches each item to a supplier</li><li>Pulls current price and lead time from supplier sheets</li><li>Suggests substitutes when items are slow or out</li><li>Flags anything it can’t verify. It never invents a price.</li></ul></div>
<div class="card"><h3>🧑‍🌾 The owner</h3><ul><li>Approves substitutes before they go to the client</li><li>Decides whether to absorb or pass on price changes</li><li>Confirms flagged items with the supplier</li><li>Keeps the supplier list current in <code>data/catalog/suppliers.csv</code></li></ul></div>
</div>`);
}

function pmPage() {
  const m = mod('project-management');
  const lastDay = Math.max(...plan.phases.map((p) => p.day_start + p.days - 1), ...schedule.arrivals.map((a) => a.arrives));
  const cols = `minmax(180px,220px) repeat(${lastDay},minmax(36px,1fr))`;
  let cells = '<div></div>' + Array.from({ length: lastDay }, (_, i) => `<div class="day">D${i + 1}</div>`).join('');
  for (const p of plan.phases) {
    const crew = p.crew.endsWith('B') ? 'B' : 'A';
    cells += `<div class="lab" style="grid-column:1">${esc(p.name)}</div><div class="bar ${crew}" style="grid-column:${p.day_start + 1} / span ${p.days}">${esc(p.crew)}</div>`;
  }
  cells += `<div class="lab" style="grid-column:1;color:var(--stone)">Deliveries</div>`;
  const byDay = {};
  for (const a of schedule.arrivals) (byDay[a.arrives] ||= []).push(a.item);
  for (const [day, items] of Object.entries(byDay).sort((a, b) => a[0] - b[0])) {
    cells += `<div class="mk" style="grid-column:${Number(day) + 1}" title="${esc(items.map(itemName).join(', '))}">📦 ${items.length}</div>`;
  }
  const arrivals = schedule.arrivals.map((a) => `<li class="${schedule.failures.some((f) => f.includes(a.item)) ? 'no' : ''}">${esc(itemName(a.item))} arrives day ${a.arrives}, used in “${esc(a.phase)}”</li>`).join('');

  return page('project-management.html', 'Project Management', `
<section class="hero"><span class="eyebrow">Focus module · ${esc(m.command)} · ${esc(m.agent)} agent</span>
<h1>Project management: approved quote to finished yard</h1>
<p>${esc(m.summary)}</p></section>

<div class="banner">⚠ ${esc(plan.approval)}. The project-manager agent won’t schedule a job until the owner’s approval is on file.</div>

<h2>Schedule for ${esc(job.id)} · ${esc(chosenName)} option</h2>
<p class="lead">Phases come from the approved quote. Delivery dates come from sourcing lead times. <span class="path">work/jobs/${esc(job.id)}/08-project-plan.md</span></p>
<div class="gantt"><div class="g" style="grid-template-columns:${cols}">${cells}</div>
<div class="legend"><span style="--c:var(--green)">Crew A, hardscape</span><span style="--c:var(--clay)">Crew B, planting</span><span style="--c:var(--sand-d)">📦 Material delivery</span></div></div>

<h2>Gate: nothing starts before its materials arrive</h2>
<div class="card"><p><strong>${schedule.pass ? '<span class="badge b-ok">Pass</span>' : '<span class="badge b-bad">Fail</span>'}</strong> checked by <code>checkSchedule()</code> in <code>scripts/lib/price-quote.mjs</code></p><ul class="check">${arrivals}</ul>${schedule.failures.length ? list(schedule.failures) : ''}</div>

<h2>During and after the job</h2>
<div class="split">
<div class="doc"><h4>Daily log · Day 6</h4><span class="path">09-log/day-06.md</span>
<p><strong>Crew A</strong> set 110 of 180 sq ft of pavers. Edging delivered. <span class="confirm">[CONFIRM: client asked about extending the walk to the driveway; this is a change order, so quote it separately]</span></p>
<p><strong>Tomorrow:</strong> finish pavers and install edging. Weather: clear.</p></div>
<div class="doc"><h4>Closeout</h4><span class="path">10-closeout.md</span>
<ul><li>Walkthrough completed with the client</li><li>Before/after photos filed to the job folder</li><li>Plant care sheet handed off</li><li>Actual vs. quoted labor hours recorded, which makes the next estimate more accurate</li></ul></div>
</div>`);
}

function designPage() {
  const m = mod('design');
  return page('design.html', 'Design', `
<section class="hero" style="background:linear-gradient(135deg,#7a4a2c,var(--clay))"><span class="eyebrow">Separate focus track · ${esc(m.command)} · ${esc(m.agent)} agent</span>
<h1>Design</h1>
<p>${esc(m.summary)}</p></section>

<h2>What it will produce</h2>
<div class="grid">${m.writes.map((w) => `<div class="card"><div class="path">${esc(w)}</div><p>${w.includes('plant') ? 'Every plant, size, and count, chosen from the catalog for the site’s sun, soil, and zone.' : 'Pavers, walls, edging, and base materials, with measured quantities.'}</p></div>`).join('')}</div>

<h2>How it plugs in</h2>
<div class="callout green"><div class="ic">🔌</div><div>Design writes schedules. Quoting reads schedules. Because the boundary between them is a file, the design track can be built and improved on its own without touching quoting, sourcing, or scheduling.</div></div>
<div class="card"><h3>Gate</h3><p>${esc(m.gate)}</p><h3 style="margin-top:.8rem">Reads</h3>${list(m.reads)}</div>`);
}

function frameworkPage() {
  const tree = `<span class="d">landscaping-business/</span>
├── AGENTS.md                 <span class="c"># always-on rules for every agent</span>
├── STATE.md                  <span class="c"># dashboard of where work stands</span>
├── <span class="d">modules/</span>registry.json     <span class="c"># the list of capabilities, one entry per module</span>
├── <span class="d">data/catalog/</span>             <span class="c"># the business's single source of truth</span>
│   ├── services.csv  materials.csv  plants.csv
│   ├── suppliers.csv  labor-rates.csv  markup.json
│   └── <span class="d">templates/</span>            <span class="c"># quote, proposal, closeout wording</span>
├── <span class="d">work/jobs/J-1042/</span>         <span class="c"># one folder per job</span>
│   ├── job.json  01-intake.md  04-takeoff.csv
│   ├── 05-sourcing.md  06-quote.md  08-project-plan.md
│   └── <span class="d">09-log/</span>  10-closeout.md
├── <span class="d">.opencode/</span>
│   ├── <span class="d">agents/</span>                <span class="c"># intake, estimator, sourcer, project-manager, reviewer…</span>
│   ├── <span class="d">skills/</span>                <span class="c"># takeoff-method, pricing, sourcing, scheduling…</span>
│   └── <span class="d">commands/</span>              <span class="c"># /new-job  /quote  /source  /plan-job  /review</span>
└── <span class="d">scripts/</span>
    ├── lib/price-quote.mjs   <span class="c"># deterministic pricing and gate checks</span>
    └── build-showcase.mjs    <span class="c"># generates these pages</span>`;

  const rows = registry.modules.map((m) => `<tr><td><strong>${esc(m.name)}</strong><br>${badgeFor(m.status)}</td><td>${code(m.agent)}<br><small>${esc(m.model_class)}</small></td><td>${code(m.command)}</td><td>${list(m.reads)}</td><td>${list(m.writes)}</td><td>${esc(m.gate)}</td></tr>`).join('');
  const roadmap = registry.roadmap.map((r) => `<div class="card"><span class="badge b-core">Next</span><h3 style="margin-top:.5rem">${esc(r.name)}</h3><p>${esc(r.body)}</p></div>`).join('');

  return page('framework.html', 'How it’s built', `
<section class="hero"><span class="eyebrow">Under the hood</span>
<h1>How it’s built, and how it grows</h1>
<p>Plain files and folders, versioned in git. Each agent is a short text file. It says what the agent may read and write, which model runs it, and what “done” means.</p></section>

<h2>Project layout</h2>
<div class="tree">${tree}</div>

<h2>Module registry</h2>
<p class="lead">Generated from <code>modules/registry.json</code>. This table is the whole system at a glance.</p>
<div class="tablewrap"><table><thead><tr><th>Module</th><th>Agent · model</th><th>Command</th><th>Reads</th><th>Writes</th><th>Gate</th></tr></thead><tbody>${rows}</tbody></table></div>

<h2>Add a capability in five steps</h2>
<p class="lead">Expanding means plugging in a new module. Nothing that already works gets rewritten.</p>
<ol class="steps">
<li><strong>Register it.</strong> Add an entry to <code>modules/registry.json</code> listing its inputs, outputs, gate, agent, and command.</li>
<li><strong>Write the agent.</strong> Add <code>.opencode/agents/&lt;id&gt;.md</code>: a role, files it may edit (everything else denied), and a model class.</li>
<li><strong>Write the skill.</strong> Add <code>.opencode/skills/&lt;id&gt;/SKILL.md</code>: the method, loaded only when needed.</li>
<li><strong>Add the command.</strong> Add <code>.opencode/commands/&lt;name&gt;.md</code> so the owner can type <code>/name J-1042</code>.</li>
<li><strong>Add the gate.</strong> Write a script check so the next stage only starts when the output is verifiably right.</li>
</ol>

<h2>Roadmap</h2>
<div class="grid">${roadmap}</div>`);
}

// ---------- write ----------
mkdirSync(outDir, { recursive: true });
const pages = {
  'index.html': indexPage(),
  'quoting.html': quotingPage(),
  'sourcing.html': sourcingPage(),
  'project-management.html': pmPage(),
  'design.html': designPage(),
  'framework.html': frameworkPage(),
};
for (const [name, html] of Object.entries(pages)) {
  writeFileSync(join(outDir, name), html, 'utf8');
}
console.log(`Wrote ${Object.keys(pages).length} pages to showcase/site/`);
for (const t of tiers) console.log(`  ${t.name}: ${money(priced[t.id].totals.total)}`);
console.log(`  Re-price (${chosenName}): ${money(reprice.before)} -> ${money(reprice.after)}; schedule gate: ${schedule.pass ? 'PASS' : 'FAIL'}`);
