// Pure geometry helpers. Units are feet. No I/O, no randomness, no clock.
export const round = (n, d = 2) => { const f = 10 ** d; return Math.round((n + Number.EPSILON) * f) / f; };

export function polygonArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i]; const [x2, y2] = pts[(i + 1) % pts.length]; s += x1 * y2 - x2 * y1; }
  return Math.abs(s) / 2;
}
export function polylineLength(pts) {
  let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l;
}
export function polygonPerimeter(pts) { return polylineLength([...pts, pts[0]]); }
export function bbox(pts) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}
export function centroid(pts) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]; const [x2, y2] = pts[(i + 1) % pts.length]; const f = x1 * y2 - x2 * y1;
    a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f;
  }
  a /= 2; return [cx / (6 * a), cy / (6 * a)];
}
export function pointInPolygon(p, pts) {
  const [x, y] = p; let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function distPointSegment(p, a, b) {
  const [px, py] = p, [ax, ay] = a, [bx, by] = b; const dx = bx - ax, dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export function distToPolygonEdge(p, pts) {
  let d = Infinity; for (let i = 0; i < pts.length; i++) d = Math.min(d, distPointSegment(p, pts[i], pts[(i + 1) % pts.length])); return d;
}
/** Grid-sampled overlap area (sq ft). step in feet; deterministic. */
export function overlapArea(a, b, step = 0.25) {
  const A = bbox(a), B = bbox(b);
  const x0 = Math.max(A.minX, B.minX), x1 = Math.min(A.maxX, B.maxX), y0 = Math.max(A.minY, B.minY), y1 = Math.min(A.maxY, B.maxY);
  if (x0 >= x1 || y0 >= y1) return 0;
  let n = 0;
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) if (pointInPolygon([x, y], a) && pointInPolygon([x, y], b)) n++;
  return n * step * step;
}
/** Radius of the largest circle that fits inside the polygon (grid search). */
export function inscribedRadius(pts, step = 0.5) {
  const B = bbox(pts); let best = 0;
  for (let x = B.minX; x <= B.maxX; x += step) for (let y = B.minY; y <= B.maxY; y += step) if (pointInPolygon([x, y], pts)) best = Math.max(best, distToPolygonEdge([x, y], pts));
  return best;
}
export function rectPoly(x1, y1, x2, y2) { return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]; }
export function distPointToRect(p, rect) {
  const dx = Math.max(rect.x1 - p[0], 0, p[0] - rect.x2), dy = Math.max(rect.y1 - p[1], 0, p[1] - rect.y2); return Math.hypot(dx, dy);
}
/** Offset a polyline sideways by d (positive = right-hand normal in x-east/y-south coords). Miter-free; adequate for gentle curves. */
export function offsetPolyline(pts, d) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    out.push([pts[i][0] - (dy / l) * d, pts[i][1] + (dx / l) * d]);
  }
  return out;
}
/** Point and tangent at distance s along a polyline. */
export function pointAlong(pts, s) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + l >= s) { const t = (s - acc) / l; return { p: [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])], d: [(pts[i][0] - pts[i - 1][0]) / l, (pts[i][1] - pts[i - 1][1]) / l] }; }
    acc += l;
  }
  const n = pts.length; const l = Math.hypot(pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]) || 1;
  return { p: pts[n - 1], d: [(pts[n - 1][0] - pts[n - 2][0]) / l, (pts[n - 1][1] - pts[n - 2][1]) / l] };
}
/** Closed Catmull-Rom sampling so curved shapes become one dense polygon used by drawing AND quantities. */
export function smoothClosed(ctrl, per = 6) {
  const n = ctrl.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => round(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3), 2)));
    }
  }
  return out;
}
/** Open Catmull-Rom sampling (endpoints preserved). */
export function smoothOpen(ctrl, per = 6) {
  const pts = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let i = 1; i < pts.length - 2; i++) {
    const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => round(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3), 2)));
    }
  }
  out.push(ctrl[ctrl.length - 1]); return out;
}
