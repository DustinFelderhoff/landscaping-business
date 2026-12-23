// Deterministic master-plan -> colored-pencil style 2D plan (SVG). Same input, same drawing.
// Every drawn element carries data-id (master-plan object id) so the render-reviewer can check one-to-one coverage.
import { bbox, centroid, pointInPolygon, polygonArea, round } from './geometry.mjs';

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n) => round(n, 2);
const pd = (pts, close = true) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L') + (close ? 'Z' : '');
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const c = [16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)))); return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); };

/** Hand-drawn polyline: two offset passes of graphite. */
function pencilLine(pts, id, st, { close = true, w = 0.13, op = 0.85, amp = 0.09 } = {}) {
  const pass = (seed, wid, o) => { const r = mulberry(hash(id) + seed); const q = pts.map((p) => [p[0] + (r() - 0.5) * amp * 2, p[1] + (r() - 0.5) * amp * 2]); return `<path d="${pd(q, close)}" fill="none" stroke="${st.line.graphite}" stroke-width="${wid}" stroke-linejoin="round" stroke-linecap="round" opacity="${o}"/>`; };
  return pass(1, w, op) + pass(2, w * 0.65, op * 0.5);
}
const blob = (cx, cy, r, id, n = 9, jit = 0.18) => { const rg = mulberry(hash(id)); const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const rr = r * (1 - jit / 2 + rg() * jit); pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } return pts; };

function stoneCells(poly, id, cellW, cellH, rng) {
  const B = bbox(poly); const cols = Math.ceil((B.maxX - B.minX) / cellW) + 2, rows = Math.ceil((B.maxY - B.minY) / cellH) + 2; const V = [];
  for (let j = 0; j <= rows; j++) { V[j] = []; for (let i = 0; i <= cols; i++) V[j][i] = [B.minX - cellW + i * cellW + (rng() - 0.5) * cellW * 0.7 + (j % 2) * cellW * 0.25, B.minY - cellH + j * cellH + (rng() - 0.5) * cellH * 0.7]; }
  const cells = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cells.push([V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]]);
  return cells.filter((c) => { const cx = (c[0][0] + c[2][0]) / 2, cy = (c[0][1] + c[2][1]) / 2; return pointInPolygon([cx, cy], poly) || c.some((p) => pointInPolygon(p, poly)); });
}

export function symbolFor(kind, cx, cy, size, color, id, st) {
  const r = mulberry(hash(id)); const R = size / 2; const dark = shade(color, 0.62); const light = shade(color, 1.25);
  const ln = (x1, y1, x2, y2, c, w = 0.07, o = 0.9) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  switch (kind) {
    case 'tree-canopy': { let s = `<g opacity=".92">`; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + r() * 0.5, d = R * (i ? 0.5 + r() * 0.2 : 0); s += `<circle cx="${f(cx + d * Math.cos(a))}" cy="${f(cy + d * Math.sin(a))}" r="${f(R * (0.5 + r() * 0.15))}" fill="${color}" fill-opacity=".55" stroke="${dark}" stroke-width=".1"/>`; } return s + `<circle cx="${f(cx)}" cy="${f(cy)}" r=".35" fill="${shade(color, 0.4)}"/></g>`; }
    case 'conifer': { let s = '<g>'; const n = 16; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; const rr = R * (i % 2 ? 0.62 : 1); s += ln(cx, cy, cx + rr * Math.cos(a), cy + rr * Math.sin(a), i % 2 ? dark : color, 0.14, 0.9); } return s + `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.22)}" fill="${dark}" opacity=".8"/></g>`; }
    case 'round': { const pts = []; const n = 12; for (let i = 0; i < n * 3; i++) { const a = (i / (n * 3)) * 6.283; const bump = Math.abs(Math.sin((i / 3) * Math.PI)); pts.push([cx + (R * (0.82 + 0.18 * bump)) * Math.cos(a), cy + (R * (0.82 + 0.18 * bump)) * Math.sin(a)]); } return `<g><path d="${pd(pts)}" fill="${color}" fill-opacity=".7" stroke="${dark}" stroke-width=".1"/><path d="M${f(cx - R * 0.5)} ${f(cy - R * 0.2)}Q${f(cx - R * 0.2)} ${f(cy - R * 0.6)} ${f(cx + R * 0.15)} ${f(cy - R * 0.5)}" fill="none" stroke="#fff" stroke-width=".12" opacity=".7"/>${ln(cx - R * 0.3, cy + R * 0.2, cx + R * 0.3, cy + R * 0.5, dark, 0.06, 0.6)}</g>`; }
    case 'mat': return `<g><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(R)}" ry="${f(R * 0.62)}" fill="${color}" fill-opacity=".6" stroke="${dark}" stroke-width=".09"/>${[-0.4, 0, 0.4].map((k) => ln(cx - R * 0.6, cy + R * k * 0.6, cx + R * 0.6, cy + R * k * 0.4, dark, 0.05, 0.6)).join('')}</g>`;
    case 'spike': { let s = '<g>'; for (let i = 0; i < 6; i++) { const x = cx + (i - 2.5) * R * 0.28 + (r() - 0.5) * 0.1; s += ln(x, cy + R * 0.7, x + (r() - 0.5) * 0.15, cy - R * (0.5 + r() * 0.5), i % 2 ? color : dark, 0.1, 0.95); } return s + `<circle cx="${f(cx)}" cy="${f(cy + R * 0.7)}" r="${f(R * 0.32)}" fill="${shade('#5a8a3a', 1)}" opacity=".6"/></g>`; }
    case 'daisy': { let s = '<g>'; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; s += `<circle cx="${f(cx + R * 0.5 * Math.cos(a))}" cy="${f(cy + R * 0.5 * Math.sin(a))}" r="${f(R * 0.28)}" fill="${color}" fill-opacity=".85"/>`; } return s + `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.22)}" fill="${shade(color, 0.5)}"/></g>`; }
    case 'tuft': { let s = '<g>'; for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.35; s += ln(cx, cy + R * 0.6, cx + R * 1.1 * Math.cos(a + 1.57 - 1.57), cy - R * 0.9 * Math.abs(Math.sin(a * 0.9)) - R * 0.1, i % 2 ? color : dark, 0.1, 0.95); } return s + '</g>'; }
    case 'burst': { let s = '<g>'; const n = 13; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.1; s += ln(cx, cy, cx + R * (0.8 + r() * 0.35) * Math.cos(a), cy + R * (0.8 + r() * 0.35) * Math.sin(a), i % 3 ? color : dark, 0.08, 0.95); } return s + '</g>'; }
    default: return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="${color}" fill-opacity=".6" stroke="${dark}" stroke-width=".1"/>`;
  }
}

export function renderPlan(master, style, opts = {}) {
  const st = style; const O = master.objects; const asIs = opts.mode === 'as-is'; const adaptive = asIs || !!master.adaptive_layout; const by = (t) => O.filter((o) => o.type === t); const tierCls = (o) => `t-${o.tier}`;
  // As-is and adaptive sketches size the sheet to the real parcel; the demo's 64 x 52 lot keeps the original 112 x 70 sheet exactly.
  const lotObj = by('lot')[0]; const lotB = lotObj?.geometry?.points ? bbox(lotObj.geometry.points) : null;
  const lotW = adaptive ? (master.lot?.w ?? (lotB ? lotB.maxX : 64)) : 64; const lotH = adaptive ? (master.lot?.h ?? (lotB ? lotB.maxY : 52)) : 52;
  const W = adaptive ? Math.max(112, lotW + 48) : 112; const H = Math.max(70, adaptive ? lotH + 18 : 70); const vb = `-4 -8 ${W} ${H}`;
  const LX = adaptive ? lotW + 4 : 68;
  const parts = []; const push = (s) => parts.push(s);
  const el = (o, inner, extra = '') => `<g data-id="${esc(o.id)}" data-layer="${esc(o.layer)}" data-tier="${o.tier}" class="obj ${tierCls(o)}"${extra}>${inner}</g>`;

  const defs = `<defs>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .12 0"/></filter>
<filter id="wobble" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="0.22" xChannelSelector="R" yChannelSelector="G"/></filter>
<pattern id="hatch-lawn" width="${st.hatch.lawn.spacingFt}" height="${st.hatch.lawn.spacingFt}" patternUnits="userSpaceOnUse" patternTransform="rotate(${st.hatch.lawn.angleDeg})"><line x1="0" y1="0" x2="0" y2="${st.hatch.lawn.spacingFt}" stroke="${st.hatch.lawn.color}" stroke-width="${st.hatch.lawn.width}"/></pattern>
<pattern id="hatch-lawn2" width="${st.hatch.lawn.spacingFt * 1.7}" height="${st.hatch.lawn.spacingFt * 1.7}" patternUnits="userSpaceOnUse" patternTransform="rotate(${st.hatch.lawn.angleDeg - 70})"><line x1="0" y1="0" x2="0" y2="${st.hatch.lawn.spacingFt * 1.7}" stroke="#6fa83a" stroke-width=".05" opacity=".6"/></pattern>
<pattern id="mulch" width="1.4" height="1.4" patternUnits="userSpaceOnUse"><circle cx=".3" cy=".4" r=".07" fill="${st.hatch.mulch.speck}"/><circle cx=".95" cy=".2" r=".05" fill="${st.hatch.mulch.speck}"/><circle cx=".7" cy="1.05" r=".08" fill="${st.hatch.mulch.speck}"/><circle cx="1.2" cy="1.2" r=".05" fill="#9a7a4a"/></pattern>
<pattern id="rock" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><ellipse cx=".5" cy=".5" rx=".32" ry=".22" fill="#bdb29a" stroke="${st.hatch.gravel.speck}" stroke-width=".05"/><ellipse cx="1.2" cy="1.1" rx=".28" ry=".2" fill="#cdc3ad" stroke="${st.hatch.gravel.speck}" stroke-width=".05"/><ellipse cx="1.25" cy=".3" rx=".2" ry=".14" fill="#a89e87" stroke="${st.hatch.gravel.speck}" stroke-width=".04"/></pattern>
<pattern id="hatch-remove" width="1" height="1" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="1" stroke="#b42222" stroke-width=".18"/></pattern>
<pattern id="plank" width="2" height="0.7" patternUnits="userSpaceOnUse"><line x1="0" y1="0.35" x2="2" y2="0.35" stroke="#a97c4a" stroke-width=".05" opacity=".7"/></pattern>
</defs>`;
  const css = `<style>
.hide{display:none}svg.tier-good .t-better,svg.tier-good .t-best,svg.tier-better .t-best{display:none}
text{font-family:${st.annotations.font};fill:${st.annotations.color}}
.lbl{font-size:1.45px}.lbl-s{font-size:1.05px}.ttl{font-size:2.1px;font-weight:700}
</style>`;

  push(`<rect x="-4" y="-8" width="${W}" height="${H}" fill="${st.paper.fill}"/>`);
  push(`<g id="paper-grain"><rect x="-4" y="-8" width="${W}" height="${H}" filter="url(#grain)"/></g>`);

  // ---- site: house, fence ----
  const house = by('house')[0];
  if (house) { const hg = house.geometry; push(el(house, `<rect x="${hg.x1}" y="${hg.y1}" width="${hg.x2 - hg.x1}" height="${hg.y2 - hg.y1}" fill="#efe3c6" fill-opacity=".8"/>${pencilLine([[hg.x1, hg.y1], [hg.x2, hg.y1], [hg.x2, hg.y2], [hg.x1, hg.y2]], house.id, st, { w: 0.2 })}<text class="lbl" x="${(hg.x1 + hg.x2) / 2}" y="${hg.y2 - 3}" text-anchor="middle" letter-spacing=".3">HOUSE</text>`)); }
  for (const o of by('garage')) { const g = o.geometry; push(el(o, `<rect x="${g.x1}" y="${g.y1}" width="${g.x2 - g.x1}" height="${g.y2 - g.y1}" fill="#efe3c6" fill-opacity=".85"/>${pencilLine([[g.x1, g.y1], [g.x2, g.y1], [g.x2, g.y2], [g.x1, g.y2]], o.id, st, { w: 0.18 })}<text class="lbl-s" x="${(g.x1 + g.x2) / 2}" y="${(g.y1 + g.y2) / 2 + 0.5}" text-anchor="middle" letter-spacing=".2">GARAGE</text>`)); }
  const lot = by('lot')[0];
  if (adaptive && lot?.geometry?.points) push(el(lot, `<path d="${pd(lot.geometry.points)}" fill="${asIs ? 'none' : '#f8f2e4'}" fill-opacity="${asIs ? 0 : 0.6}" stroke="${st.line.graphite}" stroke-width=".16" stroke-dasharray="${asIs ? '1.2 .5' : '.8 1.2'}" opacity=".8"/>`));
  else push(el(lot, `<path d="M0 10V52H64V10" fill="none" stroke="${st.line.graphite}" stroke-width=".16" stroke-dasharray="1.2 .5" opacity=".8"/><path d="M-0.01 0H64" fill="none" stroke="${st.line.graphite}" stroke-width=".1" opacity=".0"/>`));

  // ---- lawn ----
  for (const o of by('lawn')) push(el(o, `<path d="${pd(o.geometry.points)}" fill="${st.hatch.lawn.base}"/><path d="${pd(o.geometry.points)}" fill="url(#hatch-lawn)"/><path d="${pd(o.geometry.points)}" fill="url(#hatch-lawn2)"/>${pencilLine(o.geometry.points, o.id, st, { w: 0.14 })}`));
  // ---- beds ----
  for (const o of by('bed')) { const rock = o.props.mulch === 'rock'; push(el(o, `<path d="${pd(o.geometry.points)}" fill="${rock ? st.hatch.gravel.base : st.hatch.bed.base}"/><path d="${pd(o.geometry.points)}" fill="url(#${rock ? 'rock' : 'mulch'})" opacity=".9"/>${pencilLine(o.geometry.points, o.id, st, { w: 0.13 })}`)); }
  // ---- flagstone areas ----
  for (const o of by('flagstone-area')) {
    const rg = mulberry(hash(o.id)); const small = o.props.detail === 'stepping_path'; const cells = stoneCells(o.geometry.points, o.id, small ? 1.5 : 2.6, small ? 1.3 : 2.0, rg);
    const tones = ['#d5cdbb', '#c9c0ad', '#dad2c1', '#c2b8a4', '#cfc5b1']; const cid = `clip-${o.id}`;
    const stones = cells.map((c, i) => `<path d="${pd(c)}" fill="${tones[(i + Math.floor(rg() * 3)) % tones.length]}" stroke="${st.hatch.patio.joint}" stroke-width="${st.hatch.patio.jointWidth}" stroke-linejoin="round"/>`).join('');
    push(`<clipPath id="${cid}"><path d="${pd(o.geometry.points)}"/></clipPath>` + el(o, `<g clip-path="url(#${cid})">${stones}</g>${pencilLine(o.geometry.points, o.id, st, { w: 0.2, op: 0.95 })}`));
  }
  // ---- edging ----
  for (const o of by('edging')) push(el(o, `<path d="${pd(o.geometry.points, false)}" fill="none" stroke="#2b2b2b" stroke-width=".2" opacity=".65"/>`));
  // ---- boulders ----
  for (const o of by('boulder')) { const g = o.geometry; const r = o.props.size_ft / 2; const pts = blob(g.x, g.y, r, o.id, 10, 0.3); push(el(o, `<path d="${pd(pts.map(([x, y]) => [x + 0.18, y + 0.22]))}" fill="#000" opacity=".12"/><path d="${pd(pts)}" fill="#bdb8ad" stroke="#3b3b3b" stroke-width=".16"/><path d="M${f(g.x - r * 0.5)} ${f(g.y - r * 0.2)}l${f(r * 0.6)} ${f(r * 0.5)}M${f(g.x - r * 0.1)} ${f(g.y - r * 0.5)}l${f(r * 0.5)} ${f(r * 0.4)}M${f(g.x - r * 0.4)} ${f(g.y + r * 0.2)}l${f(r * 0.5)} ${f(r * 0.4)}" stroke="#5b564b" stroke-width=".07" opacity=".8" fill="none"/>`)); }
  for (const o of by('terrace-line')) push(el(o, `<path d="${pd(o.geometry.points, false)}" fill="none" stroke="#6b6355" stroke-width=".06" stroke-dasharray=".4 .5" opacity=".5"/>`));
  // ---- structures (pergola) and fire pit ----
  for (const o of by('pergola')) { const g = o.geometry; let rafters = ''; for (let x = g.x1 + 1; x < g.x2; x += 1.2) rafters += `<line x1="${f(x)}" y1="${g.y1}" x2="${f(x)}" y2="${g.y2}" stroke="#8a5a2b" stroke-width=".12" opacity=".55"/>`; push(el(o, `<rect x="${g.x1}" y="${g.y1}" width="${g.x2 - g.x1}" height="${g.y2 - g.y1}" fill="#a97c4a" fill-opacity=".12" stroke="none"/>${rafters}${pencilLine([[g.x1, g.y1], [g.x2, g.y1], [g.x2, g.y2], [g.x1, g.y2]], o.id, st, { w: 0.22, op: 0.95 })}${[[g.x1, g.y1], [g.x2, g.y1], [g.x1, g.y2], [g.x2, g.y2]].map(([x, y]) => `<rect x="${x - 0.35}" y="${y - 0.35}" width=".7" height=".7" fill="#6b4a2a" stroke="#2b2b2b" stroke-width=".08"/>`).join('')}`)); }
  for (const o of by('furniture')) { const g = o.geometry; push(el(o, `<rect x="${g.x1}" y="${g.y1}" width="${f(g.x2 - g.x1)}" height="${f(g.y2 - g.y1)}" rx=".2" fill="#e8d9b5" stroke="#3b3b3b" stroke-width=".12"/>`)); }
  for (const o of by('fire-pit')) { const g = o.geometry; push(el(o, `<circle cx="${g.cx}" cy="${g.cy}" r="${g.clear_r}" fill="none" stroke="#6b6355" stroke-width=".07" stroke-dasharray=".5 .5" opacity=".6"/><circle cx="${g.cx}" cy="${g.cy}" r="${g.r + 1}" fill="#a39a88" stroke="#3b3b3b" stroke-width=".18"/><circle cx="${g.cx}" cy="${g.cy}" r="${g.r}" fill="#3a3a3a" stroke="#1d1d1d" stroke-width=".12"/><path d="M${g.cx - 0.7} ${g.cy + 0.6}q.5 -1.6 .7 -.2q.3 -1.2 .8 .2" stroke="#f08a1c" stroke-width=".18" fill="none"/>`)); }

  for (const o of [...by('door'), ...by('gate')]) { const [a, b] = o.geometry.points; const door = o.type === 'door'; push(el(o, `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${door ? '#8a5a2b' : '#f1e7cf'}" stroke-width="${door ? 0.5 : 0.7}"/><text class="lbl-s" x="${(a[0] + b[0]) / 2}" y="${door ? a[1] + 1.3 : a[1] - 0.9}" text-anchor="middle">${esc(o.props.label)}</text>`)); }
  // ---- existing concrete, fence, temporary panel ----
  const GRADE_FILL = { A: '#cfd8c8', B: '#e0dccb', C: '#e8d2a6', D: '#e3b5ab' };
  const dashFor = (o) => ((o.props.provenance?.tolerance_ft ?? 0) > 0.5 ? ' stroke-dasharray=".6 .4"' : '');
  const gradeTag = (x, y, gr) => `<circle cx="${f(x)}" cy="${f(y)}" r=".9" fill="#fff" stroke="#3b3b3b" stroke-width=".1"/><text class="lbl-s" x="${f(x)}" y="${f(y + 0.35)}" text-anchor="middle" style="font-weight:700">${gr}</text>`;
  for (const o of by('existing-concrete')) {
    const P = o.props, pts = o.geometry.points; const c = centroid(pts); const removing = P.disposition === 'remove-required'; let inner;
    if (asIs) inner = `<path d="${pd(pts)}" fill="${GRADE_FILL[P.grade]}" stroke="#3b3b3b" stroke-width=".18"${dashFor(o)}/>${gradeTag(c[0], c[1], P.grade)}<text class="lbl-s" x="${f(c[0])}" y="${f(c[1] + 2.4)}" text-anchor="middle">${esc(P.label)}</text>`;
    else if (removing) inner = `<path d="${pd(pts)}" fill="url(#hatch-remove)" fill-opacity=".55" stroke="#b42222" stroke-width=".16" stroke-dasharray=".6 .4"/><text class="lbl-s" x="${f(c[0])}" y="${f(c[1] + 0.3)}" text-anchor="middle">remove first</text>`;
    else inner = `<path d="${pd(pts)}" fill="#d9d4c7" fill-opacity=".85" stroke="#6b6355" stroke-width=".14"/><text class="lbl-s" x="${f(c[0])}" y="${f(c[1] + 0.3)}" text-anchor="middle">existing</text>`;
    push(el(o, inner));
  }
  for (const o of by('fence-panel-temp')) { const [a, b] = o.geometry.points; push(el(o, `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#e0801a" stroke-width=".5" stroke-dasharray=".8 .4"/><text class="lbl-s" x="${(a[0] + b[0]) / 2}" y="${a[1] - 1}" text-anchor="middle">panel out for machine access</text>`)); }
  for (const o of by('existing-fence')) push(el(o, `<path d="${pd(o.geometry.points, false)}" fill="none" stroke="#5b4a32" stroke-width=".28" stroke-dasharray=".9 .5"/>`));
  // ---- concrete slabs (driveway, stoop, walks) ----
  for (const o of by('concrete-slab')) {
    const pts = o.geometry.points; const c = centroid(pts); const dash = o.props.approximate ? ' stroke-dasharray=".6 .4"' : '';
    push(el(o, `<path d="${pd(pts)}" fill="${o.props.fill ?? '#d8d3c6'}" fill-opacity=".92" stroke="#6b6355" stroke-width=".14"${dash}/>` + (o.props.label ? `<text class="lbl-s" x="${f(c[0])}" y="${f(c[1] + 0.35)}" text-anchor="middle">${esc(o.props.label)}</text>` : '')));
  }
  // ---- plants ----
  for (const o of by('plant')) { const g = o.geometry; const sp = o.props.symbol; const size = sp === 'tree-canopy' || sp === 'conifer' ? o.props.spread_ft * 0.42 : sp === 'round' || sp === 'mat' ? o.props.spread_ft * 0.7 : Math.max(1.4, o.props.spread_ft * 0.7); push(el(o, symbolFor(sp, g.x, g.y, size, o.props.color, o.id, st))); }

  // ---- existing trees (above plants) ----
  for (const o of by('existing-tree')) {
    const g = o.geometry, P = o.props; const removing = P.disposition === 'remove-required';
    const canopy = `<circle cx="${g.x}" cy="${g.y}" r="${P.canopy_r_ft}" fill="${removing ? '#bbbbbb' : '#8aa86a'}" fill-opacity=".26" stroke="${removing ? '#b42222' : '#5f7f3a'}" stroke-width=".16" stroke-dasharray=".6 .4"/>`;
    const prot = P.protect_r_ft > 0 ? `<circle cx="${g.x}" cy="${g.y}" r="${P.protect_r_ft}" fill="none" stroke="#5f7f3a" stroke-width=".1" stroke-dasharray=".4 .3"/>` : '';
    const x = removing && !asIs ? `<path d="M${g.x - 1.5} ${g.y - 1.5}L${g.x + 1.5} ${g.y + 1.5}M${g.x + 1.5} ${g.y - 1.5}L${g.x - 1.5} ${g.y + 1.5}" stroke="#b42222" stroke-width=".3"/>` : '';
    push(el(o, `${canopy}${prot}<circle cx="${g.x}" cy="${g.y}" r=".5" fill="#5a4630"/>${x}${['A', 'B', 'C', 'D'].includes(P.grade) ? gradeTag(g.x, g.y - Math.min(P.canopy_r_ft + 1.2, 6), P.grade) : ''}<text class="lbl-s" x="${g.x}" y="${f(g.y + P.canopy_r_ft + 1.4)}" text-anchor="middle">${esc(P.label)}${removing ? ' (remove)' : ''}</text>`));
  }
  // ---- irrigation ----
  for (const o of by('pipe-route')) push(el(o, `<path d="${pd(o.geometry.points, false)}" fill="none" stroke="#3f7fc4" stroke-width=".12" stroke-dasharray=".9 .35" opacity=".75"/>`));
  for (const o of by('sprinkler-head')) { const g = o.geometry; push(el(o, `<circle cx="${g.x}" cy="${g.y}" r=".42" fill="#fff" stroke="#2f6fb0" stroke-width=".14"/><path d="M${g.x} ${g.y}L${f(g.x + 2.2)} ${f(g.y - 1.4)}M${g.x} ${g.y}L${f(g.x + 2.2)} ${f(g.y + 1.4)}" stroke="#2f6fb0" stroke-width=".07" opacity=".6"/>`)); }
  for (const o of by('valve')) { const g = o.geometry; push(el(o, `<rect x="${g.x - 0.5}" y="${g.y - 0.5}" width="1" height="1" fill="#fff" stroke="#2f6fb0" stroke-width=".14"/>`)); }
  for (const o of by('backflow')) { const g = o.geometry; push(el(o, `<circle cx="${g.x}" cy="${g.y}" r=".6" fill="#dfeaf7" stroke="#2f6fb0" stroke-width=".14"/>`)); }
  for (const o of by('controller')) { const g = o.geometry; push(el(o, `<rect x="${g.x - 0.5}" y="${g.y - 0.4}" width="1" height=".8" fill="#2f6fb0"/>`)); }
  for (const o of by('drip-zone')) push(el(o, `<path d="${pd(o.geometry.points)}" fill="none" stroke="#3f7fc4" stroke-width=".07" stroke-dasharray=".2 .3" opacity=".35"/>`));
  // ---- lighting ----
  for (const o of by('cable-route')) push(el(o, `<path d="${pd(o.geometry.points, false)}" fill="none" stroke="#d09a1a" stroke-width=".09" stroke-dasharray=".25 .25" opacity=".8"/>`));
  for (const o of by('transformer')) { const g = o.geometry; push(el(o, `<rect x="${g.x - 0.6}" y="${g.y - 0.2}" width="1.2" height=".9" fill="#d09a1a" stroke="#2b2b2b" stroke-width=".1"/>`)); }
  for (const o of [...by('light-path'), ...by('light-up')]) { const g = o.geometry; const up = o.type === 'light-up'; let rays = ''; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; rays += `<line x1="${f(g.x + 0.45 * Math.cos(a))}" y1="${f(g.y + 0.45 * Math.sin(a))}" x2="${f(g.x + (up ? 1.1 : 0.85) * Math.cos(a))}" y2="${f(g.y + (up ? 1.1 : 0.85) * Math.sin(a))}" stroke="#e0a81c" stroke-width=".09"/>`; } push(el(o, `${rays}<circle cx="${g.x}" cy="${g.y}" r=".4" fill="#ffe07a" stroke="#8a6a0a" stroke-width=".1"/>`)); }

  // ---- labels ----
  const label = (txt, x, y, cls = 'lbl', anchor = 'middle', rot = 0) => `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}"${rot ? ` transform="rotate(${rot} ${f(x)} ${f(y)})"` : ''}>${esc(txt)}</text>`;
  const labs = [];
  const lawn = by('lawn')[0]; if (lawn) { const c = centroid(lawn.geometry.points); labs.push(label('LAWN', c[0] - 1, c[1] + 4)); }
  const pat = by('flagstone-area').find((o) => o.props.detail === 'flagstone_patio'); if (pat) { const c = centroid(pat.geometry.points); labs.push(label(adaptive ? (pat.props.label ?? 'FLAGSTONE PATIO') : 'FLAGSTONE PATIO', adaptive ? c[0] : 40, adaptive ? c[1] : 14.2, 'lbl')); }
  for (const o of by('bed')) { const c = centroid(o.geometry.points); const bx = { 'bed-A': [57.5, 10.2 + 17.8], 'bed-B': [3.2, 13], 'bed-C': [21.5, 51.4], 'bed-D': [39, 38.8] }[o.id]; if (bx && false) labs.push(label(o.props.label.toUpperCase(), bx[0], bx[1], 'lbl-s')); if (adaptive && o.props.label) labs.push(label(o.props.label, c[0], c[1], 'lbl-s')); }
  if (!adaptive) { labs.push(label('East border bed', 61, 8.6, 'lbl-s')); labs.push(label('West bed', 3.2, 8.6, 'lbl-s')); labs.push(label('Boulder terrace', 21, 44, 'lbl-s')); labs.push(label('Stepping path', 43, 41.5, 'lbl-s', 'middle', 53)); }
  for (const c of master.context_labels ?? []) labs.push(label(c.text, c.x, c.y, 'lbl-s', 'middle', c.rot ?? 0));
  for (const o of by('pergola')) labs.push(label('PERGOLA', (o.geometry.x1 + o.geometry.x2) / 2, o.geometry.y2 + 1.2, 'lbl-s'));
  for (const o of by('fire-pit')) labs.push(label('FIRE PIT', o.geometry.cx, o.geometry.cy - 2.2, 'lbl-s'));
  push(`<g id="labels" data-layer="labels">${labs.join('')}</g>`);

  // ---- north arrow, scale, title ----
  push(`<g id="north" data-layer="dimensions"><path d="M${f(LX + 1.5)} 5.5L${f(LX + 4)} -1.5L${f(LX + 6.5)} 5.5L${f(LX + 4)} 4Z" fill="${st.line.graphite}" opacity=".85"/><text class="lbl" x="${f(LX + 4)}" y="-2.4" text-anchor="middle">N</text></g>`);
  push(`<g id="scalebar" data-layer="dimensions"><rect x="${f(LX)}" y="9" width="5" height=".7" fill="${st.line.graphite}"/><rect x="${f(LX + 5)}" y="9" width="5" height=".7" fill="#fbf5e6" stroke="${st.line.graphite}" stroke-width=".1"/><text class="lbl-s" x="${f(LX)}" y="8.2">0</text><text class="lbl-s" x="${f(LX + 5)}" y="8.2">5</text><text class="lbl-s" x="${f(LX + 10)}" y="8.2">10 ft</text></g>`);
  const defTitle = asIs ? 'AS-IS: what exists today (SYNTHETIC DEMO)' : 'The SilverScape: backyard concept (SYNTHETIC DEMO)';
  const defSub = asIs ? `Casper, WY lot ${lotW} x ${lotH} ft. Drawn from existing-plan.json. Dashed edges are approximate; please confirm or correct. Not a survey.` : 'Casper, WY lot 64 x 52 ft. Procedural colored-pencil plan drawn from master-plan.json. Not a survey.';
  push(`<text class="ttl" x="0" y="-4.2">${esc(master.title ?? defTitle)}</text><text class="lbl-s" x="0" y="-2.3">${esc(master.subtitle ?? defSub)}</text>`);

  // ---- legend ----
  if (asIs) {
    const GRADE = { A: '#cfd8c8', B: '#e0dccb', C: '#e8d2a6', D: '#e3b5ab' }; const rows = [`<text class="lbl" x="${f(LX)}" y="12.5">LEGEND (condition)</text>`]; let yy = 14.5;
    for (const [k, v] of Object.entries({ A: 'A sound', B: 'B fair', C: 'C poor', D: 'D failed / hazard' })) { rows.push(`<rect x="${f(LX)}" y="${yy - 1}" width="2.6" height="1.5" fill="${GRADE[k]}" stroke="#3b3b3b" stroke-width=".08"/><text class="lbl-s" x="${f(LX + 3.4)}" y="${yy + 0.2}">${v}</text>`); yy += 1.9; }
    rows.push(`<line x1="${f(LX)}" y1="${yy - 0.3}" x2="${f(LX + 2.6)}" y2="${yy - 0.3}" stroke="#3b3b3b" stroke-width=".16"/><text class="lbl-s" x="${f(LX + 3.4)}" y="${yy + 0.1}">tape-measured edge</text>`); yy += 1.9;
    rows.push(`<line x1="${f(LX)}" y1="${yy - 0.3}" x2="${f(LX + 2.6)}" y2="${yy - 0.3}" stroke="#3b3b3b" stroke-width=".16" stroke-dasharray=".5 .35"/><text class="lbl-s" x="${f(LX + 3.4)}" y="${yy + 0.1}">approximate edge (aerial/photo)</text>`); yy += 1.9;
    rows.push(`<circle cx="${f(LX + 1.3)}" cy="${yy - 0.3}" r="1" fill="none" stroke="#5f7f3a" stroke-width=".12" stroke-dasharray=".4 .3"/><text class="lbl-s" x="${f(LX + 3.4)}" y="${yy + 0.1}">tree canopy; inner ring = root protection</text>`); yy += 2.6;
    rows.push(`<text class="lbl-s" x="${f(LX)}" y="${yy}">Every item defaults to KEEP. Removal needs evidence,</text><text class="lbl-s" x="${f(LX)}" y="${yy + 1.4}">a grade, and client approval.</text>`);
    push(`<g id="legend" data-layer="labels">${rows.join('')}</g>`);
  } else {
  const counts = {}; for (const o of by('plant')) counts[o.catalog_id] = (counts[o.catalog_id] ?? 0) + 1;
  const seen = new Map(); for (const o of by('plant')) if (!seen.has(o.catalog_id)) seen.set(o.catalog_id, o);
  let ly = 12.5; const lg = [`<text class="lbl" x="${f(LX)}" y="${ly}">LEGEND</text>`]; ly += 1.6;
  const sw = (fill, stroke = '#3b3b3b') => `<rect x="${f(LX)}" y="${ly - 1}" width="2.6" height="1.5" fill="${fill}" stroke="${stroke}" stroke-width=".08"/>`;
  const row = (swatch, text) => { lg.push(swatch + `<text class="lbl-s" x="${f(LX + 3.4)}" y="${ly + 0.2}">${esc(text)}</text>`); ly += 1.9; };
  row(sw('#d5cdbb'), 'Flagstone (patio, path)'); row(sw(st.hatch.lawn.base), 'Sod lawn'); row(sw(st.hatch.bed.base), 'Bark mulch bed'); row(sw('#c9bfa6'), 'Rock mulch bed'); row(sw('#bdb8ad'), 'Boulder'); row(sw('#fff', '#2f6fb0'), 'Irrigation head / valve'); row(sw('#ffe07a'), 'Landscape light');
  ly += 0.6; lg.push(`<text class="lbl" x="${f(LX)}" y="${ly}">PLANTS (all tiers)</text>`); ly += 1.9;
  const entries = [...seen.entries()].sort(); const half = Math.ceil(entries.length / 2); const ly0 = ly;
  entries.forEach(([id, o], i) => { const col = i < half ? 0 : 1; const yy = ly0 + (i % half) * 2.1; const x0 = LX + col * 20; const nm = o.props.common_name.length > 24 ? o.props.common_name.slice(0, 23) + '.' : o.props.common_name; lg.push(`<g>${symbolFor(o.props.symbol, x0 + 1.3, yy - 0.2, 1.7, o.props.color, 'lg-' + id, st)}</g><text class="lbl-s" x="${f(x0 + 3.2)}" y="${f(yy + 0.1)}">${esc(nm)} x${counts[id]}</text>`); });
  ly = ly0 + half * 2.1;
  push(`<g id="legend" data-layer="labels">${lg.join('')}</g>`);
  push(`<text class="lbl-s" x="${f(LX)}" y="${f(Math.max(ly + 1, 55))}">Plants are drawn at about half mature size.</text><text class="lbl-s" x="${f(LX)}" y="${f(Math.max(ly + 2.4, 56.4))}">Items marked [CONFIRM] are open: see proposal.</text>`);
  }

  const cls = `tier-${opts.tier ?? 'best'}`;
  const aria = master.aria_label ?? (asIs ? 'As-is landscape plan of existing conditions' : 'Colored-pencil style landscape plan of a synthetic Casper, Wyoming backyard');
  const docTitle = master.doc_title ?? (asIs ? 'As-is existing conditions plan' : 'Colored-pencil style landscape plan (synthetic demo)');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="${vb}" role="img" aria-label="${esc(aria)}" data-generated-by="scripts/lib/pencil-render.mjs">
<title>${esc(docTitle)}</title>${css}${defs}
<g filter="url(#wobble)">${parts.join('\n')}</g>
</svg>
`;
}
export { polygonArea };
